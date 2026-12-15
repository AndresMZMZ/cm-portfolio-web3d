import { BarcoPrueba } from "@/components/canvas/models/BarcoPrueba";
import CombatHealthBar from "@/components/canvas/CombatHealthBar";
import ShipFireEffect from "@/components/canvas/ShipFireEffect";
import { ISLANDS } from "@/config/islands";
import {
  SHIP,
  SHIP_SPAWN_HEADING,
  SHIP_SPAWN_POSITION,
} from "@/config/ship";
import { useBulletStore } from "@/store/useBulletStore";
import { useEnemyStore } from "@/store/useEnemyStore";
import { useShipDamageStore } from "@/store/useShipDamageStore";
import { VORTEX_CONFIG } from "@/config/vortex";
import { WORLD, WORLD_BARRIER } from "@/config/world";
import { MODES, useGameStore } from "@/store/useGameStore";
import { playAudioEffect } from "@/utils/audio";
import { updateIslandProximity } from "@/utils/islandProximity";
import {
  getVortexExitPosition,
  getVortexSuctionPose,
} from "@/utils/vortexMotion";
import { sampleWave } from "@/utils/waves";
import { worldState } from "@/utils/worldState";
import { Center, useKeyboardControls } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { CapsuleCollider, RigidBody } from "@react-three/rapier";
import { useEffect, useRef } from "react";
import * as THREE from "three";

// Controla el barco (Ship) en la escena: movimiento, giros, posición inicial y altura sobre el agua.
// Sus valores ajustables se encuentran en config/ship.js.

// Si el barco avanza "de lado", cambia este valor a 0, Math.PI / 2, Math.PI o -Math.PI / 2
const MODEL_YAW_OFFSET = Math.PI / 2;
const SINK_DURATION = 3.2;
const SINK_DEPTH = 150;
const SINK_PITCH = 0.3;
const SINK_ROLL = 0.18;
const RESPAWN_DELAY_MS = 4200;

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

