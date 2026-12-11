import { BULLET } from "@/config/bullets";
import { IMPACTS } from "@/config/impacts";
import { getStormIntensityAt } from "@/utils/storm";
import { sampleWave } from "@/utils/waves";
import { worldState } from "@/utils/worldState";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const FLAME_LAYERS = [
  { color: "#ff3510", width: 23, height: 38, opacity: 0.62 },
  { color: "#ff8a10", width: 16, height: 31, opacity: 0.82 },
  { color: "#fff0a0", width: 8, height: 21, opacity: 0.9 },
];
const SMOKE_PUFF_COUNT = IMPACTS.smokePuffsPerImpact;

let flameTexture;
let smokeTexture;

function createFlameTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 96;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo crear la textura procedural del fuego.");

  context.beginPath();
  context.moveTo(32, 96);
  context.bezierCurveTo(13, 77, 12, 65, 20, 52);
  context.bezierCurveTo(5, 37, 25, 30, 25, 7);
  context.bezierCurveTo(43, 26, 34, 37, 51, 47);
  context.bezierCurveTo(59, 60, 53, 80, 32, 96);
  context.closePath();
  context.save();
  context.clip();

  const gradient = context.createLinearGradient(0, 4, 0, 96);
  gradient.addColorStop(0, "rgba(255,255,255,0.12)");
  gradient.addColorStop(0.35, "rgba(255,255,255,0.58)");
  gradient.addColorStop(0.72, "rgba(255,255,255,0.88)");
  gradient.addColorStop(1, "rgba(255,255,255,1)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 96);

  for (let index = 0; index < 140; index += 1) {
    const x = (index * 37) % 64;
    const y = (index * 53) % 96;
    const alpha = ((index * 17) % 13) / 100;
    context.fillStyle = `rgba(255,255,255,${alpha})`;
    context.fillRect(x, y, 1 + (index % 2), 2 + (index % 3));
  }
  context.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createSmokeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo crear la textura procedural del humo.");

  for (let index = 0; index < 9; index += 1) {
    const x = 25 + ((index * 47) % 80);
    const y = 24 + ((index * 67) % 80);
    const radius = 20 + ((index * 19) % 25);
    const gradient = context.createRadialGradient(x, y, 2, x, y, radius);
    gradient.addColorStop(0, "rgba(255,255,255,0.62)");
    gradient.addColorStop(0.55, "rgba(255,255,255,0.34)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  for (let index = 0; index < 420; index += 1) {
    const x = (index * 73) % 128;
    const y = (index * 41) % 128;
    const alpha = ((index * 29) % 9) / 100;
    context.fillStyle = `rgba(255,255,255,${alpha})`;
    context.fillRect(x, y, 1 + (index % 3), 1 + (index % 2));
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function getFlameTexture() {
  flameTexture ??= createFlameTexture();
  return flameTexture;
}

function getSmokeTexture() {
  smokeTexture ??= createSmokeTexture();
  return smokeTexture;
}

function ShipFireImpact({
  position,
  intensity = 1,
  duration = Infinity,
}) {
  const age = useRef(0);
  const extinguish = useRef(0);
  const smokeFadeStart = useRef(null);
  const flames = useRef([]);
  const smoke = useRef([]);
  const worldPosition = useRef(new THREE.Vector3());
  const worldScale = useRef(new THREE.Vector3());
  const wave = useRef({ height: 0, slopeX: 0, slopeZ: 0 });
  const flameMaterials = useMemo(
    () =>
      FLAME_LAYERS.map(
        (layer) =>
          new THREE.SpriteMaterial({
            map: getFlameTexture(),
            color: layer.color,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
          }),
      ),
    [],
  );
  const smokeMaterials = useMemo(
    () =>
      Array.from(
        { length: 1 },
        () =>
          new THREE.SpriteMaterial({
            map: getSmokeTexture(),
            color: "#454443",
            transparent: true,
            depthWrite: false,
            toneMapped: false,
          }),
      ),
    [],
  );

  useEffect(
    () => () => {
      flameMaterials.forEach((material) => material.dispose());
      smokeMaterials.forEach((material) => material.dispose());
    },
    [flameMaterials, smokeMaterials],
  );

  useFrame((state, delta) => {
    age.current += delta;
    const remaining = THREE.MathUtils.clamp(1 - age.current / duration, 0, 1);
    const [x, y, z] = position;

    const phase = age.current * 8;
    flames.current.forEach((sprite, layerIndex) => {
      if (!sprite) return;
      const layer = FLAME_LAYERS[layerIndex];
      const flicker = 0.86 + Math.sin(phase + layerIndex * 1.7) * 0.14;
      sprite.position.set(
        x + Math.sin(phase * 0.45 + layerIndex) * (1 + layerIndex),
        y + layer.height * 0.42 + Math.sin(phase + layerIndex) * 1.3,
        z + Math.cos(phase * 0.55 + layerIndex) * 1.2,
      );
      sprite.scale.set(layer.width * flicker, layer.height * flicker, 1);
      sprite.updateWorldMatrix(true, false);
    });

    const flameAnchor = flames.current[0];
    if (flameAnchor) {
      flameAnchor.getWorldPosition(worldPosition.current);
    } else {
      worldPosition.current.set(x, y, z);
    }
    const rainIntensity = getStormIntensityAt(
      worldState.cells,
      worldPosition.current.x,
      worldPosition.current.z,
    );
    extinguish.current = THREE.MathUtils.clamp(
      extinguish.current +
        (rainIntensity * delta) / IMPACTS.fireExtinguishDuration,
      0,
      1,
    );
    if (extinguish.current === 1 && smokeFadeStart.current === null) {
      smokeFadeStart.current = age.current;
    }

    const waterline =
      BULLET.seaLevel +
      sampleWave(
        worldPosition.current.x,
        worldPosition.current.z,
        state.clock.elapsedTime,
        wave.current,
      ).height;
    const flameRemaining = 1 - extinguish.current;
    const flameFlicker = 0.82 + Math.sin(age.current * 8) * 0.18;
    flameMaterials.forEach((material, layerIndex) => {
      material.opacity = THREE.MathUtils.clamp(
        intensity *
          remaining *
          flameRemaining *
          FLAME_LAYERS[layerIndex].opacity *
          flameFlicker,
        0,
        1,
      );
    });
    flames.current.forEach((sprite) => {
      if (!sprite) return;
      sprite.getWorldPosition(worldPosition.current);
      sprite.getWorldScale(worldScale.current);
      sprite.visible =
        worldPosition.current.y - worldScale.current.y * 0.45 > waterline;
    });

    const smokeFade =
      smokeFadeStart.current === null
        ? 1
        : THREE.MathUtils.clamp(
            1 -
              (age.current - smokeFadeStart.current) / IMPACTS.smokeDuration,
            0,
            1,
          );
    smokeMaterials.forEach((material) => {
      material.opacity =
        intensity * remaining * IMPACTS.smokeOpacity * smokeFade;
    });
    smoke.current.forEach((sprite, puffIndex) => {
      if (!sprite) return;

      const progress =
        (age.current * 0.34 + puffIndex / SMOKE_PUFF_COUNT) % 1;
      const drift = progress * progress * 12;
      const sway = Math.sin(phase * 0.18 + puffIndex * 1.7);
      const size = 8 + progress * 17;
      sprite.position.set(
        x + sway * (2 + progress * 4) + Math.cos(puffIndex * 1.9) * drift,
        y + 3 + progress * 48,
        z + Math.cos(phase * 0.16 + puffIndex) * (2 + progress * 4),
      );
      sprite.scale.set(size * (0.9 + (puffIndex % 3) * 0.08), size, 1);
      sprite.updateWorldMatrix(true, false);
      sprite.getWorldPosition(worldPosition.current);
      sprite.getWorldScale(worldScale.current);
      sprite.visible =
        smokeFade > 0 &&
        worldPosition.current.y - worldScale.current.y * 0.4 > waterline;
    });
  });

  return (
    <group>
      {FLAME_LAYERS.map((_, layerIndex) => (
        <sprite
          key={`flame-${layerIndex}`}
          ref={(sprite) => {
            flames.current[layerIndex] = sprite;
          }}
          material={flameMaterials[layerIndex]}
          frustumCulled={false}
          renderOrder={4}
        />
      ))}
      {Array.from({ length: SMOKE_PUFF_COUNT }, (_, puffIndex) => (
        <sprite
          key={`smoke-${puffIndex}`}
          ref={(sprite) => {
            smoke.current[puffIndex] = sprite;
          }}
          material={smokeMaterials[0]}
          frustumCulled={false}
          renderOrder={3}
        />
      ))}
    </group>
  );
}

export default function ShipFireEffect({
  positions = [],
  intensity = 1,
  duration = Infinity,
}) {
  return (
    <group>
      {positions.map((position, index) => (
        <ShipFireImpact
          key={`fire-impact-${index}`}
          position={position}
          intensity={intensity}
          duration={duration}
        />
      ))}
    </group>
  );
}
