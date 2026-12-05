import { BarcoPrueba } from "@/components/canvas/models/BarcoPrueba";
import ShipFireEffect from "@/components/canvas/ShipFireEffect";
import { SHIP, SHIP_SPAWN_POSITION } from "@/config/ship";
import { useShipDamageStore } from "@/store/useShipDamageStore";
import { VORTEX_CONFIG } from "@/config/vortex";
import { WORLD, WORLD_BARRIER } from "@/config/world";
import { MODES, useGameStore } from "@/store/useGameStore";
import { playAudioEffect } from "@/utils/audio";
import { updateIslandProximity } from "@/utils/islandProximity";
import { sampleWave } from "@/utils/waves";
import { worldState } from "@/utils/worldState";
import { Center, useKeyboardControls } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { CapsuleCollider, RigidBody } from "@react-three/rapier";
import { useRef } from "react";
import * as THREE from "three";

// Controla el barco (Ship) en la escena: movimiento, giros, posición inicial y altura sobre el agua.
// Sus valores ajustables se encuentran en config/ship.js.

// Si el barco avanza "de lado", cambia este valor a 0, Math.PI / 2, Math.PI o -Math.PI / 2
const MODEL_YAW_OFFSET = Math.PI / 2;

function isValidPosition({ x, y, z }) {
  const { left, right, back, front, bottom, top } = WORLD.bounds;
  const centerX = (left + right) / 2;
  const centerZ = (back + front) / 2;
  const radius = Math.min((right - left) / 2, (front - back) / 2);

  return (
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    Number.isFinite(z) &&
    y >= bottom &&
    y <= top &&
    (x - centerX) ** 2 + (z - centerZ) ** 2 <= radius ** 2
  );
}

function recordWorldBarrierImpact(position, contactPoint) {
  const { left, right, back, front, bottom, top } = WORLD.bounds;
  const centerX = (left + right) / 2;
  const centerY = (bottom + top) / 2;
  const centerZ = (back + front) / 2;
  const radius = Math.min(
    Math.abs(right - left) / 2,
    Math.abs(front - back) / 2,
  );
  const offsetX = position.x - centerX;
  const offsetZ = position.z - centerZ;
  const distance = Math.hypot(offsetX, offsetZ);
  if (distance === 0) return;

  const impactY = Number.isFinite(contactPoint?.y)
    ? contactPoint.y
    : position.y;
  const impact = worldState.barrierImpact;
  impact.position.set(
    centerX + (offsetX / distance) * radius,
    THREE.MathUtils.clamp(
      impactY,
      centerY - WORLD_BARRIER.height / 2,
      centerY + WORLD_BARRIER.height / 2,
    ),
    centerZ + (offsetZ / distance) * radius,
  );
  impact.version += 1;
}

function sampleVortexWallRadius(depth) {
  const profile = VORTEX_CONFIG.vortexWallProfile;
  for (let i = 1; i < profile.length; i++) {
    const [lowerDepth, lowerRadius] = profile[i - 1];
    const [upperDepth, upperRadius] = profile[i];
    if (depth <= upperDepth) {
      const progress = THREE.MathUtils.clamp(
        (depth - lowerDepth) / (upperDepth - lowerDepth),
        0,
        1,
      );
      return THREE.MathUtils.lerp(lowerRadius, upperRadius, progress);
    }
  }
  return profile[profile.length - 1][1];
}

function getVortexWallFrame(depth) {
  const sampleStep = 0.025;
  const lowerDepth = Math.max(0, depth - sampleStep);
  const upperDepth = Math.min(1, depth + sampleStep);
  const radialRun =
    Math.abs(
      sampleVortexWallRadius(upperDepth) -
        sampleVortexWallRadius(lowerDepth),
    ) * VORTEX_CONFIG.vortexScale;
  const verticalRun =
    (upperDepth - lowerDepth) *
    (VORTEX_CONFIG.seaLevel - VORTEX_CONFIG.oceanFloorY);
  const slopeAngle = Math.atan2(verticalRun, radialRun);
  const normalLength = Math.hypot(radialRun, verticalRun) || 1;
  return {
    bank: THREE.MathUtils.clamp(
      slopeAngle,
      VORTEX_CONFIG.suctionRollMin,
      VORTEX_CONFIG.suctionRollMax,
    ),
    normalRadial: verticalRun / normalLength,
    normalY: -radialRun / normalLength,
  };
}