// Se mantiene separado del archivo generado del modelo para que regenerarlo no borre esta lógica.
export default function Ship() {
  const health = useShipDamageStore((state) => state.health);
  const maxHealth = useShipDamageStore((state) => state.maxHealth);
  const isSunk = useShipDamageStore((state) => state.isSunk);
  const fireHits = useShipDamageStore((state) => state.fireHits);
  // Referencia que, permite modificar su posición y rotación barco.
  const shipRef = useRef();
  const [, get] = useKeyboardControls(); // Hook de Drei para escuchar las teclas del teclado en tiempo real.
  const wasSunk = useRef(false);
  const sinkElapsed = useRef(0);

  const vectors = useRef({
    forward: new THREE.Vector3(), // Vector de avance hacia adelante (-Z)
    quaternion: new THREE.Quaternion(), // Orientación del barco (valores: x, y, z, w). Evita bloqueos de giro y conecta la rotación con Rapier.
    euler: new THREE.Euler(), // rotación del barco en los 3 ángulos (X, Y, Z en radianes)
  });
  // Rumbo o (yaw) del barco: giro horizontal IZ/DR sobre el eje Y en radianes (0 = mirando al frente).
  const yaw = useRef(SHIP_SPAWN_HEADING);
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
    fadeStarted: false,
    ticket: null,
  });
  const mapTravel = useRef({
    phase: "idle",
    elapsed: 0,
    target: null,
    heading: 0,
  });

  useEffect(() => {
    if (!isSunk) return undefined;

    const { cancelPendingSalvos } = useBulletStore.getState();
    cancelPendingSalvos("player");
    cancelPendingSalvos("enemy");
    useGameStore.getState().backToNavigation();
    useGameStore.getState().setNearIsland(null);
    useGameStore.getState().setTeleporting(false);
    useGameStore.getState().setTeleportFading(false);

    const timeout = window.setTimeout(
      () => useShipDamageStore.getState().respawnShip(),
      RESPAWN_DELAY_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [isSunk]);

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
      if (!Number.isFinite(yaw.current)) yaw.current = SHIP_SPAWN_HEADING;
      const { quaternion, euler } = vectors.current;
      quaternion.setFromEuler(euler.set(0, yaw.current, 0));
      body.setRotation(quaternion, true);
      contactNormals.current.clear();
    };

    if (useShipDamageStore.getState().isSunk) {
      if (!wasSunk.current) {
        wasSunk.current = true;
        sinkElapsed.current = 0;
        const transit = teleport.current;
        if (transit.ticket) {
          useEnemyStore
            .getState()
            .releaseVortexTransit(transit.ticket.id);
        }
        if (transit.phase === "suction") worldState.vortexTimeScale = 1;
        if (transit.phase === "boost") worldState.portalTimeScale = 1;
        teleport.current = {
          phase: "idle",
          elapsed: 0,
          startRadius: 0,
          startAngle: 0,
          startY: 0,
          fadeStarted: false,
          ticket: null,
        };
        mapTravel.current = {
          phase: "idle",
          elapsed: 0,
          target: null,
          heading: 0,
        };
        useGameStore.getState().clearMapTravelRequest();
        worldState.teleportPhase = "idle";
        worldState.shipSpeed = 0;
        contactNormals.current.clear();
      }

      sinkElapsed.current += Math.min(delta, 0.1);
      const progress = THREE.MathUtils.clamp(
        sinkElapsed.current / SINK_DURATION,
        0,
        1,
      );
      const eased = 1 - (1 - progress) ** 3;
      const sinkingPosition = body.translation();
      const sea = sampleWave(
        sinkingPosition.x,
        sinkingPosition.z,
        state.clock.elapsedTime,
        wave.current,
      );
      if (swayRef.current) {
        swayRef.current.visible = progress < 1;
        swayRef.current.position.y = sea.height - SINK_DEPTH * eased;
        swayRef.current.rotation.x = SINK_PITCH * eased;
        swayRef.current.rotation.z = SINK_ROLL * eased;
      }
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      return;
    }

    if (wasSunk.current) {
      wasSunk.current = false;
      sinkElapsed.current = 0;
      const spawn = {
        x: SHIP_SPAWN_POSITION[0],
        y: SHIP_SPAWN_POSITION[1],
        z: SHIP_SPAWN_POSITION[2],
      };
      body.setTranslation(spawn, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      yaw.current = SHIP_SPAWN_HEADING;
      vectors.current.quaternion.setFromEuler(
        vectors.current.euler.set(0, yaw.current, 0),
      );
      body.setRotation(vectors.current.quaternion, true);
      lastSafePosition.current.set(spawn.x, spawn.y, spawn.z);
      contactNormals.current.clear();
      worldState.shipPosition.set(spawn.x, spawn.y, spawn.z);
      worldState.shipHeading = SHIP_SPAWN_HEADING;
      worldState.shipSpeed = 0;
      worldState.cameraSnapVersion += 1;
      if (swayRef.current) {
        swayRef.current.visible = true;
        swayRef.current.position.set(0, 0, 0);
        swayRef.current.rotation.set(0, 0, 0);
      }
      if (modelTiltRef.current) modelTiltRef.current.rotation.set(0, 0, 0);
      return;
    }

    const gameStore = useGameStore.getState();
    if (
      mapTravel.current.phase === "idle" &&
      gameStore.mapTravelRequest !== null
    ) {
      const destinationId = gameStore.mapTravelRequest;
      gameStore.clearMapTravelRequest();
      const island = ISLANDS.find((item) => item.id === destinationId);
      const offset = island?.mapArrival?.offset;
      const target = offset && {
        x: island.position[0] + offset[0],
        y: SHIP_SPAWN_POSITION[1] + offset[1],
        z: island.position[2] + offset[2],
      };
      const heading = island?.mapArrival?.heading;
      if (
        !target ||
        ![target.x, target.y, target.z, heading].every(Number.isFinite) ||
        !isValidPosition(target)
      ) {
        console.error(
          `No se puede viajar al destino del mapa "${destinationId}": punto de llegada inválido.`,
        );
        gameStore.setTeleportFading(false);
        gameStore.setTeleporting(false);
        return;
      }

      mapTravel.current = { phase: "fadeOut", elapsed: 0, target, heading };
      worldState.teleportPhase = "mapTravel";
      worldState.shipSpeed = 0;
      gameStore.setNearIsland(null);
      gameStore.setTeleportFading(true);
    }

    if (mapTravel.current.phase !== "idle") {
      const travel = mapTravel.current;
      if (!Number.isFinite(delta)) return;
      travel.elapsed += delta;
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      if (swayRef.current) {
        swayRef.current.position.y = 0;
        swayRef.current.rotation.set(0, 0, 0);
      }
      if (modelTiltRef.current) modelTiltRef.current.rotation.set(0, 0, 0);

      if (
        travel.phase === "fadeOut" &&
        travel.elapsed >= VORTEX_CONFIG.fadeOutDuration
      ) {
        body.setTranslation(travel.target, true);
        yaw.current = travel.heading;
        vectors.current.quaternion.setFromEuler(
          vectors.current.euler.set(0, yaw.current, 0),
        );
        body.setRotation(vectors.current.quaternion, true);
        contactNormals.current.clear();
        lastSafePosition.current.set(
          travel.target.x,
          travel.target.y,
          travel.target.z,
        );
        worldState.shipPosition.set(
          travel.target.x,
          travel.target.y,
          travel.target.z,
        );
        worldState.shipHeading = travel.heading;
        worldState.shipSpeed = 0;
        worldState.cameraSnapVersion += 1;
        travel.phase = "blackHold";
        travel.elapsed = 0;
      } else if (
        travel.phase === "blackHold" &&
        travel.elapsed >= VORTEX_CONFIG.blackHoldDuration
      ) {
        gameStore.setTeleportFading(false);
        travel.phase = "fadeIn";
        travel.elapsed = 0;
      } else if (
        travel.phase === "fadeIn" &&
        travel.elapsed >= VORTEX_CONFIG.fadeInDuration
      ) {
        worldState.teleportPhase = "idle";
        gameStore.setTeleporting(false);
        mapTravel.current = {
          phase: "idle",
          elapsed: 0,
          target: null,
          heading: 0,
        };
      }
      return;
    }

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
        const suction = getVortexSuctionPose(state);
        body.setTranslation(suction.position, true);
        yaw.current = suction.yaw;
        vectors.current.quaternion.setFromEuler(
          vectors.current.euler.set(0, yaw.current, 0),
        );
        body.setRotation(vectors.current.quaternion, true);
        if (modelTiltRef.current) {
          // Positive local-X rotation tilts the deck toward starboard, facing the vortex center.
          modelTiltRef.current.rotation.x = suction.bank;
          modelTiltRef.current.rotation.z = suction.pitch;
        }

        if (suction.progress === 1) {
          state.phase = "fadeIn";
          worldState.teleportPhase = "fadeIn";
          state.elapsed = 0;
          state.fadeStarted = false;
          worldState.vortexTimeScale = 1;
        }
      } else if (state.phase === "fadeIn") {
        const isFirstTransit = useEnemyStore
          .getState()
          .isVortexTransitFirst(state.ticket);
        if (isFirstTransit && !state.fadeStarted) {
          state.fadeStarted = true;
          state.elapsed = 0;
          useGameStore.getState().setTeleportFading(true);
        } else if (
          isFirstTransit &&
          state.elapsed >= VORTEX_CONFIG.fadeInDuration
        ) {
          const exit = getVortexExitPosition(state.ticket.slot);
          body.setTranslation(exit, true);
          playAudioEffect("portalExit");
          yaw.current = VORTEX_CONFIG.exitYaw;
          vectors.current.quaternion.setFromEuler(
            vectors.current.euler.set(0, yaw.current, 0),
          );
          body.setRotation(vectors.current.quaternion, true);
          contactNormals.current.clear();
          lastSafePosition.current.set(exit.x, exit.y, exit.z);
          worldState.shipPosition.set(exit.x, exit.y, exit.z);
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
          useEnemyStore
            .getState()
            .releaseVortexTransit(state.ticket?.id);
          teleport.current.phase = "idle";
          teleport.current.ticket = null;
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
        fadeStarted: false,
        ticket: useEnemyStore
          .getState()
          .enqueueVortexTransit("player"),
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
    if (
      useShipDamageStore.getState().isSunk ||
      teleport.current.phase !== "idle"
    ) {
      return;
    }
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
    // Mantiene el casco a nivel del mar; la succión todavía actualiza Y mediante setTranslation.
    <RigidBody
      ref={shipRef}
      name="ship"
      position={SHIP_SPAWN_POSITION}
      rotation={[0, SHIP_SPAWN_HEADING, 0]}
      colliders={false}
      canSleep={false}
      linearDamping={4}
      angularDamping={4}
      ccd
      gravityScale={0}
      lockRotations
      enabledTranslations={[true, false, true]}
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
          <group ref={modelTiltRef} name="ship-fire-anchor">
            {/* ENCAPSULADOR DE CENTRADO DE DREI:
                El atributo 'top' alinea la parte inferior del modelo 3D exactamente en el punto Y=0.
              */}
            <Center top>
              {/* El archivo 3D de la malla/geometría del barco */}
              <BarcoPrueba />
            </Center>
            {fireHits.length > 0 && (
              <ShipFireEffect
                positions={fireHits}
                intensity={1 + (maxHealth - health) / 50}
              />
            )}
          </group>
        </group>
        <CombatHealthBar
          health={health}
          maxHealth={maxHealth}
          color="#25c8b3"
          label="Jugador"
        />
      </group>
    </RigidBody>
  );
}
