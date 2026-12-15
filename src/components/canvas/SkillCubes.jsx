import { BULLET } from "@/config/bullets";
import { ISLANDS } from "@/config/islands";
import { SKILL_CUBES } from "@/config/skillCubes";
import { useBulletStore } from "@/store/useBulletStore";
import { applyBoxUv } from "@/utils/boxUv";
import { createHouseSync } from "@/utils/houseSync";
import { RoundedBox, useGLTF, useTexture } from "@react-three/drei";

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
const easeIn = (t) => t * t;
const IN_TRANSIT = ["grow", "wait", "enter", "inside"]; // Fases en las que el cubo de este ciclo aún no está sobre la losa
const houseWorld = new THREE.Vector3();
const houseCenter = new THREE.Vector3();
const houseBox = new THREE.Box3();

export default function SkillCubes({ debug = false }) {
  const island = ISLANDS.find((i) => i.id === SKILL_CUBES.islandId);
  const textures = useTexture(ICON_URLS);
  const bodies = useRef([]); // RigidBody de cada cubo
  const groups = useRef([]); // Grupo visual (para escalar sin tocar el collider)
  const materials = useRef([]);
  const meshes = useRef([]); // Mallas RoundedBox de cada cubo (para corregir sus UV)
  const { scene } = useGLTF("/models/isla-habilidades.glb"); // Mismo objeto que dibuja IslaHabilidades (useGLTF lo guarda en caché)
  const houseSync = useMemo(() => createHouseSync(SKILL_CUBES.house), []);
  const houseNode = useRef(null); // Nodo home_02, la casa móvil
  const houseWarned = useRef(false);
  const houseMarker = useRef(null); // Esfera amarilla de ?debug
  const iconOrder = useRef({ queue: [] });
  const states = useMemo(
    () =>
      Array.from({ length: SKILL_CUBES.poolSize }, () => ({
        phase: "idle",
        time: 0,
        appear: 1,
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

    meshes.current.forEach((mesh) => mesh && applyBoxUv(mesh.geometry));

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

  const log = (message) => {
    if (debug) console.info("[SkillCubes]", message);
  };

  // Ciclo de cada cubo, dirigido por la posición real de la casa móvil (sin temporizadores):
  //   idle -> grow (nace y crece sobre la plataforma de las tuberías) -> wait (espera a la casa)
  //   -> enter (la casa llega: el cubo entra y desaparece) -> inside (oculto, viaja dentro de la casa)
  //   -> live (la casa llega al otro extremo: reaparece sobre la losa, se apila y cae al mar) -> shrink -> idle
  useFrame((frameState, rawDelta) => {
    if (!island || !toWorld) return;
    const delta = Math.min(rawDelta, 0.05);
    const { size, growTime, enterTime, appearTime, dropHeight } = SKILL_CUBES;
    const { maxOnPlatform, pushSpeed } = SKILL_CUBES;
    const now = frameState.clock.elapsedTime;
    const spawnPoint = toWorld(SKILL_CUBES.spawn);
    const slabTop = toWorld([
      0,
      SKILL_CUBES.slab.center[1] + SKILL_CUBES.slab.halfSize[1],
      0,
    ])[1];
    const slabCenter = toWorld(SKILL_CUBES.slab.center);
    const seaLevel = BULLET.seaLevel;

    // Posición real de la casa en este frame: la animación del .glb manda y los cubos la siguen
    if (!houseNode.current) {
      houseNode.current = scene.getObjectByName(SKILL_CUBES.house.nodeName);
      if (!houseNode.current) {
        if (!houseWarned.current) {
          console.warn(
            `SkillCubes: no se encontró el nodo "${SKILL_CUBES.house.nodeName}" en isla-habilidades.glb`,
          );
          houseWarned.current = true;
        }
        return;
      }
    }
    const houseObject = houseNode.current;
    houseObject.updateWorldMatrix(true, false);
    houseObject.getWorldPosition(houseWorld);
    if (houseMarker.current) houseMarker.current.position.copy(houseWorld);
    const { modelScale: scale, rotationY: rotation } = island;
    const offsetX = (houseWorld.x - island.position[0]) / scale;
    const offsetZ = (houseWorld.z - island.position[2]) / scale;
    const sync = houseSync(
      offsetX * Math.sin(rotation) + offsetZ * Math.cos(rotation),
    );
    // Z de la casa en unidades del modelo
    let spawnFree = !states.some((state) => IN_TRANSIT.includes(state.phase)); // Un solo cubo en tránsito por ciclo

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
        // Nace cuando la casa vuelve hacia el lado de las tuberías (sin temporizador de aparición)
        if (spawnFree && sync.canSpawn) {
          spawnFree = false;
          const material = materials.current[i];
          material.map = textures[nextIcon()];
          material.emissiveMap = material.map; // se ve también de noche, sin depender de la luz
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
          log(`cubo ${i} nace (t=${now.toFixed(2)} s, u=${sync.u.toFixed(3)})`);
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
        if (state.time >= growTime) {
          state.phase = "wait";
          state.time = 0;
        }
      } else if (state.phase === "wait") {
        // Espera quieto hasta que la casa llegue a su lado
        body.setTranslation(
          { x: spawnPoint[0], y: spawnPoint[1], z: spawnPoint[2] },
          true,
        );
        body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        if (sync.atSpawnSide) {
          state.phase = "enter";
          state.time = 0;
          log(
            `cubo ${i} entra a la casa (t=${now.toFixed(2)} s, u=${sync.u.toFixed(3)})`,
          );
        }
      } else if (state.phase === "enter") {
        // La casa llegó: el cubo se desliza hacia su centro mientras se encoge y desaparece
        const k = easeIn(Math.min(state.time / enterTime, 1));
        houseBox.setFromObject(houseObject).getCenter(houseCenter);
        body.setTranslation(
          {
            x: spawnPoint[0] + (houseCenter.x - spawnPoint[0]) * k,
            y: spawnPoint[1] + (houseCenter.y - spawnPoint[1]) * k,
            z: spawnPoint[2] + (houseCenter.z - spawnPoint[2]) * k,
          },
          true,
        );
        group.scale.setScalar(Math.max(0.001, 1 - k));
        if (state.time >= enterTime) {
          body.setEnabled(false);
          group.visible = false;
          state.phase = "inside";
          state.time = 0;
        }
      } else if (state.phase === "inside") {
        // Viaja oculto dentro de la casa; reaparece en cuanto ella llega al otro extremo
        if (sync.atLandingSide) {
          const spread = SKILL_CUBES.landingSpread;
          const target = toWorld([
            SKILL_CUBES.landing[0] + randomBetween(-spread[0], spread[0]),
            SKILL_CUBES.landing[1],
            SKILL_CUBES.landing[2] + randomBetween(-spread[1], spread[1]),
          ]);
          const yaw = Math.random() * Math.PI * 2;
          body.setEnabled(true);
          body.setTranslation(
            { x: target[0], y: slabTop + size / 2 + dropHeight, z: target[2] },
            true,
          );
          body.setRotation(
            { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) },
            true,
          );
          body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          body.setAngvel({ x: 0, y: 0, z: 0 }, true);
          body.setGravityScale(1, true); // Cae con física real sobre la losa
          body.collider(0).setCollisionGroups(0xffffffff);
          group.visible = true;
          group.scale.setScalar(0.001);
          state.phase = "live";
          state.time = 0;
          state.appear = 0;
          state.pushed = false;
          state.landedAt = performance.now();
          log(
            `cubo ${i} reaparece (t=${now.toFixed(2)} s, u=${sync.u.toFixed(3)})`,
          );
        }
      } else if (state.phase === "live") {
        if (state.appear < appearTime) {
          state.appear += delta;
          group.scale.setScalar(
            Math.max(0.001, easeOut(Math.min(state.appear / appearTime, 1))),
          );
        }
        const p = body.translation();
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
              ref={(mesh) => (meshes.current[i] = mesh)}
              args={[SKILL_CUBES.size, SKILL_CUBES.size, SKILL_CUBES.size]}
              radius={SKILL_CUBES.size * 0.1}
              smoothness={4}
            >
              <meshStandardMaterial
                ref={(material) => (materials.current[i] = material)}
                roughness={0.55}
                metalness={0.05}
                emissive="#ffffff"
                emissiveIntensity={0.55}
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
          {/* Amarillo = punto de la casa que sigue la sincronía (nodo home_02) */}
          <mesh ref={houseMarker}>
            <sphereGeometry args={[10, 12, 12]} />
            <meshBasicMaterial color="#facc15" />
          </mesh>
        </>
      )}
    </>
  );
}