// Se mantiene separado del archivo generado del modelo para que regenerarlo no borre esta lógica.
export default function Ship() {
  const health = useShipDamageStore((state) => state.health);
  const maxHealth = useShipDamageStore((state) => state.maxHealth);
  // Referencia que, permite modificar su posición y rotación barco.
  const shipRef = useRef();
  const [, get] = useKeyboardControls(); // Hook de Drei para escuchar las teclas del teclado en tiempo real.

  const vectors = useRef({
    forward: new THREE.Vector3(), // Vector de avance hacia adelante (-Z)
    quaternion: new THREE.Quaternion(), // Orientación del barco (valores: x, y, z, w). Evita bloqueos de giro y conecta la rotación con Rapier.
    euler: new THREE.Euler(), // rotación del barco en los 3 ángulos (X, Y, Z en radianes)
  });
  // Rumbo o (yaw) del barco: giro horizontal IZ/DR sobre el eje Y en radianes (0 = mirando al frente).
  const yaw = useRef(0);
  const swayRef = useRef(); // Grupo visual que sube, baja y se inclina; el cuerpo físico de Rapier no se mueve.
  const modelTiltRef = useRef();
  const wave = useRef({ height: 0, slopeX: 0, slopeZ: 0 }); // Altura y pendiente de la ola en la posición del barco
  const lastSafePosition = useRef(new THREE.Vector3(...SHIP_SPAWN_POSITION));
  const contactNormals = useRef(new Map());
  const lastBarrierImpact = useRef(-Infinity);
  const teleport = useRef({
    phase: "idle",
    elapsed: 0,
    startRadius: 0,
    startAngle: 0,
    startY: 0,
  });

  // BUCLE DE ANIMACIÓN (useFrame): Se ejecuta en cada fotograma
  useFrame((state, delta) => {
    const body = shipRef.current;
    // Si el barco aún no se ha montado en la escena, detiene la ejecución para evitar errores.
    if (!body) return;
    const position = body.translation();
    const restoreSafePosition = () => {
      body.setTranslation(lastSafePosition.current, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      if (!Number.isFinite(yaw.current)) yaw.current = 0;
      const { quaternion, euler } = vectors.current;
      quaternion.setFromEuler(euler.set(0, yaw.current, 0));
      body.setRotation(quaternion, true);
      contactNormals.current.clear();
    };

    if (teleport.current.phase === "idle") {
      if (!isValidPosition(position)) {
        restoreSafePosition();
        return;
      }
      lastSafePosition.current.set(position.x, position.y, position.z);

      const elapsedTime = state.clock.elapsedTime;
      if (!Number.isFinite(elapsedTime) || !Number.isFinite(delta)) {
        restoreSafePosition();
        return;
      }
      // VAIVÉN CON EL OLEAJE (HU08): sincroniza la altura y pendiente con el shader de Ocean.jsx.
      const w = sampleWave(position.x, position.z, elapsedTime, wave.current);
      if (
        !Number.isFinite(w.height) ||
        !Number.isFinite(w.slopeX) ||
        !Number.isFinite(w.slopeZ)
      ) {
        restoreSafePosition();
        return;
      }
      const sway = swayRef.current;
      if (sway) {
        const forwardX = -Math.sin(yaw.current);
        const forwardZ = -Math.cos(yaw.current);
        const starboardX = Math.cos(yaw.current);
        const starboardZ = -Math.sin(yaw.current);
        sway.position.y = THREE.MathUtils.damp(
          sway.position.y,
          w.height * SHIP.swayHeave,
          7,
          delta,
        );
        sway.rotation.x = THREE.MathUtils.damp(
          sway.rotation.x,
          (w.slopeX * forwardX + w.slopeZ * forwardZ) * SHIP.swayPitch,
          4.5,
          delta,
        );
        sway.rotation.z = THREE.MathUtils.damp(
          sway.rotation.z,
          (w.slopeX * starboardX + w.slopeZ * starboardZ) * SHIP.swayRoll,
          4.5,
          delta,
        );
      }
      // El barco puede navegar también durante el combate; solo se inmoviliza en pantallas y paneles.
      const mode = useGameStore.getState().mode;
      if (mode !== MODES.NAVIGATION && mode !== MODES.COMBAT) {
        body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        return;
      }
    }
    if (teleport.current.phase !== "idle") {
      const state = teleport.current;
      if (!Number.isFinite(delta)) return;
      const timeScale =
        state.phase === "suction"
          ? VORTEX_CONFIG.suctionTimeScale
          : state.phase === "boost"
            ? VORTEX_CONFIG.exitTimeScale
            : 1;
      state.elapsed += delta * timeScale;
      if (swayRef.current) {
        swayRef.current.position.y = 0;
        if (state.phase !== "boost") {
          swayRef.current.rotation.x = 0;
          swayRef.current.rotation.z = 0;
        }
      }
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);

      if (state.phase === "suction") {
        const progress = THREE.MathUtils.clamp(
          state.elapsed / VORTEX_CONFIG.suctionDuration,
          0,
          1,
        );
        const eased = progress * progress * (3 - 2 * progress);
        const angle =
          state.startAngle + VORTEX_CONFIG.suctionRotationSpeed * state.elapsed;
        const depthRange =
          VORTEX_CONFIG.seaLevel - VORTEX_CONFIG.oceanFloorY;
        const startDepth = THREE.MathUtils.clamp(
          (VORTEX_CONFIG.seaLevel - state.startY) / depthRange,
          0,
          1,
        );
        const targetDepth = THREE.MathUtils.clamp(
          (VORTEX_CONFIG.seaLevel - VORTEX_CONFIG.descentY) / depthRange,
          0,
          1,
        );
        const depth = THREE.MathUtils.lerp(startDepth, targetDepth, eased);
        const wallRadius =
          sampleVortexWallRadius(depth) * VORTEX_CONFIG.vortexScale;
        const hullHalfWidth =
          (SHIP.colliders[0].right - SHIP.colliders[0].left) / 2;
        const wallBlend = THREE.MathUtils.smoothstep(progress, 0, 0.08);
        const wallFrame = getVortexWallFrame(depth);
        const wallContactRadius = Math.max(
          wallRadius -
            hullHalfWidth +
            VORTEX_CONFIG.wallEmbedDepth * wallFrame.normalRadial,
          0,
        );
        const radius = THREE.MathUtils.lerp(
          state.startRadius,
          wallContactRadius,
          wallBlend,
        );
        const targetY =
          VORTEX_CONFIG.seaLevel -
          depth * depthRange +
          VORTEX_CONFIG.wallEmbedDepth *
            wallFrame.normalY *
            wallBlend;
        const wallBank = wallFrame.bank * wallBlend;
        body.setTranslation(
          {
            x: VORTEX_CONFIG.entryXZ[0] + Math.cos(angle) * radius,
            y: targetY,
            z: VORTEX_CONFIG.entryXZ[1] + Math.sin(angle) * radius,
          },
          true,
        );
        yaw.current = Math.PI - angle;
        vectors.current.quaternion.setFromEuler(
          vectors.current.euler.set(0, yaw.current, 0),
        );
        body.setRotation(vectors.current.quaternion, true);
        if (modelTiltRef.current) {
          // Positive local-X rotation tilts the deck toward starboard, facing the vortex center.
          modelTiltRef.current.rotation.x = wallBank;
          modelTiltRef.current.rotation.z =
            -VORTEX_CONFIG.suctionPitch * wallBlend;
        }

        if (progress === 1) {
          state.phase = "fadeIn";
          worldState.teleportPhase = "fadeIn";
          state.elapsed = 0;
          worldState.vortexTimeScale = 1;
          useGameStore.getState().setTeleportFading(true);
        }
      } else if (state.phase === "fadeIn") {
        if (state.elapsed >= VORTEX_CONFIG.fadeInDuration) {
          const [exitX, portalZ] = VORTEX_CONFIG.portalXZ;
          const exitZ =
            portalZ -
            VORTEX_CONFIG.portalFrameHalfDepthLocal *
              VORTEX_CONFIG.portalScale -
            SHIP.colliders[0].front -
            VORTEX_CONFIG.portalExitClearance;
          body.setTranslation(
            { x: exitX, y: VORTEX_CONFIG.exitY, z: exitZ },
            true,
          );
          playAudioEffect("portalExit");
          yaw.current = VORTEX_CONFIG.exitYaw;
          vectors.current.quaternion.setFromEuler(
            vectors.current.euler.set(0, yaw.current, 0),
          );
          body.setRotation(vectors.current.quaternion, true);
          contactNormals.current.clear();
          lastSafePosition.current.set(
            exitX,
            VORTEX_CONFIG.exitY,
            exitZ,
          );
          worldState.shipPosition.set(exitX, VORTEX_CONFIG.exitY, exitZ);
          worldState.shipHeading = VORTEX_CONFIG.exitYaw;
          worldState.shipSpeed = 0;
          worldState.cameraSnapVersion += 1;
          if (modelTiltRef.current) {
            modelTiltRef.current.rotation.x = 0;
            modelTiltRef.current.rotation.z = 0;
          }
          state.phase = "blackHold";
          worldState.teleportPhase = "blackHold";
          state.elapsed = 0;
        }
      } else if (state.phase === "blackHold") {
        if (state.elapsed >= VORTEX_CONFIG.blackHoldDuration) {
          useGameStore.getState().setTeleportFading(false);
          worldState.portalTimeScale = VORTEX_CONFIG.exitTimeScale;
          state.phase = "boost";
          worldState.teleportPhase = "boost";
          state.elapsed = 0;
        }
      } else if (state.phase === "boost") {
        const progress = THREE.MathUtils.clamp(
          state.elapsed / VORTEX_CONFIG.exitBoostDuration,
          0,
          1,
        );
        const stabilization = 1 - progress;
        const speed =
          VORTEX_CONFIG.exitBoostSpeed *
          VORTEX_CONFIG.exitTimeScale *
          stabilization;
        const settlingPhase =
          state.elapsed * VORTEX_CONFIG.exitStabilizationFrequency;
        if (swayRef.current) {
          swayRef.current.rotation.x =
            swayRef.current.rotation.x * stabilization +
            Math.sin(settlingPhase) *
              VORTEX_CONFIG.exitStabilizationPitch *
              stabilization;
          swayRef.current.rotation.z =
            swayRef.current.rotation.z * stabilization +
            Math.cos(settlingPhase) *
              VORTEX_CONFIG.exitStabilizationRoll *
              stabilization;
        }
        if (modelTiltRef.current) {
          modelTiltRef.current.rotation.z =
            Math.sin(settlingPhase) *
            VORTEX_CONFIG.exitStabilizationPitch *
            stabilization;
        }
        body.setLinvel(
          {
            x: -Math.sin(yaw.current) * speed,
            y: 0,
            z: -Math.cos(yaw.current) * speed,
          },
          true,
        );
        if (progress === 1) {
          body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          teleport.current.phase = "idle";
          worldState.teleportPhase = "idle";
          worldState.portalTimeScale = 1;
          useGameStore.getState().setTeleporting(false);
        }
      }
      return;
    }
    // Lee las teclas configuradas para generar el movimiento de navegación.
    const { forward, back, left, right } = get();
    // CÁLCULO DE VELOCIDAD CON FRENADO AUTOMÁTICO:
    // Entre más cerca esté de una isla, el barco se vera obligando a desacelerar.
    const speed = SHIP.speed * updateIslandProximity(position);
    if (
      Math.hypot(
        position.x - VORTEX_CONFIG.entryXZ[0],
        position.z - VORTEX_CONFIG.entryXZ[1],
      ) <= VORTEX_CONFIG.triggerRadius
    ) {
      const dx = position.x - VORTEX_CONFIG.entryXZ[0];
      const dz = position.z - VORTEX_CONFIG.entryXZ[1];
      const startAngle = Math.atan2(dz, dx);
      teleport.current = {
        phase: "suction",
        elapsed: 0,
        startRadius: Math.hypot(dx, dz),
        startAngle,
        startY: position.y,
      };
      contactNormals.current.clear();
      if (swayRef.current) {
        swayRef.current.position.y = 0;
        swayRef.current.rotation.x = 0;
        swayRef.current.rotation.z = 0;
      }
      if (modelTiltRef.current) {
        modelTiltRef.current.rotation.x = 0;
        modelTiltRef.current.rotation.z = 0;
      }
      worldState.teleportPhase = "suction";
      yaw.current = Math.PI - startAngle;
      vectors.current.quaternion.setFromEuler(
        vectors.current.euler.set(0, yaw.current, 0),
      );
      body.setRotation(vectors.current.quaternion, true);
      worldState.vortexTimeScale = VORTEX_CONFIG.suctionTimeScale;
      useGameStore.getState().setTeleporting(true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      useGameStore.getState().backToNavigation();
      return;
    }
    const direction = (forward ? 1 : 0) - (back ? 1 : 0); // dirección de avance: 1 = adelante, -1 = atrás, 0 = detenido
    const turn = (left ? 1 : 0) - (right ? 1 : 0);

    // No teletransporta la cápsula en plena colisión; espera a que el solver libere el contacto.
    const v = vectors.current;
    if (contactNormals.current.size === 0) {
      yaw.current += SHIP.turnSpeed * turn * delta;
      v.quaternion.setFromEuler(v.euler.set(0, yaw.current, 0));
      body.setRotation(v.quaternion, true);
    }
    v.quaternion.setFromEuler(v.euler.set(0, yaw.current, 0));
    v.forward.set(0, 0, -1).applyQuaternion(v.quaternion);
    const velocity = {
      x: v.forward.x * speed * direction,
      y: 0,
      z: v.forward.z * speed * direction,
    };
    for (const normal of contactNormals.current.values()) {
      const intoContact = velocity.x * normal.x + velocity.z * normal.z;
      if (intoContact < 0) {
        velocity.x -= intoContact * normal.x;
        velocity.z -= intoContact * normal.z;
      }
    }
    body.setLinvel(velocity, true);
  });

  const processCollisionEnter = ({ name, colliderHandle, otherCollider }) => {
    if (teleport.current.phase !== "idle") return;
    const body = shipRef.current;
    if (
      !body ||
      !body.isValid() ||
      !otherCollider ||
      !otherCollider.isValid()
    ) {
      return;
    }
    const position = body.translation();
    const otherPosition = otherCollider.translation();
    const outward = new THREE.Vector3(
      position.x - otherPosition.x,
      0,
      position.z - otherPosition.z,
    );
    if (!Number.isFinite(outward.x) || !Number.isFinite(outward.z)) return;
    if (outward.lengthSq() === 0) return;

    if (name === "world-walls") {
      const impactTime = performance.now() / 1000;
      if (
        impactTime - lastBarrierImpact.current >=
        WORLD_BARRIER.impactCooldown
      ) {
        lastBarrierImpact.current = impactTime;
        recordWorldBarrierImpact(position, null);
      }
    }

    outward.normalize();
    contactNormals.current.set(colliderHandle, outward);
  };

  const handleCollisionEnter = ({ other }) => {
    const name = other.rigidBodyObject?.name ?? "";
    // HT06: las balas no frenan ni bloquean al barco.
    if (name === "bullet") return;
    const collision = {
      name,
      colliderHandle: other.collider.handle,
      otherCollider: other.collider,
    };
    queueMicrotask(() => processCollisionEnter(collision));
  };

  const handleCollisionExit = ({ other }) => {
    const colliderHandle = other.collider.handle;
    queueMicrotask(() => contactNormals.current.delete(colliderHandle));
  };
  // Solo activar esta linea de código si queremos hacer el tes de falla de renderizado en la escena 3D
  // throw new Error("prueba HU31");

  return (
    // Cuerpo rígido del barco: name="ship" permite que FollowCamera y Atmosphere lo rastreen.
    // colliders={false} desactiva mallas automáticas para usar la cápsula definida en config/ship.js.
    // gravityScale={0} y lockRotations bloquean caída y vuelcos; useFrame controla el giro.
    //enabledTranslations: controla qu ejes del espacio puede desplazarse el barco (X y Z, pero no Y).
    <RigidBody
      ref={shipRef}
      name="ship"
      position={SHIP_SPAWN_POSITION}
      colliders={false}
      canSleep={false}
      linearDamping={4}
      angularDamping={4}
      ccd
      gravityScale={0}
      lockRotations
      enabledTranslations={[true, true, true]}
      onCollisionEnter={handleCollisionEnter}
      onCollisionExit={handleCollisionExit}
    >
      {SHIP.colliders.map((c, index) => {
        const radius = Math.min((c.right - c.left) / 2, (c.top - c.bottom) / 2);
        const halfHeight = Math.max(0.1, (c.front - c.back) / 2 - radius);

        return (
          <CapsuleCollider
            key={`${c.label ?? index}:${c.left},${c.right},${c.back},${c.front},${c.bottom},${c.top}`}
            args={[halfHeight, radius]}
            rotation={[Math.PI / 2, 0, 0]}
            position={[
              (c.left + c.right) / 2,
              (c.bottom + c.top) / 2,
              (c.back + c.front) / 2,
            ]}
            friction={0}
            restitution={0}
          />
        );
      })}
      {/* CONTENEDOR DE VAIVÉN Y CORRECCIÓN VISUAL:
          swayRef aplica el vaivén  y balanceo de las olas (HU08).
          El grupo interno aplica el desfase de rotación (MODEL_YAW_OFFSET) y la altura 'waterline'. */}
      <group ref={swayRef}>
        <group rotation={[0, MODEL_YAW_OFFSET, 0]} position-y={-SHIP.waterline}>
          <group ref={modelTiltRef}>
            {/* ENCAPSULADOR DE CENTRADO DE DREI:
                El atributo 'top' alinea la parte inferior del modelo 3D exactamente en el punto Y=0.
              */}
            <Center top>
              {/* El archivo 3D de la malla/geometría del barco */}
              <BarcoPrueba />
            </Center>
            {health < maxHealth && (
              <ShipFireEffect intensity={1 + (maxHealth - health) / 50} />
            )}
          </group>
        </group>
      </group>
    </RigidBody>
  );
}
