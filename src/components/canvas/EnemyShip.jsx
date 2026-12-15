import CombatHealthBar from "@/components/canvas/CombatHealthBar";
import EnemyWreck from "@/components/canvas/EnemyWreck";
import { EnemyHull } from "@/components/canvas/models/BarcoEnemigo";
import ShipFireEffect from "@/components/canvas/ShipFireEffect";
import { BULLET } from "@/config/bullets";
import { ENEMY_SHIP } from "@/config/enemyShip";
import { SHIP } from "@/config/ship";
import { VORTEX_CONFIG } from "@/config/vortex";
import { useBulletStore } from "@/store/useBulletStore";
import { enemyPose, useEnemyStore } from "@/store/useEnemyStore";
import { useShipDamageStore } from "@/store/useShipDamageStore";
import { playAudioEffect } from "@/utils/audio";
import { getFlightTime, getRange } from "@/utils/ballistics";
import { getSalvoShots } from "@/utils/cannons";
import {
  getVortexExitPosition,
  getVortexSuctionPose,
} from "@/utils/vortexMotion";
import {
  isEnemyRouteSegmentFree,
  pickDetourWaypoint,
  pickNearbyPoint,
  pickRandomPoint,
  pickWaypoint,
  pickWaypointToVortex,
} from "@/utils/enemyRoute";
import { sampleWave } from "@/utils/waves";
import { worldState } from "@/utils/worldState";
import { useFrame, useThree } from "@react-three/fiber";
import {
  CapsuleCollider,
  RigidBody,
  useBeforePhysicsStep,
} from "@react-three/rapier";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const VORTEX_VISIT_RANGE = ENEMY_SHIP.vortexVisitLegs;
const wrapAngle = (angle) =>
  THREE.MathUtils.euclideanModulo(angle + Math.PI, Math.PI * 2) - Math.PI;

function getAimElevation(distance) {
  let bestElevation = BULLET.minElevation;
  let bestError = Infinity;
  for (let step = 0; step <= 32; step++) {
    const elevation = THREE.MathUtils.lerp(
      BULLET.minElevation,
      BULLET.maxElevation,
      step / 32,
    );
    const error = Math.abs(getRange(elevation) - distance);
    if (error < bestError) {
      bestError = error;
      bestElevation = elevation;
    }
  }
  return bestElevation;
}

function EnemyRouteDebug({ pose, route }) {
  const lineGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(6), 3),
    );
    return geometry;
  }, []);
  const marker = useRef();

  useEffect(() => () => lineGeometry.dispose(), [lineGeometry]);

  // oxlint-disable react/immutability -- The route buffer is a Three.js resource updated on each frame.
  useFrame(() => {
    const waypoint = route.current.waypoint;
    if (!waypoint) {
      lineGeometry.setDrawRange(0, 0);
      if (marker.current) marker.current.visible = false;
      return;
    }

    const positions = lineGeometry.attributes.position.array;
    positions[0] = 0;
    positions[1] = 30;
    positions[2] = 0;
    positions[3] = waypoint.x - pose.current.x;
    positions[4] = 30;
    positions[5] = waypoint.z - pose.current.z;
    lineGeometry.attributes.position.needsUpdate = true;
    lineGeometry.setDrawRange(0, 2);
    if (marker.current) {
      marker.current.position.set(positions[3], 30, positions[5]);
      marker.current.visible = true;
    }
  });
  // oxlint-enable react/immutability

  return (
    <>
      <line frustumCulled={false}>
        <primitive object={lineGeometry} attach="geometry" />
        <lineBasicMaterial color="#00e5ff" transparent opacity={0.9} />
      </line>
      <mesh ref={marker} visible={false}>
        <sphereGeometry args={[22, 12, 8]} />
        <meshBasicMaterial color="#ffdf4d" />
      </mesh>
    </>
  );
}

