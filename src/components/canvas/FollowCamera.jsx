import { CAMERA } from "@/config/camera";
import { VORTEX_CONFIG } from "@/config/vortex";
import { MODES, useGameStore } from "@/store/useGameStore";
import { worldState } from "@/utils/worldState";
import { useKeyboardControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";

// Seguimiento de cámara al barco:
// - CAMERA.followOffset define la posición relativa de la cámara con respecto al barco (detrás/arriba).
// - lookAhead (Anticipación de vista): la cámara apunte un poco más adelante hacia donde avanza el barco, permitiendo ver los obstáculos a tiempo.
// - lookHeight (Altura de la mira): Controla la altura del punto al que enfoca la cámara, para que no mire directo al casco del barco
// sino un poco más arriba (ej. mástil horizonte  o hacia el horizonte).

// Ejes y ángulos fijos del modo cañones (HU13). Nombres en inglés: Y_AXIS (eje vertical), QUARTER_TURN (cuarto de vuelta = 90 grados).
const QUARTER_TURN = Math.PI / 2;
const NORMAL_OFFSET = new THREE.Spherical().setFromVector3(
  new THREE.Vector3(...CAMERA.followOffset),
);
const COMBAT_OFFSET = new THREE.Spherical().setFromVector3(
  new THREE.Vector3(...CAMERA.combat.offset),
);
const SPYGLASS_EYE_OFFSET = new THREE.Vector3(...CAMERA.spyglass.eyeOffset);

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
  // Estado del catalejo (HU17). Nombres en inglés: blend (mezcla: 0 = vista normal, 1 = catalejo completo),
  // baseFov (campo de visión original), fovScale (proporción actual del campo de visión). Puedes renombrarlos a tu gusto.
  const spyglass = useRef({
    blend: 0,
    baseFov: null,
    fovScale: 1,
    yaw: 0,
    polar: NORMAL_OFFSET.phi,
    zoom: CAMERA.spyglass.minZoom,
    targetZoom: CAMERA.spyglass.minZoom,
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
    spyPosition: new THREE.Vector3(),
    spyDirection: new THREE.Vector3(),
    spyLook: new THREE.Vector3(), // Punto lejano al que mira la cámara con el catalejo (HU17)
  });
  // Ángulo con el que la cámara rodea al barco (radianes): 0 = detrás del barco (navegación),
  // -90 grados = mira hacia estribor (derecha), +90 grados = mira hacia babor (izquierda). Se suaviza cada fotograma.
  const sideAngle = useRef(0);

  useEffect(() => {
    let pointerId = null;
    let lastX = 0;
    let lastY = 0;

    const requestSpyglassPointerLock = () => {
      if (typeof domElement.requestPointerLock !== "function") {
        console.error("El navegador no admite Pointer Lock para el catalejo.");
        return;
      }

      try {
        domElement
          .requestPointerLock()
          ?.catch((error) =>
            console.error(
              "No se pudo activar Pointer Lock para el catalejo.",
              error,
            ),
          );
      } catch (error) {
        console.error(
          "No se pudo activar Pointer Lock para el catalejo.",
          error,
        );
      }
    };

    const syncSpyglassPointerLock = (state, previousState) => {
      if (state.spyglassActive === previousState.spyglassActive) return;

      if (state.spyglassActive) {
        spyglass.current.yaw = orbit.current.yaw;
        spyglass.current.polar = orbit.current.polar;
        requestSpyglassPointerLock();
      } else if (document.pointerLockElement === domElement) {
        document.exitPointerLock();
      }
    };

    const handlePointerLockChange = () => {
      if (
        document.pointerLockElement === domElement &&
        !useGameStore.getState().spyglassActive
      ) {
        document.exitPointerLock();
      }
    };

    const unsubscribeSpyglass = useGameStore.subscribe(syncSpyglassPointerLock);
    document.addEventListener("pointerlockchange", handlePointerLockChange);

    const handlePointerDown = (event) => {
      if (event.button !== 0 || !event.isPrimary) return;
      pointerId = event.pointerId;
      lastX = event.clientX;
      lastY = event.clientY;
      domElement.setPointerCapture(pointerId);
    };

    const handlePointerMove = (event) => {
      const spyglassActive = useGameStore.getState().spyglassActive;

      if (!spyglassActive && event.pointerId !== pointerId) {
        lastX = event.clientX;
        lastY = event.clientY;
        return;
      }

      const minPolarAngle = spyglassActive ? 0.05 : CAMERA.minPolarAngle;
      const maxPolarAngle = spyglassActive ? 2.6 : CAMERA.maxPolarAngle;
      const sensitivity = spyglassActive
        ? Math.max(spyglass.current.fovScale * 2.5, 0.6)
        : 1;
      const orbitSpeed = CAMERA.orbitSpeed * sensitivity;
      const verticalDirection = spyglassActive ? -1 : 1;
      const deltaX = Number.isFinite(event.movementX)
        ? event.movementX
        : event.clientX - lastX;
      const deltaY = Number.isFinite(event.movementY)
        ? event.movementY
        : event.clientY - lastY;
      const rotation = spyglassActive ? spyglass.current : orbit.current;
      // El yaw queda libre para permitir giros horizontales de 360 grados; solo se limita el pitch.
      rotation.yaw -= deltaX * orbitSpeed;
      rotation.polar = THREE.MathUtils.clamp(
        rotation.polar + deltaY * orbitSpeed * verticalDirection,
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
      if (useGameStore.getState().spyglassActive) {
        const spy = spyglass.current;
        spy.targetZoom = THREE.MathUtils.clamp(
          spy.targetZoom * Math.exp(-event.deltaY * CAMERA.zoomSpeed),
          CAMERA.spyglass.minZoom,
          CAMERA.spyglass.maxZoom,
        );
        return;
      }
      orbit.current.zoom = THREE.MathUtils.clamp(
        orbit.current.zoom * Math.exp(event.deltaY * CAMERA.zoomSpeed),
        CAMERA.minDistance / NORMAL_OFFSET.radius,
        CAMERA.maxDistance / NORMAL_OFFSET.radius,
      );
    };

    domElement.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    domElement.addEventListener("pointerup", releasePointer);
    domElement.addEventListener("pointercancel", releasePointer);
    domElement.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      domElement.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      domElement.removeEventListener("pointerup", releasePointer);
      domElement.removeEventListener("pointercancel", releasePointer);
      domElement.removeEventListener("wheel", handleWheel);
      unsubscribeSpyglass();
      document.removeEventListener(
        "pointerlockchange",
        handlePointerLockChange,
      );
      if (document.pointerLockElement === domElement)
        document.exitPointerLock();
    };
  }, [domElement]);

  // Bucle de animación: cada fotograma, la cámara sigue al barco suavemente.
  useFrame(({ camera }, delta) => {
    // Busca el barco por su nombre; Ship.jsx lo registra como "ship".
    if (!shipRef.current)
      shipRef.current = scene.getObjectByName("ship") ?? null;
    const ship = shipRef.current;
    if (!ship) return;

    // Calcula la posición detrás y arriba del barco según su orientación y CAMERA.followOffset.
    const v = vectors.current;

    // MODO CAÑONES (HU13): en combate la cámara rodea al barco hasta quedar del lado contrario al costado activo y mira hacia él.
    // Con la cámara mirando a estribor, la derecha de la pantalla es la popa; en babor es la proa (CombatControls.jsx usa lo mismo).
    const { mode, combatSide } = useGameStore.getState();
    const { isTeleporting } = useGameStore.getState();
    const snapToTeleportedShip =
      cameraSnapVersion.current !== worldState.cameraSnapVersion;
    if (snapToTeleportedShip) {
      orbit.current.yaw = 0;
      orbit.current.polar = NORMAL_OFFSET.phi;
      orbit.current.zoom = 1;
    }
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
      THREE.MathUtils.lerp(NORMAL_OFFSET.radius, COMBAT_OFFSET.radius, blend) *
        orbit.current.zoom,
      polar,
      THREE.MathUtils.lerp(NORMAL_OFFSET.theta, COMBAT_OFFSET.theta, blend) +
        sideAngle.current +
        orbit.current.yaw,
    );
    v.quaternion.copy(ship.quaternion);
    v.offset.setFromSpherical(v.spherical).applyQuaternion(v.quaternion);

    v.desired.copy(ship.position).add(v.offset);
    v.lookTarget.copy(ship.position);
    v.lookTarget.y += CAMERA.focusHeight;

    // CATALEJO (HU17): combina zoom suave con una vista desde la cofa del mástil principal.
    const spy = spyglass.current;
    const spyglassWanted =
      useGameStore.getState().spyglassActive &&
      mode === MODES.NAVIGATION &&
      !isTeleporting;
    if (!spyglassWanted) spy.targetZoom = CAMERA.spyglass.minZoom;
    spy.zoom +=
      (spy.targetZoom - spy.zoom) *
      (1 - Math.exp(-CAMERA.spyglass.zoomDamping * delta));
    spy.blend +=
      ((spyglassWanted ? 1 : 0) - spy.blend) *
      (1 - Math.exp(-CAMERA.spyglass.damping * delta));
    if (spy.blend < 0.001) spy.blend = 0;
    if (spy.baseFov === null) spy.baseFov = camera.fov;
    if (spy.blend > 0) {
      const spyTheta =
        THREE.MathUtils.lerp(NORMAL_OFFSET.theta, COMBAT_OFFSET.theta, blend) +
        sideAngle.current +
        spy.yaw;
      const spyPitch = spy.polar - NORMAL_OFFSET.phi;
      v.spyDirection
        .set(
          -Math.sin(spyTheta) * Math.cos(spyPitch),
          Math.sin(spyPitch),
          -Math.cos(spyTheta) * Math.cos(spyPitch),
        )
        .applyQuaternion(ship.quaternion)
        .normalize();
      v.spyPosition
        .copy(SPYGLASS_EYE_OFFSET)
        .applyQuaternion(ship.quaternion)
        .add(ship.position);
      v.spyLook
        .copy(v.spyPosition)
        .addScaledVector(v.spyDirection, CAMERA.spyglass.lookDistance);
      v.lookTarget.lerp(v.spyLook, spy.blend);
      v.desired.lerp(v.spyPosition, spy.blend);
    }
    const nextFov = THREE.MathUtils.lerp(
      spy.baseFov,
      CAMERA.spyglass.fov / spy.zoom,
      spy.blend,
    );
    if (Math.abs(camera.fov - nextFov) > 0.001) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix(); // Obligatorio tras cambiar el fov, si no la cámara no se entera
    }
    spy.fovScale = camera.fov / spy.baseFov;

    const transition = exitCamera.current;
    const isExitBoost = worldState.teleportPhase === "boost";
    if (
      isExitBoost ||
      transition.mode === "waiting" ||
      transition.mode === "departure-delay"
    ) {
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
