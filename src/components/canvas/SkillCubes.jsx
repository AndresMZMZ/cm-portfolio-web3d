import { BULLET } from "@/config/bullets";
import { ISLANDS } from "@/config/islands";
import { SKILL_CUBES } from "@/config/skillCubes";
import { useBulletStore } from "@/store/useBulletStore";
import { RoundedBox, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  CuboidCollider,
  RigidBody,
  interactionGroups,
} from "@react-three/rapier";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

// Cubos de habilidades con física (HU48). Usa un grupo fijo de cuerpos (object pool) para no montar ni desmontar
// cuerpos físicos. Documentación: @react-three/rapier, busca "RigidBody" y "interactionGroups".
// Nombres en inglés: pool (grupo reutilizable), phase (fase), spawn (aparición), grow (crecer), flight (vuelo),
// live (en la plataforma), shrink (encoger), slab (losa), idle (en espera). Puedes renombrarlos a tu gusto.
const ICON_URLS = SKILL_CUBES.icons.map((name) => `/skill-icons/${name}.svg`);
const NO_COLLISIONS = interactionGroups(2, []); // Sin colisiones: el cubo cae libre hasta el mar
const randomBetween = (min, max) => min + Math.random() * (max - min);
const easeOut = (t) => 1 - (1 - t) ** 3;

