import { BULLET } from "@/config/bullets";
import { useBulletStore } from "@/store/useBulletStore";
import { useEnemyStore } from "@/store/useEnemyStore";
import { useShipDamageStore } from "@/store/useShipDamageStore";
import { playAudioEffect } from "@/utils/audio";
import { sampleWave } from "@/utils/waves";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BallCollider,
  RigidBody,
  useBeforePhysicsStep,
} from "@react-three/rapier";
import { useRef } from "react";
import * as THREE from "three";

// Motor de balas (HT06): cada bala es un cuerpo dinámico de Rapier que cae por gravedad y avisa cuando choca.
// Debe ir dentro de <Physics> (clase 07). HU13 llamará a fireBullet con getMuzzle; HU14 y HU15 leerán los impactos.
// Nombres en inglés: Bullet (bala), ImpactMarker (marcador de impacto), land (aterrizar/impactar), age (edad).
function Bullet({ bullet }) {
  const bodyRef = useRef();
  const age = useRef(0); // Segundos de vida acumulados
  const done = useRef(false); // Evita registrar dos veces el mismo impacto
  const collisionQueue = useRef([]);
  const pendingLanding = useRef(null);
  const pendingRemoval = useRef(false);
  const scene = useThree((state) => state.scene);
  const clock = useThree((state) => state.clock);
  const raycaster = useRef(new THREE.Raycaster());
  const rayOrigin = useRef(new THREE.Vector3());
  const rayDirection = useRef(new THREE.Vector3());
  const firePosition = useRef(new THREE.Vector3());
  const impactNormal = useRef(new THREE.Vector3());
  const normalMatrix = useRef(new THREE.Matrix3());
  const wave = useRef({ height: 0, slopeX: 0, slopeZ: 0 }); // Altura de la ola bajo la bala
  const previousWave = useRef({ height: 0, slopeX: 0, slopeZ: 0 });
  const previousPosition = useRef(null);

  // Registra el impacto y desactiva la bala antes del siguiente paso de física.
  const land = (kind, target, impactPosition, impactNormal) => {
    const body = bodyRef.current;
    if (!body || !body.isValid() || done.current) return false;
    const p = body.translation();
    body.setEnabled(false);
    done.current = true;
    const position = impactPosition ?? [p.x, p.y, p.z];
    if (kind !== "island") {
      if (kind === "sea") {
        playAudioEffect("splash");
        useBulletStore.getState().addSplash(position);
      }
      if (
        kind === "object" &&
        (target === "ship" || target === "enemy-ship") &&
        position[1] >
          BULLET.seaLevel +
            sampleWave(
              position[0],
              position[2],
              clock.elapsedTime,
              wave.current,
            ).height
      ) {
        useBulletStore.getState().addExplosion(position, 2);
      }
      useBulletStore.getState().addImpact({
        position,
        kind,
        target,
      });
    } else if (impactNormal) {
      useBulletStore.getState().addIslandImpact({
        position,
        normal: impactNormal,
        createdAt: clock.elapsedTime,
      });
    }
    useBulletStore.getState().removeBullet(bullet.id);
    return true;
  };

  const deactivate = () => {
    const body = bodyRef.current;
    if (!body || !body.isValid() || done.current) return false;
    body.setEnabled(false);
    done.current = true;
    useBulletStore.getState().removeBullet(bullet.id);
    return true;
  };

  useFrame((state, delta) => {
    const body = bodyRef.current;
    if (!body || !body.isValid() || done.current) return;
    if (pendingLanding.current || pendingRemoval.current) return;
    age.current += delta;
    const p = body.translation();
    // El océano no tiene collider; se detecta el cruce entre la superficie de dos frames.
    const surface =
      BULLET.seaLevel +
      sampleWave(p.x, p.z, state.clock.elapsedTime, wave.current).height;
    const previous = previousPosition.current;
    if (!previous) {
      previousPosition.current = {
        x: p.x,
        y: p.y,
        z: p.z,
        time: state.clock.elapsedTime,
      };
      if (p.y <= surface) {
        pendingLanding.current = {
          kind: "sea",
          target: "sea",
          position: [p.x, surface, p.z],
        };
      }
      return;
    }

    const previousSurface =
      BULLET.seaLevel +
      sampleWave(previous.x, previous.z, previous.time, previousWave.current)
        .height;
    const previousClearance = previous.y - previousSurface;
    const currentClearance = p.y - surface;
    if (currentClearance <= 0) {
      if (previousClearance > 0) {
        const fraction =
          previousClearance / (previousClearance - currentClearance);
        pendingLanding.current = {
          kind: "sea",
          target: "sea",
          position: [
            previous.x + (p.x - previous.x) * fraction,
            previousSurface + (surface - previousSurface) * fraction,
            previous.z + (p.z - previous.z) * fraction,
          ],
        };
      } else {
        pendingLanding.current = {
          kind: "sea",
          target: "sea",
          position: [p.x, surface, p.z],
        };
      }
      return;
    }
    if (age.current >= (bullet.ttl ?? BULLET.minimumLifetime)) {
      pendingRemoval.current = true;
      return;
    }

    previous.x = p.x;
    previous.y = p.y;
    previous.z = p.z;
    previous.time = state.clock.elapsedTime;
  });

  // Colisión con otro cuerpo: se ignoran el propio barco y otras balas; lo demás cuenta como impacto.
  const getFirePosition = (targetObject, anchorName) => {
    const body = bodyRef.current;
    const anchor = targetObject?.getObjectByName(anchorName);
    if (!body || !anchor) return null;
    const position = body.translation();
    firePosition.current.set(position.x, position.y, position.z);
    anchor.updateWorldMatrix(true, false);
    anchor.worldToLocal(firePosition.current);
    return firePosition.current.toArray();
  };

  const handleCollision = (name, targetObject) => {
    if (name === "bullet") return;
    if (name === "ship") {
      if (bullet.source !== "enemy" || done.current) return;
      const hitPosition = getFirePosition(targetObject, "ship-fire-anchor");
      if (!land("object", name)) return;
      useShipDamageStore
        .getState()
        .damageShip(12, bullet.targetLifeId, hitPosition);
      return;
    }
    if (name === "enemy-ship") {
      if (bullet.source === "enemy") return;
      if (done.current) return; // La bala ya registró su impacto
      const hitPosition = getFirePosition(targetObject, "enemy-fire-anchor");
      if (!land("object", name)) return;
      useEnemyStore.getState().damageEnemy(undefined, hitPosition);
      return;
    }
    if (name.startsWith("island-")) {
      const body = bodyRef.current;
      if (!body) return;
      const bulletPosition = body.translation();
      const velocity = body.linvel();
      const direction = rayDirection.current.set(
        velocity.x,
        velocity.y,
        velocity.z,
      );
      if (direction.lengthSq() < 1e-6) return;
      direction.normalize();

      const islandId = name.slice("island-".length);
      const model = scene.getObjectByName(`island-model-${islandId}`);
      if (!model) return;

      rayOrigin.current
        .set(bulletPosition.x, bulletPosition.y, bulletPosition.z)
        .addScaledVector(direction, -BULLET.radius * 2);
      raycaster.current.set(rayOrigin.current, direction);
      raycaster.current.far = 400;
      const surface = raycaster.current.intersectObject(model, true)[0];
      if (!surface?.face) return;

      normalMatrix.current.getNormalMatrix(surface.object.matrixWorld);
      impactNormal.current
        .copy(surface.face.normal)
        .applyMatrix3(normalMatrix.current)
        .normalize();
      if (impactNormal.current.dot(direction) > 0)
        impactNormal.current.negate();
      land(
        "island",
        name,
        surface.point.toArray(),
        impactNormal.current.toArray(),
      );
    } else if (name.startsWith("world-")) land("bounds", name);
    else land("object", name);
  };

  const handleCollisionEnter = ({ other }) => {
    const targetObject = other.rigidBodyObject;
    collisionQueue.current.push({
      name: targetObject?.name ?? "",
      targetObject,
    });
  };

  useBeforePhysicsStep(() => {
    if (done.current) return;

    const collisions = collisionQueue.current.splice(0);
    collisions.forEach(({ name, targetObject }) =>
      handleCollision(name, targetObject),
    );
    if (done.current) return;

    const landing = pendingLanding.current;
    if (landing) {
      pendingLanding.current = null;
      land(landing.kind, landing.target, landing.position);
      return;
    }

    if (pendingRemoval.current) {
      pendingRemoval.current = false;
      deactivate();
    }
  });

  // colliders={false} y BallCollider: una esfera exacta, sin colisionadores automáticos (clase 07).
  // linearVelocity y gravityScale también son de la clase 07. La clase advierte que un objeto muy veloz puede atravesar
  // una pared; con speed 300 y radio 3 no ocurre (comprobado hasta 450). Si subes BULLET.speed por encima de eso, agrega ccd.
  return (
    <RigidBody
      ref={bodyRef}
      name="bullet"
      position={bullet.position}
      linearVelocity={bullet.velocity}
      colliders={false}
      gravityScale={BULLET.gravityScale}
      canSleep={false}
      onCollisionEnter={handleCollisionEnter}
    >
      <BallCollider args={[BULLET.radius]} restitution={0} />
      <mesh castShadow>
        <sphereGeometry args={[BULLET.radius, 14, 14]} />
        <meshStandardMaterial
          color="#1c1c1f"
          metalness={0.8}
          roughness={0.35}
        />
      </mesh>
    </RigidBody>
  );
}