// Barco enemigo (HU49). Cuerpo cinemático de Rapier: nosotros lo movemos y las balas chocan con él.
// Docs: github.com/pmndrs/react-three-rapier, busca "kinematicPosition" y "setNextKinematicTranslation".
// Rumbo: 0 = norte (-Z), igual que el barco del jugador. Nombres en inglés: route (ruta), waypoint (punto de ruta),
// mode (modo: patrol = patrullar, approach = acercarse), cooldown (enfriamiento).
function EnemyShipBody({ debugRoute, health }) {
  const fireHits = useEnemyStore((state) => state.fireHits);
  const clock = useThree((state) => state.clock);
  const bodyRef = useRef();
  const swayRef = useRef();
  const modelTiltRef = useRef();
  const playerWasDefeated = useRef(false);
  const wave = useRef({ height: 0, slopeX: 0, slopeZ: 0 });
  const quaternion = useRef(new THREE.Quaternion());
  const euler = useRef(new THREE.Euler());
  const gunPlatform = useRef(new THREE.Object3D());
  const teleport = useRef({
    phase: "idle",
    elapsed: 0,
    startRadius: 0,
    startAngle: 0,
    startY: 0,
    ticket: null,
  });
  const contact = useRef({
    position: { x: 0, z: 0 },
    heading: 0,
    icon: "ship",
    color: ENEMY_SHIP.minimapColor,
    isEnemy: true,
  });

  const [start] = useState(() => {
    const player = worldState.shipPosition;
    const spawnPoint = useEnemyStore.getState().spawnCount === 0
      ? pickNearbyPoint(player.x, player.z)
      : pickRandomPoint(player.x, player.z, ENEMY_SHIP.respawnMinDistance);
    if (!spawnPoint) {
      throw new Error("No safe ocean position is available for the enemy ship.");
    }
    return spawnPoint;
  });
  const pose = useRef({ x: start.x, y: 0, z: start.z, yaw: 0 });
  const route = useRef({
    mode: "patrol",
    waypoint: null,
    detouring: false,
    cooldown: ENEMY_SHIP.approachCooldown / 2,
    retarget: 0,
    legsUntilVortex: VORTEX_VISIT_RANGE[0],
    vortexWaypoint: false,
    attackCooldown: 3,
  });

  // Aparece en el minimapa mientras exista, y se retira al hundirse.
  useEffect(() => {
    pose.current.yaw = Math.random() * Math.PI * 2;
    route.current.legsUntilVortex =
      VORTEX_VISIT_RANGE[0] +
      Math.floor(
        Math.random() * (VORTEX_VISIT_RANGE[1] - VORTEX_VISIT_RANGE[0] + 1),
      );
    const current = contact.current;
    worldState.contacts.push(current);
    return () => {
      const index = worldState.contacts.indexOf(current);
      if (index >= 0) worldState.contacts.splice(index, 1);
      if (teleport.current.ticket) {
        useEnemyStore
          .getState()
          .releaseVortexTransit(teleport.current.ticket.id);
      }
      if (teleport.current.phase === "suction") {
        worldState.vortexTimeScale = 1;
      }
      if (teleport.current.phase === "boost") {
        worldState.portalTimeScale = 1;
      }
    };
  }, []);

  useBeforePhysicsStep(() => {
    const body = bodyRef.current;
    if (!body || !body.isValid()) return;
    const dt = BULLET.physicsTimeStep;
    const elapsedTime = clock.elapsedTime;
    const p = pose.current;
    const r = route.current;
    const player = worldState.shipPosition;
    const toPlayer = Math.hypot(player.x - p.x, player.z - p.z);
    const travel = teleport.current;
    const playerDefeated = useShipDamageStore.getState().isSunk;
    if (playerDefeated && !playerWasDefeated.current) {
      playerWasDefeated.current = true;
      r.mode = "patrol";
      r.cooldown = ENEMY_SHIP.approachCooldown;
      r.retarget = 0;
      r.waypoint = pickWaypoint(p.x, p.z, false);
      r.detouring = false;
      r.vortexWaypoint = false;
      r.legsUntilVortex =
        VORTEX_VISIT_RANGE[0] +
        Math.floor(
          Math.random() *
            (VORTEX_VISIT_RANGE[1] - VORTEX_VISIT_RANGE[0] + 1),
        );
      r.attackCooldown = ENEMY_SHIP.attackCooldown;
    } else if (!playerDefeated) {
      playerWasDefeated.current = false;
    }

    if (travel.phase !== "idle") {
      travel.elapsed +=
        dt * (travel.phase === "suction" ? VORTEX_CONFIG.suctionTimeScale : 1);
      if (travel.phase === "suction") {
        const suction = getVortexSuctionPose(travel);
        p.x = suction.position.x;
        p.y = suction.position.y;
        p.z = suction.position.z;
        p.yaw = suction.yaw;
        if (modelTiltRef.current) {
          modelTiltRef.current.rotation.x = suction.bank;
          modelTiltRef.current.rotation.z = suction.pitch;
        }
        if (suction.progress === 1) {
          travel.phase = "hidden";
          travel.elapsed = 0;
          if (worldState.teleportPhase !== "suction") {
            worldState.vortexTimeScale = 1;
          }
        }
      } else if (travel.phase === "hidden") {
        const wait =
          VORTEX_CONFIG.fadeInDuration + VORTEX_CONFIG.blackHoldDuration;
        if (
          travel.elapsed >= wait &&
          useEnemyStore.getState().isVortexTransitFirst(travel.ticket)
        ) {
          const exit = getVortexExitPosition(travel.ticket.slot);
          p.x = exit.x;
          p.y = exit.y;
          p.z = exit.z;
          p.yaw = VORTEX_CONFIG.exitYaw;
          playAudioEffect("portalExit");
          travel.phase = "boost";
          travel.elapsed = 0;
          worldState.portalTimeScale = VORTEX_CONFIG.exitTimeScale;
          if (modelTiltRef.current) {
            modelTiltRef.current.rotation.x = 0;
            modelTiltRef.current.rotation.z = 0;
          }
        }
      } else if (travel.phase === "boost") {
        const progress = THREE.MathUtils.clamp(
          travel.elapsed / VORTEX_CONFIG.exitBoostDuration,
          0,
          1,
        );
        const distance =
          VORTEX_CONFIG.exitBoostSpeed * VORTEX_CONFIG.exitTimeScale * dt;
        p.x += -Math.sin(p.yaw) * distance;
        p.z += -Math.cos(p.yaw) * distance;
        if (progress === 1) {
          useEnemyStore
            .getState()
            .releaseVortexTransit(travel.ticket?.id);
          travel.phase = "idle";
          travel.elapsed = 0;
          travel.ticket = null;
          worldState.portalTimeScale = 1;
          r.waypoint = null;
          r.vortexWaypoint = false;
          r.legsUntilVortex =
            VORTEX_VISIT_RANGE[0] +
            Math.floor(
              Math.random() *
                (VORTEX_VISIT_RANGE[1] - VORTEX_VISIT_RANGE[0] + 1),
            );
        }
      }

      body.setNextKinematicTranslation({ x: p.x, y: p.y, z: p.z });
      quaternion.current.setFromEuler(euler.current.set(0, p.yaw, 0));
      body.setNextKinematicRotation(quaternion.current);
      enemyPose.x = p.x;
      enemyPose.y = p.y;
      enemyPose.z = p.z;
      enemyPose.yaw = p.yaw;
      enemyPose.speed = travel.phase === "idle" ? ENEMY_SHIP.speed : 0;
      enemyPose.teleportPhase =
        travel.phase === "suction" ? "suction" : travel.phase;
      contact.current.position.x = p.x;
      contact.current.position.z = p.z;
      contact.current.heading = p.yaw;
      if (swayRef.current) {
        swayRef.current.visible = travel.phase !== "hidden";
        swayRef.current.position.y =
          travel.phase === "idle"
            ? sampleWave(p.x, p.z, elapsedTime, wave.current).height
            : 0;
      }
      return;
    }

    r.cooldown -= dt;
    r.retarget -= dt;
    r.attackCooldown -= dt;

    if (
      r.mode === "patrol" &&
      !playerDefeated &&
      r.legsUntilVortex > 0 &&
      r.cooldown <= 0 &&
      toPlayer <= ENEMY_SHIP.approachMaxDistance
    ) {
      const target = pickWaypoint(p.x, p.z, true, player.x, player.z);
      if (target) {
        r.mode = "approach";
        r.waypoint = target;
        r.detouring = false;
        r.retarget = ENEMY_SHIP.approachRetarget;
      } else {
        r.cooldown = 10; // Camino bloqueado por una isla: reintenta más tarde
      }
    } else if (r.mode === "approach") {
      if (
        toPlayer <= ENEMY_SHIP.approachCloseRadius ||
        toPlayer > ENEMY_SHIP.approachMaxDistance * 1.3
      ) {
        r.mode = "patrol";
        r.cooldown = ENEMY_SHIP.approachCooldown;
        r.waypoint = null;
        r.detouring = false;
      } else if (r.retarget <= 0 && !r.detouring) {
        r.retarget = ENEMY_SHIP.approachRetarget;
        const target = pickWaypoint(p.x, p.z, true, player.x, player.z);
        if (target) {
          r.waypoint = target;
          r.detouring = false;
        }
        else {
          r.mode = "patrol";
          r.cooldown = ENEMY_SHIP.approachCooldown;
          r.waypoint = null;
          r.detouring = false;
        }
      }
    }

    if (
      !r.waypoint ||
      Math.hypot(r.waypoint.x - p.x, r.waypoint.z - p.z) <
        ENEMY_SHIP.arrivalRadius
    ) {
      r.detouring = false;
      if (r.waypoint && !r.vortexWaypoint) r.legsUntilVortex -= 1;
      if (r.legsUntilVortex <= 0) {
        const waypoint = pickWaypointToVortex(p.x, p.z);
        r.waypoint = waypoint;
        r.vortexWaypoint = Boolean(waypoint?.vortex);
      } else {
        r.waypoint = pickWaypoint(p.x, p.z, false);
        r.vortexWaypoint = false;
      }
    }

    if (!r.waypoint) {
      r.cooldown = Math.max(r.cooldown, 1);
      body.setNextKinematicTranslation({ x: p.x, y: 0, z: p.z });
      quaternion.current.setFromEuler(euler.current.set(0, p.yaw, 0));
      body.setNextKinematicRotation(quaternion.current);
      enemyPose.x = p.x;
      enemyPose.y = 0;
      enemyPose.z = p.z;
      enemyPose.yaw = p.yaw;
      enemyPose.speed = 0;
      contact.current.position.x = p.x;
      contact.current.position.z = p.z;
      contact.current.heading = p.yaw;
      return;
    }

    // Giro suave hacia el punto de ruta por el camino angular más corto.
    const desiredYaw = Math.atan2(-(r.waypoint.x - p.x), -(r.waypoint.z - p.z));
    const diff =
      THREE.MathUtils.euclideanModulo(
        desiredYaw - p.yaw + Math.PI,
        Math.PI * 2,
      ) - Math.PI;
    const maxTurn = ENEMY_SHIP.turnSpeed * dt;
    const nextYaw = p.yaw + THREE.MathUtils.clamp(diff, -maxTurn, maxTurn);
    const speed =
      ENEMY_SHIP.speed *
      (1 -
        ENEMY_SHIP.turnSlowdown * Math.min(Math.abs(diff) / (Math.PI / 2), 1));
    const nextX = p.x - Math.sin(nextYaw) * speed * dt;
    const nextZ = p.z - Math.cos(nextYaw) * speed * dt;
    if (
      isEnemyRouteSegmentFree(
        p.x,
        p.z,
        nextX,
        nextZ,
        r.vortexWaypoint,
      )
    ) {
      p.yaw = nextYaw;
      p.x = nextX;
      p.z = nextZ;
    } else {
      if (!r.detouring) {
        const detour = pickDetourWaypoint(
          p.x,
          p.z,
          r.waypoint.x,
          r.waypoint.z,
          r.vortexWaypoint,
        );
        if (detour) {
          r.waypoint = detour;
          r.detouring = true;
          r.vortexWaypoint = false;
        } else {
          r.mode = "patrol";
          r.waypoint = pickWaypoint(p.x, p.z, false);
          r.detouring = false;
          r.vortexWaypoint = false;
          r.cooldown = Math.max(r.cooldown, ENEMY_SHIP.approachCooldown);
        }
      }

      if (r.waypoint) {
        const detourYaw = Math.atan2(
          -(r.waypoint.x - p.x),
          -(r.waypoint.z - p.z),
        );
        const detourDiff = wrapAngle(detourYaw - p.yaw);
        p.yaw += THREE.MathUtils.clamp(detourDiff, -maxTurn, maxTurn);
      }
    }

    if (
      r.vortexWaypoint &&
      Math.hypot(
        p.x - VORTEX_CONFIG.entryXZ[0],
        p.z - VORTEX_CONFIG.entryXZ[1],
      ) <= VORTEX_CONFIG.triggerRadius
    ) {
      const dx = p.x - VORTEX_CONFIG.entryXZ[0];
      const dz = p.z - VORTEX_CONFIG.entryXZ[1];
      teleport.current = {
        phase: "suction",
        elapsed: 0,
        startRadius: Math.hypot(dx, dz),
        startAngle: Math.atan2(dz, dx),
        startY: p.y,
        ticket: useEnemyStore
          .getState()
          .enqueueVortexTransit("enemy"),
      };
      worldState.vortexTimeScale = VORTEX_CONFIG.suctionTimeScale;
      if (swayRef.current) {
        swayRef.current.rotation.x = 0;
        swayRef.current.rotation.z = 0;
      }
      if (modelTiltRef.current) {
        modelTiltRef.current.rotation.x = 0;
        modelTiltRef.current.rotation.z = 0;
      }
      r.waypoint = null;
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      return;
    }

    if (
      r.attackCooldown <= 0 &&
      !playerDefeated &&
      toPlayer <= ENEMY_SHIP.attackRange &&
      worldState.teleportPhase === "idle"
    ) {
      const initialElevation = getAimElevation(toPlayer);
      const flightTime = getFlightTime(
        BULLET.speed * Math.sin(initialElevation),
        BULLET.muzzleHeight +
          BULLET.spawnClearance * Math.sin(initialElevation),
      );
      const leadTime = Number.isFinite(flightTime) ? flightTime : 0;
      const targetX =
        player.x +
        Math.sin(worldState.shipHeading) * worldState.shipSpeed * leadTime;
      const targetZ =
        player.z -
        Math.cos(worldState.shipHeading) * worldState.shipSpeed * leadTime;
      const targetRange = Math.hypot(targetX - p.x, targetZ - p.z);
      const bearing = Math.atan2(-(targetX - p.x), -(targetZ - p.z));
      const relativeBearing = wrapAngle(bearing - p.yaw);
      const rightError = wrapAngle(relativeBearing + Math.PI / 2);
      const leftError = wrapAngle(relativeBearing - Math.PI / 2);
      const station =
        Math.abs(rightError) < Math.abs(leftError) ? "right" : "left";
      const yawOffset = station === "right" ? rightError : leftError;
      if (
        targetRange <= ENEMY_SHIP.attackRange &&
        Math.abs(yawOffset) <= ENEMY_SHIP.attackAimTolerance
      ) {
        gunPlatform.current.position.set(p.x, p.y, p.z);
        gunPlatform.current.quaternion.setFromEuler(
          euler.current.set(0, p.yaw, 0),
        );
        const elevation = getAimElevation(targetRange);
        const salvo = getSalvoShots(
          gunPlatform.current,
          station,
          elevation,
          THREE.MathUtils.clamp(
            station === "right" ? yawOffset : -yawOffset,
            -BULLET.aimYawLimit,
            BULLET.aimYawLimit,
          ),
        );
        const now = performance.now() / 1000;
        useBulletStore.getState().scheduleSalvo(
          salvo.map((shot, index) => ({
            ...shot,
            source: "enemy",
            targetLifeId: useShipDamageStore.getState().lifeId,
            fireAt: now + index * BULLET.salvoInterval,
            launchTime: elapsedTime + index * BULLET.salvoInterval,
          })),
        );
        r.attackCooldown = ENEMY_SHIP.attackCooldown;
      }
    }

    body.setNextKinematicTranslation({ x: p.x, y: 0, z: p.z });
    quaternion.current.setFromEuler(euler.current.set(0, p.yaw, 0));
    body.setNextKinematicRotation(quaternion.current);

    enemyPose.x = p.x;
    enemyPose.y = p.y;
    enemyPose.z = p.z;
    enemyPose.yaw = p.yaw;
    enemyPose.speed = ENEMY_SHIP.speed;
    enemyPose.teleportPhase = "idle";
    contact.current.position.x = p.x;
    contact.current.position.z = p.z;
    contact.current.heading = p.yaw;

    // Vaivén con el oleaje, igual que el barco del jugador (HU08).
    const sway = swayRef.current;
    if (sway) {
      const w = sampleWave(p.x, p.z, elapsedTime, wave.current);
      const forwardX = -Math.sin(p.yaw);
      const forwardZ = -Math.cos(p.yaw);
      const starboardX = Math.cos(p.yaw);
      const starboardZ = -Math.sin(p.yaw);
      sway.position.y = THREE.MathUtils.damp(
        sway.position.y,
        w.height * SHIP.swayHeave,
        7,
        dt,
      );
      sway.rotation.x = THREE.MathUtils.damp(
        sway.rotation.x,
        (w.slopeX * forwardX + w.slopeZ * forwardZ) * SHIP.swayPitch,
        4.5,
        dt,
      );
      sway.rotation.z = THREE.MathUtils.damp(
        sway.rotation.z,
        (w.slopeX * starboardX + w.slopeZ * starboardZ) * SHIP.swayRoll,
        4.5,
        dt,
      );
    }
  });

  return (
    <RigidBody
      ref={bodyRef}
      name="enemy-ship"
      type="kinematicPosition"
      position={[start.x, 0, start.z]}
      colliders={false}
    >
      {SHIP.colliders.map((c, index) => {
        const radius = Math.min((c.right - c.left) / 2, (c.top - c.bottom) / 2);
        const halfHeight = Math.max(0.1, (c.front - c.back) / 2 - radius);
        return (
          <CapsuleCollider
            key={`${c.label ?? index}`}
            args={[halfHeight, radius]}
            rotation={[Math.PI / 2, 0, 0]}
            position={[
              (c.left + c.right) / 2,
              (c.bottom + c.top) / 2,
              (c.back + c.front) / 2,
            ]}
          />
        );
      })}
      <group ref={swayRef}>
        <EnemyHull waterline={SHIP.waterline} tiltRef={modelTiltRef} />
        <group
          name="enemy-fire-anchor"
          rotation={[0, ENEMY_SHIP.modelYawOffset, 0]}
          position-y={-SHIP.waterline}
        >
          {fireHits.length > 0 && (
            <ShipFireEffect
              positions={fireHits}
              intensity={1 + (ENEMY_SHIP.maxHealth - health) / 50}
            />
          )}
        </group>
        <CombatHealthBar
          health={health}
          maxHealth={ENEMY_SHIP.maxHealth}
          color="#ff9877"
          label="Enemigo"
        />
      </group>
      {debugRoute && <EnemyRouteDebug pose={pose} route={route} />}
    </RigidBody>
  );
}

// Controlador: monta el barco vivo, los restos y programa la reaparición.
export default function EnemyShip({ debugRoute = false }) {
  const alive = useEnemyStore((state) => state.alive);
  const health = useEnemyStore((state) => state.health);
  const enemyId = useEnemyStore((state) => state.enemyId);
  const wrecks = useEnemyStore((state) => state.wrecks);

  useFrame(() => {
    const {
      alive: isAlive,
      respawnAt,
      respawnEnemy,
    } = useEnemyStore.getState();
    if (!isAlive && performance.now() / 1000 >= respawnAt) respawnEnemy();
  });

  return (
    <>
      {alive && (
        <EnemyShipBody
          key={enemyId}
          debugRoute={debugRoute}
          health={health}
        />
      )}
      {wrecks.map((wreck) => (
        <EnemyWreck key={wreck.id} wreck={wreck} />
      ))}
    </>
  );
}
