import { CAMERA } from "@/config/camera";
import { VORTEX_CONFIG } from "@/config/vortex";
import { MODES, useGameStore } from "@/store/useGameStore";
import { worldState } from "@/utils/worldState";
import { useKeyboardControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";

// Seguimiento de cámara al barco:
// - CAMERA.offset (Desplazamiento): Define la distancia fija y la posición relativa de la cámara con respecto al barco (ej. detrás/arriba).
// - lookAhead (Anticipación de vista): la cámara apunte un poco más adelante hacia donde avanza el barco, permitiendo ver los obstáculos a tiempo.
// - lookHeight (Altura de la mira): Controla la altura del punto al que enfoca la cámara, para que no mire directo al casco del barco 
// sino un poco más arriba (ej. mástil horizonte  o hacia el horizonte).

// Ejes y ángulos fijos del modo cañones (HU13). Nombres en inglés: Y_AXIS (eje vertical), QUARTER_TURN (cuarto de vuelta = 90 grados).
const QUARTER_TURN = Math.PI / 2;
const NORMAL_OFFSET = new THREE.Spherical().setFromVector3(
  new THREE.Vector3(...CAMERA.offset),
);
const COMBAT_OFFSET = new THREE.Spherical().setFromVector3(
  new THREE.Vector3(...CAMERA.combat.offset),
);

export default function FollowCamera() {
  // Acceso a la escena para localizar el barco, y la cámara sepa que debe seguir.
  const scene = useThree((s) => s.scene);
  const domElement = useThree((s) => s.gl.domElement);
  const [, getControls] = useKeyboardControls();
  // Referencia al barco y estado para colocar la cámara directamente en el primer fotograma.
  const shipRef = useRef(null);
  const ready = useRef(false);
  const cameraSnapVersion = useRef(worldState.cameraSnapVersion);
  const exitCamera = useRef({
    mode: "normal",
    elapsed: 0,
    fromPosition: new THREE.Vector3(),
    fromLook: new THREE.Vector3(),
    movementWasPressed: false,
  });
  const orbit = useRef({
    yaw: 0,
    polar: NORMAL_OFFSET.phi,
    zoom: 1,
  });
  // Vectores reutilizados en cada fotograma para evitar crear objetos continuamente.
  const vectors = useRef({
    offset: new THREE.Vector3(),
    desired: new THREE.Vector3(),
    lookTarget: new THREE.Vector3(),
    lookCurrent: new THREE.Vector3(),
    cinematicPosition: new THREE.Vector3(),
    portalFocus: new THREE.Vector3(),
    quaternion: new THREE.Quaternion(), // Orientación de la cámara: la del barco más el giro hacia el costado activo (babor o estribor)
    spherical: new THREE.Spherical(),
    euler: new THREE.Euler(),
  });
  // Ángulo con el que la cámara rodea al barco (radianes): 0 = detrás del barco (navegación),
  // -90 grados = mira hacia estribor (derecha), +90 grados = mira hacia babor (izquierda). Se suaviza cada fotograma.
  const sideAngle = useRef(0);

  useEffect(() => {
    let pointerId = null;
    let lastX = 0;
    let lastY = 0;

    const handlePointerDown = (event) => {
      if (event.button !== 0 || !event.isPrimary) return;
      pointerId = event.pointerId;
      lastX = event.clientX;
      lastY = event.clientY;
      domElement.setPointerCapture(pointerId);
    };

    const handlePointerMove = (event) => {
      if (event.pointerId !== pointerId) return;
      const { orbitSpeed, minPolarAngle, maxPolarAngle } = CAMERA;
      orbit.current.yaw -= (event.clientX - lastX) * orbitSpeed;
      orbit.current.polar = THREE.MathUtils.clamp(
        orbit.current.polar + (event.clientY - lastY) * orbitSpeed,
        minPolarAngle,
        maxPolarAngle,
      );
      lastX = event.clientX;
      lastY = event.clientY;
    };

    const releasePointer = (event) => {
      if (event.pointerId !== pointerId) return;
      if (domElement.hasPointerCapture(pointerId)) {
        domElement.releasePointerCapture(pointerId);
      }
      pointerId = null;
    };

    const handleWheel = (event) => {
      event.preventDefault();
      orbit.current.zoom = THREE.MathUtils.clamp(
        orbit.current.zoom * Math.exp(event.deltaY * CAMERA.zoomSpeed),
        CAMERA.minDistance / NORMAL_OFFSET.radius,
        CAMERA.maxDistance / NORMAL_OFFSET.radius,
      );
    };

    domElement.addEventListener("pointerdown", handlePointerDown);
    domElement.addEventListener("pointermove", handlePointerMove);
    domElement.addEventListener("pointerup", releasePointer);
    domElement.addEventListener("pointercancel", releasePointer);
    domElement.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      domElement.removeEventListener("pointerdown", handlePointerDown);
      domElement.removeEventListener("pointermove", handlePointerMove);
      domElement.removeEventListener("pointerup", releasePointer);
      domElement.removeEventListener("pointercancel", releasePointer);
      domElement.removeEventListener("wheel", handleWheel);
    };
  }, [domElement]);

  // Bucle de animación: cada fotograma, la cámara sigue al barco suavemente.
  useFrame(({ camera }, delta) => {
    // Busca el barco por su nombre; Ship.jsx lo registra como "ship".
    if (!shipRef.current)
      shipRef.current = scene.getObjectByName("ship") ?? null;
    const ship = shipRef.current;
    if (!ship) return;

    // Calcula la posición detrás y arriba del barco según su orientación y CAMERA.offset.
    const v = vectors.current;

    // MODO CAÑONES (HU13): en combate la cámara rodea al barco hasta quedar del lado contrario al costado activo y mira hacia él.
    // Con la cámara mirando a estribor, la derecha de la pantalla es la popa; en babor es la proa (CombatControls.jsx usa lo mismo).
    const { mode, combatSide } = useGameStore.getState();
    const { isTeleporting } = useGameStore.getState();
    const targetAngle =
      mode === MODES.COMBAT && combatSide
        ? combatSide === "stern"
          ? Math.PI
          : combatSide === "right"
            ? -QUARTER_TURN
            : QUARTER_TURN
        : 0;
    // Mismo suavizado exponencial de abajo: el giro dura lo mismo con cualquier cantidad de FPS.
    sideAngle.current +=
      (targetAngle - sideAngle.current) *
      (1 - Math.exp(-CAMERA.sideDamping * delta));
    const blend = Math.min(1, Math.abs(sideAngle.current) / QUARTER_TURN);
    const polar = THREE.MathUtils.clamp(
      THREE.MathUtils.lerp(NORMAL_OFFSET.phi, COMBAT_OFFSET.phi, blend) +
        (orbit.current.polar - NORMAL_OFFSET.phi),
      CAMERA.minPolarAngle,
      CAMERA.maxPolarAngle,
    );
    v.spherical.set(
      THREE.MathUtils.lerp(
        NORMAL_OFFSET.radius,
        COMBAT_OFFSET.radius,
        blend,
      ) * orbit.current.zoom,
      polar,
      THREE.MathUtils.lerp(
        NORMAL_OFFSET.theta,
        COMBAT_OFFSET.theta,
        blend,
      ) +
        sideAngle.current +
        orbit.current.yaw,
    );
    v.quaternion.copy(ship.quaternion);
    v.offset.setFromSpherical(v.spherical).applyQuaternion(v.quaternion);

    v.desired.copy(ship.position).add(v.offset);
    v.lookTarget.copy(ship.position);
    v.lookTarget.y += CAMERA.focusHeight;

    const transition = exitCamera.current;
    const isExitBoost = worldState.teleportPhase === "boost";
    if (isExitBoost || transition.mode === "waiting" || transition.mode === "departure-delay") {
      v.cinematicPosition.set(
        VORTEX_CONFIG.portalXZ[0] + VORTEX_CONFIG.exitCameraSideOffset,
        VORTEX_CONFIG.exitCameraHeight,
        VORTEX_CONFIG.portalXZ[1] + VORTEX_CONFIG.exitCameraForwardOffset,
      );
      v.portalFocus.set(
        VORTEX_CONFIG.portalXZ[0],
        VORTEX_CONFIG.portalY + VORTEX_CONFIG.exitCameraPortalFocusHeight,
        VORTEX_CONFIG.portalXZ[1],
      );
      v.lookTarget.lerpVectors(v.portalFocus, ship.position, 0.5);
    }

    if (isExitBoost) {
      if (transition.mode !== "entering" && transition.mode !== "cinematic") {
        transition.mode = "entering";
        transition.elapsed = 0;
        transition.fromPosition.copy(camera.position);
        transition.fromLook.copy(v.lookCurrent);
      }

      if (transition.mode === "entering") {
        transition.elapsed += delta;
        const progress = THREE.MathUtils.clamp(
          transition.elapsed / VORTEX_CONFIG.exitCameraEntryDuration,
          0,
          1,
        );
        const eased = progress * progress * (3 - 2 * progress);
        camera.position.lerpVectors(
          transition.fromPosition,
          v.cinematicPosition,
          eased,
        );
        v.lookCurrent.lerpVectors(transition.fromLook, v.lookTarget, eased);
        if (progress === 1) transition.mode = "cinematic";
      } else {
        camera.position.lerp(v.cinematicPosition, 1 - Math.exp(-12 * delta));
        v.lookCurrent.lerp(v.lookTarget, 1 - Math.exp(-12 * delta));
      }
    } else {
      if (transition.mode === "entering" || transition.mode === "cinematic") {
        const controls = getControls();
        transition.movementWasPressed =
          controls.forward || controls.back || controls.left || controls.right;
        transition.mode = "waiting";
        transition.elapsed = 0;
      }

      if (transition.mode === "waiting") {
        const controls = getControls();
        const movementPressed =
          controls.forward || controls.back || controls.left || controls.right;
        camera.position.lerp(v.cinematicPosition, 1 - Math.exp(-12 * delta));
        v.lookCurrent.lerp(v.lookTarget, 1 - Math.exp(-12 * delta));

        if (movementPressed && !transition.movementWasPressed) {
          transition.mode = "departure-delay";
          transition.elapsed = 0;
        }
        transition.movementWasPressed = movementPressed;
      } else if (transition.mode === "departure-delay") {
        transition.elapsed += delta;
        camera.position.lerp(v.cinematicPosition, 1 - Math.exp(-12 * delta));
        v.lookCurrent.lerp(v.lookTarget, 1 - Math.exp(-12 * delta));
        if (transition.elapsed >= VORTEX_CONFIG.exitCameraReturnDelay) {
          transition.mode = "returning";
          transition.elapsed = 0;
          transition.fromPosition.copy(camera.position);
          transition.fromLook.copy(v.lookCurrent);
        }
      } else if (transition.mode === "returning") {
        transition.elapsed += delta;
        const progress = THREE.MathUtils.clamp(
          transition.elapsed / VORTEX_CONFIG.exitCameraReturnDuration,
          0,
          1,
        );
        const eased = progress * progress * (3 - 2 * progress);
        camera.position.lerpVectors(transition.fromPosition, v.desired, eased);
        v.lookCurrent.lerpVectors(transition.fromLook, v.lookTarget, eased);
        if (progress === 1) transition.mode = "normal";
      } else {
        const snapToTeleportedShip =
          cameraSnapVersion.current !== worldState.cameraSnapVersion;
        if (snapToTeleportedShip) {
          v.quaternion.setFromEuler(v.euler.set(0, worldState.shipHeading, 0));
          v.offset.setFromSpherical(v.spherical).applyQuaternion(v.quaternion);
          v.desired.copy(worldState.shipPosition).add(v.offset);
          v.lookTarget.copy(worldState.shipPosition);
          v.lookTarget.y += CAMERA.focusHeight;
          camera.position.copy(v.desired);
          v.lookCurrent.copy(v.lookTarget);
          ready.current = true;
          cameraSnapVersion.current = worldState.cameraSnapVersion;
        } else if (!ready.current) {
          camera.position.copy(v.desired);
          v.lookCurrent.copy(v.lookTarget);
          ready.current = true;
        } else {
          camera.position.lerp(
            v.desired,
            1 - Math.exp(-(isTeleporting ? 16 : CAMERA.followDamping) * delta),
          );
          v.lookCurrent.lerp(
            v.lookTarget,
            1 - Math.exp(-(isTeleporting ? 16 : CAMERA.lookDamping) * delta),
          );
        }
      }
    }
    // Orienta la cámara hacia el punto de enfoque suavizado.
    camera.lookAt(v.lookCurrent);
  });

  return null;
}