export default function SkillCubes({ debug = false }) {
  const island = ISLANDS.find((i) => i.id === SKILL_CUBES.islandId);
  const textures = useTexture(ICON_URLS);
  const bodies = useRef([]); // RigidBody de cada cubo
  const groups = useRef([]); // Grupo visual (para escalar sin tocar el collider)
  const materials = useRef([]);
  const spawnClock = useRef(SKILL_CUBES.spawnInterval * 0.5);
  const iconOrder = useRef({ queue: [] });
  const states = useMemo(
    () =>
      Array.from({ length: SKILL_CUBES.poolSize }, () => ({
        phase: "idle",
        time: 0,
        wait: Math.random() * 2,
        landedAt: 0,
      })),
    [],
  );

  // Del modelo al mundo: escala, rotación de la isla en Y y posición.
  const toWorld = useMemo(() => {
    if (!island) return null;
    const { modelScale: s, rotationY: r, modelY } = island;
    const cos = Math.cos(r);
    const sin = Math.sin(r);
    return ([x, y, z]) => [
      island.position[0] + (x * cos + z * sin) * s,
      modelY + y * s,
      island.position[2] + (-x * sin + z * cos) * s,
    ];
  }, [island]);

  useEffect(() => {
    textures.forEach((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
    });
    // Todos los cubos comienzan desactivados y ocultos
    bodies.current.forEach((body, i) => {
      body?.setEnabled(false);
      if (groups.current[i]) groups.current[i].visible = false;
    });
  }, [textures]);

  // Ícono siguiente: recorre todos los íconos barajados antes de repetir, así aparece cada habilidad.
  const nextIcon = () => {
    const order = iconOrder.current;
    if (order.queue.length === 0) {
      order.queue = textures.map((_, i) => i).sort(() => Math.random() - 0.5);
    }
    return order.queue.pop();
  };

  useFrame((_, rawDelta) => {
    if (!island || !toWorld) return;
    const delta = Math.min(rawDelta, 0.05);
    const { size, growTime, flightTime, maxOnPlatform, pushSpeed } =
      SKILL_CUBES;
    const spawnPoint = toWorld(SKILL_CUBES.spawn);
    const slabTop = toWorld([
      0,
      SKILL_CUBES.slab.center[1] + SKILL_CUBES.slab.halfSize[1],
      0,
    ])[1];
    const slabCenter = toWorld(SKILL_CUBES.slab.center);
    const seaLevel = BULLET.seaLevel;
    spawnClock.current -= delta;

    // Cubos que están sobre la plataforma, del más antiguo al más nuevo
    const live = states
      .map((state, i) => ({ state, i }))
      .filter(({ state }) => state.phase === "live" && !state.pushed)
      .sort((a, b) => a.state.landedAt - b.state.landedAt);
    if (live.length > maxOnPlatform) {
      // El más antiguo es empujado hacia el borde más cercano de la losa
      const { state, i } = live[0];
      const body = bodies.current[i];
      const p = body.translation();
      let dx = p.x - slabCenter[0];
      let dz = p.z - slabCenter[2];
      const length = Math.hypot(dx, dz) || 1;
      dx /= length;
      dz /= length;
      const mass = body.mass();
      body.applyImpulse(
        {
          x: dx * pushSpeed * mass,
          y: pushSpeed * 0.25 * mass,
          z: dz * pushSpeed * mass,
        },
        true,
      );
      state.pushed = true;
    }

    states.forEach((state, i) => {
      const body = bodies.current[i];
      const group = groups.current[i];
      if (!body || !group) return;
      state.time += delta;

      if (state.phase === "idle") {
        state.wait -= delta;
        if (state.wait <= 0 && spawnClock.current <= 0) {
          spawnClock.current = SKILL_CUBES.spawnInterval;
          const material = materials.current[i];
          material.map = textures[nextIcon()];
          material.needsUpdate = true;
          body.setEnabled(true);
          body.setGravityScale(0, true);
          body.setTranslation(
            { x: spawnPoint[0], y: spawnPoint[1], z: spawnPoint[2] },
            true,
          );
          body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
          body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          body.setAngvel({ x: 0, y: 0, z: 0 }, true);
          body.collider(0).setCollisionGroups(0xffffffff); // Colisiones normales
          group.visible = true;
          group.scale.setScalar(0.001);
          state.phase = "grow";
          state.time = 0;
          state.pushed = false;
        }
      } else if (state.phase === "grow") {
        // Crece en el punto de aparición, quieto y sin gravedad
        group.scale.setScalar(
          Math.max(0.001, easeOut(Math.min(state.time / growTime, 1))),
        );
        body.setTranslation(
          { x: spawnPoint[0], y: spawnPoint[1], z: spawnPoint[2] },
          true,
        );
        body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        // inicio cambio, LINEAS NUEVAS
        if (state.time >= growTime) {
          // Transporte recto dentro de la casa móvil (sin parábola por el aire)
          const spread = SKILL_CUBES.landingSpread;
          const target = toWorld([
            SKILL_CUBES.landing[0] + randomBetween(-spread[0], spread[0]),
            SKILL_CUBES.landing[1],
            SKILL_CUBES.landing[2] + randomBetween(-spread[1], spread[1]),
          ]);
          const targetY = slabTop + size / 2;
          const vx = (target[0] - spawnPoint[0]) / flightTime;
          const vz = (target[2] - spawnPoint[2]) / flightTime;
          const vy = (targetY - spawnPoint[1]) / flightTime;
          body.setGravityScale(0, true); // Sin gravedad mientras viaja dentro de la casa
          body.setLinvel({ x: vx, y: vy, z: vz }, true);
          body.setAngvel({ x: 0, y: 0, z: 0 }, true); // Quieto dentro de la cabina
          state.phase = "flight";
          state.time = 0;
        }
      } else if (state.phase === "flight" || state.phase === "live") {
        const p = body.translation();
        if (state.phase === "flight" && state.time > flightTime) {
          body.setGravityScale(1, true); // Reactiva la gravedad al llegar a la plataforma derecha
          state.phase = "live";
          state.landedAt = performance.now();
        }
        // Cayó del borde: ya no choca con nada (ni con el collider del barco) y cae hasta el mar
        if (p.y < slabTop - size * 0.6)
          body.collider(0).setCollisionGroups(NO_COLLISIONS);
        if (p.y <= seaLevel + size * 0.3) {
          useBulletStore.getState().addSplash([p.x, seaLevel, p.z]);
          state.phase = "shrink";
          state.time = 0;
          body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        }
        // Seguro: si un cubo queda atascado mucho tiempo, se recicla
        if (state.phase === "live" && state.time > 60) {
          state.phase = "shrink";
          state.time = 0;
        }
      } else if (state.phase === "shrink") {
        group.scale.setScalar(
          Math.max(0.001, 1 - Math.min(state.time / 0.4, 1)),
        );
        if (state.time >= 0.4) {
          body.setEnabled(false);
          group.visible = false;
          state.phase = "idle";
          state.time = 0;
          state.wait = randomBetween(...SKILL_CUBES.respawnDelay);
        }
      }
    });
  });

  if (!island || !toWorld) return null;
  const slabWorld = toWorld(SKILL_CUBES.slab.center);
  const slabHalf = SKILL_CUBES.slab.halfSize.map((v) => v * island.modelScale);
  const spawnWorld = toWorld(SKILL_CUBES.spawn);
  const half = SKILL_CUBES.size / 2;

  return (
    <>
      {/* Losa fija sobre el peñasco derecho: es donde aterrizan y se apilan los cubos */}
      <RigidBody
        type="fixed"
        colliders={false}
        position={slabWorld}
        rotation={[0, island.rotationY, 0]}
      >
        <CuboidCollider args={slabHalf} friction={0.8} restitution={0.15} />
      </RigidBody>

      {Array.from({ length: SKILL_CUBES.poolSize }, (_, i) => (
        <RigidBody
          key={i}
          ref={(body) => (bodies.current[i] = body)}
          colliders={false}
          position={spawnWorld}
          ccd
          linearDamping={0.05}
          angularDamping={0.3}
        >
          <CuboidCollider
            args={[half, half, half]}
            friction={0.8}
            restitution={0.2}
          />
          <group ref={(group) => (groups.current[i] = group)}>
            <RoundedBox
              args={[SKILL_CUBES.size, SKILL_CUBES.size, SKILL_CUBES.size]}
              radius={SKILL_CUBES.size * 0.1}
              smoothness={4}
            >
              <meshStandardMaterial
                ref={(material) => (materials.current[i] = material)}
                roughness={0.55}
                metalness={0.05}
              />
            </RoundedBox>
          </group>
        </RigidBody>
      ))}

      {debug && (
        <>
          {/* Marcadores de depuración (quítalos al terminar): rojo = aparición, verde = centro de aterrizaje */}
          <mesh position={spawnWorld}>
            <sphereGeometry args={[8, 12, 12]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
          <mesh position={toWorld(SKILL_CUBES.landing)}>
            <sphereGeometry args={[8, 12, 12]} />
            <meshBasicMaterial color="#22c55e" />
          </mesh>
        </>
      )}
    </>
  );
}