// X breve en la posición real de impacto, visible sobre el mar y los objetos.
function ImpactMarker({ impact }) {
  const age = useRef(0);
  const removed = useRef(false);
  const color = impact.kind === "sea" ? "#00e5ff" : "#ff4949";

  useFrame((_, delta) => {
    age.current += delta;
    if (age.current >= BULLET.impactMarkerDuration && !removed.current) {
      removed.current = true;
      useBulletStore.getState().removeImpact(impact.id);
    }
  });

  return (
    <group
      position={[
        impact.position[0],
        impact.position[1] + 0.6,
        impact.position[2],
      ]}
      rotation-x={-Math.PI / 2}
    >
      <mesh rotation-z={Math.PI / 4}>
        <boxGeometry args={[BULLET.impactMarkSize, 0.8, 0.8]} />
        <meshBasicMaterial color={color} depthWrite={false} />
      </mesh>
      <mesh rotation-z={-Math.PI / 4}>
        <boxGeometry args={[BULLET.impactMarkSize, 0.8, 0.8]} />
        <meshBasicMaterial color={color} depthWrite={false} />
      </mesh>
    </group>
  );
}

export default function Bullets() {
  const bullets = useBulletStore((s) => s.bullets);
  const impacts = useBulletStore((s) => s.impacts);
  const visibleImpacts = impacts.filter((impact) => impact.kind !== "island");

  return (
    <>
      {bullets.map((bullet) => (
        <Bullet key={bullet.id} bullet={bullet} />
      ))}
      {visibleImpacts.map((impact) => (
        <ImpactMarker key={impact.id} impact={impact} />
      ))}
    </>
  );
}
