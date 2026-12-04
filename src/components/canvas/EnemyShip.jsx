import { EnemyHull } from "@/components/canvas/models/BarcoEnemigo";
import EnemyWreck from "@/components/canvas/EnemyWreck";
import { ENEMY_SHIP } from "@/config/enemyShip";
import { SHIP } from "@/config/ship";
import { enemyPose, useEnemyStore } from "@/store/useEnemyStore";
import { pickNearbyPoint, pickRandomPoint, pickWaypoint } from "@/utils/enemyRoute";
import { sampleWave } from "@/utils/waves";
import { worldState } from "@/utils/worldState";
import { useFrame } from "@react-three/fiber";
import { CapsuleCollider, RigidBody } from "@react-three/rapier";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

// Barco enemigo (HU49). Cuerpo cinemático de Rapier: nosotros lo movemos y las balas chocan con él.
// Docs: github.com/pmndrs/react-three-rapier, busca "kinematicPosition" y "setNextKinematicTranslation".
// Rumbo: 0 = norte (-Z), igual que el barco del jugador. Nombres en inglés: route (ruta), waypoint (punto de ruta),
// mode (modo: patrol = patrullar, approach = acercarse), cooldown (enfriamiento).
function EnemyShipBody() {
  const bodyRef = useRef();
  const swayRef = useRef();
  const wave = useRef({ height: 0, slopeX: 0, slopeZ: 0 });
  const quaternion = useRef(new THREE.Quaternion());
  const euler = useRef(new THREE.Euler());
  const contact = useRef({
    position: { x: 0, z: 0 },
    heading: 0,
    icon: "ship",
    color: ENEMY_SHIP.minimapColor,
    isEnemy: true,
  });

  const [start] = useState(() => {
    const player = worldState.shipPosition;
    return useEnemyStore.getState().spawnCount === 0
      ? pickNearbyPoint(player.x, player.z)
      : pickRandomPoint(player.x, player.z, ENEMY_SHIP.respawnMinDistance);
  });
  const pose = useRef({ x: start.x, z: start.z, yaw: Math.random() * Math.PI * 2 });
  const route = useRef({
    mode: "patrol",
    waypoint: null,
    cooldown: ENEMY_SHIP.approachCooldown / 2,
    retarget: 0,
  });

  // Aparece en el minimapa mientras exista, y se retira al hundirse.
  useEffect(() => {
    const current = contact.current;
    worldState.contacts.push(current);
    return () => {
      const index = worldState.contacts.indexOf(current);
      if (index >= 0) worldState.contacts.splice(index, 1);
    };
  }, []);

  useFrame((state, delta) => {
    const body = bodyRef.current;
    if (!body || !Number.isFinite(delta)) return;
    const dt = Math.min(delta, 0.1);
    const p = pose.current;
    const r = route.current;
    const player = worldState.shipPosition;
    const toPlayer = Math.hypot(player.x - p.x, player.z - p.z);

    r.cooldown -= dt;
    r.retarget -= dt;

    if (r.mode === "patrol" && r.cooldown <= 0 && toPlayer <= ENEMY_SHIP.approachMaxDistance) {
      const target = pickWaypoint(p.x, p.z, true, player.x, player.z);
      if (target) {
        r.mode = "approach";
        r.waypoint = target;
        r.retarget = ENEMY_SHIP.approachRetarget;
      } else {
        r.cooldown = 10; // Camino bloqueado por una isla: reintenta más tarde
      }
    } else if (r.mode === "approach") {
      if (toPlayer <= ENEMY_SHIP.approachCloseRadius || toPlayer > ENEMY_SHIP.approachMaxDistance * 1.3) {
        r.mode = "patrol";
        r.cooldown = ENEMY_SHIP.approachCooldown;
        r.waypoint = null;
      } else if (r.retarget <= 0) {
        r.retarget = ENEMY_SHIP.approachRetarget;
        const target = pickWaypoint(p.x, p.z, true, player.x, player.z);
        if (target) r.waypoint = target;
        else {
          r.mode = "patrol";
          r.cooldown = ENEMY_SHIP.approachCooldown;
          r.waypoint = null;
        }
      }
    }

    if (!r.waypoint || Math.hypot(r.waypoint.x - p.x, r.waypoint.z - p.z) < ENEMY_SHIP.arrivalRadius) {
      r.waypoint = pickWaypoint(p.x, p.z, false);
    }

    // Giro suave hacia el punto de ruta por el camino angular más corto.
    const desiredYaw = Math.atan2(-(r.waypoint.x - p.x), -(r.waypoint.z - p.z));
    const diff = THREE.MathUtils.euclideanModulo(desiredYaw - p.yaw + Math.PI, Math.PI * 2) - Math.PI;
    const maxTurn = ENEMY_SHIP.turnSpeed * dt;
    p.yaw += THREE.MathUtils.clamp(diff, -maxTurn, maxTurn);
    const speed =
      ENEMY_SHIP.speed *
      (1 - ENEMY_SHIP.turnSlowdown * Math.min(Math.abs(diff) / (Math.PI / 2), 1));
    p.x += -Math.sin(p.yaw) * speed * dt;
    p.z += -Math.cos(p.yaw) * speed * dt;

    body.setNextKinematicTranslation({ x: p.x, y: 0, z: p.z });
    quaternion.current.setFromEuler(euler.current.set(0, p.yaw, 0));
    body.setNextKinematicRotation(quaternion.current);

    enemyPose.x = p.x;
    enemyPose.z = p.z;
    enemyPose.yaw = p.yaw;
    contact.current.position.x = p.x;
    contact.current.position.z = p.z;
    contact.current.heading = p.yaw;

    // Vaivén con el oleaje, igual que el barco del jugador (HU08).
    const sway = swayRef.current;
    if (sway) {
      const w = sampleWave(p.x, p.z, state.clock.elapsedTime, wave.current);
      const forwardX = -Math.sin(p.yaw);
      const forwardZ = -Math.cos(p.yaw);
      const starboardX = Math.cos(p.yaw);
      const starboardZ = -Math.sin(p.yaw);
      sway.position.y = THREE.MathUtils.damp(sway.position.y, w.height * SHIP.swayHeave, 7, dt);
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
            position={[(c.left + c.right) / 2, (c.bottom + c.top) / 2, (c.back + c.front) / 2]}
          />
        );
      })}
      <group ref={swayRef}>
        <EnemyHull waterline={SHIP.waterline} />
      </group>
    </RigidBody>
  );
}

// Controlador: monta el barco vivo, los restos y programa la reaparición.
export default function EnemyShip() {
  const alive = useEnemyStore((state) => state.alive);
  const enemyId = useEnemyStore((state) => state.enemyId);
  const wrecks = useEnemyStore((state) => state.wrecks);

  useFrame(() => {
    const { alive: isAlive, respawnAt, respawnEnemy } = useEnemyStore.getState();
    if (!isAlive && performance.now() / 1000 >= respawnAt) respawnEnemy();
  });

  return (
    <>
      {alive && <EnemyShipBody key={enemyId} />}
      {wrecks.map((wreck) => (
        <EnemyWreck key={wreck.id} wreck={wreck} />
      ))}
    </>
  );
}