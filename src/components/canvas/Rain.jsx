import { WEATHER } from "@/config/weather";
import { VORTEX_CONFIG } from "@/config/vortex";
import { worldState } from "@/utils/worldState";
import { logDepthFragment, logDepthVertex } from "@/utils/logDepth";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";

// Lluvia (HU20): gotas como segmentos de línea que caen en un volumen alrededor del barco.
// La posición de cada gota se calcula en el shader a partir del tiempo; la lluvia se repite en el mundo (no se mueve con el barco).
// Nombres en inglés: Rain (lluvia), drop (gota), fall (caída), density (densidad).
const VERT = /* glsl */ `
  #define CELL_COUNT ${WEATHER.storms.length}
  #define PROFILE_COUNT ${VORTEX_CONFIG.vortexWallProfile.length}
  uniform float uTime;
  uniform vec3 uCenter;      // Posición del barco
  uniform vec2 uSize;        // Ancho (x) y alto (y) del volumen de lluvia
  uniform float uSeaY;       // Altura del mar
  uniform float uSpeed;      // Rapidez de caída
  uniform float uLength;     // Largo de cada gota
  uniform vec2 uSlant;       // Inclinación por el viento
  uniform vec2 uVortexXZ;    // Centro del vórtice
  uniform float uVortexMouthRadius;
  uniform float uVortexScale;
  uniform float uOceanFloorY;
  uniform vec2 uWallProfile[PROFILE_COUNT]; // profundidad normalizada, radio local
  uniform vec4 uCells[CELL_COUNT]; // Zonas de tormenta: x, z, radio y actividad (0 a 1)
  uniform float uEdge;       // Fracción del radio donde empieza el borde suave de la zona
  attribute float aEnd;      // 0 = extremo de arriba, 1 = extremo de abajo
  attribute vec2 aVar;       // x: variación de rapidez y brillo, y: umbral de densidad
  varying float vAlpha;

  // Intensidad de lluvia (0 a 1) en el punto p del mundo: la mayor de todas las zonas
  float zoneIntensity(vec2 p) {
    float best = 0.0;
    for (int i = 0; i < CELL_COUNT; i++) {
      vec4 cell = uCells[i];
      float d = distance(p, cell.xy);
      float inside = 1.0 - smoothstep(cell.z * (1.0 - uEdge), cell.z, d);
      best = max(best, inside * cell.w);
    }
    return best;
  }

  float vortexDepthAtRadius(float radius) {
    float localRadius = radius / uVortexScale;
    if (localRadius >= uWallProfile[0].y) return 0.0;

    float depth = 1.0;
    for (int i = 1; i < PROFILE_COUNT; i++) {
      vec2 shallowPoint = uWallProfile[i - 1];
      vec2 deepPoint = uWallProfile[i];
      if (localRadius >= deepPoint.y) {
        float wallProgress = clamp(
          (shallowPoint.y - localRadius) / (shallowPoint.y - deepPoint.y),
          0.0,
          1.0
        );
        depth = mix(shallowPoint.x, deepPoint.x, wallProgress);
        break;
      }
    }
    return depth;
  }

  float rainFloorY(vec2 xz) {
    float radius = distance(xz, uVortexXZ);
    if (radius > uVortexMouthRadius) return uSeaY;
    return mix(uSeaY, uOceanFloorY, vortexDepthAtRadius(radius));
  }

  void main() {
    // El volumen se repite en el mundo alrededor del barco: las gotas quedan fijas mientras navegas
    vec2 rel = mod(position.xz * uSize.x - uCenter.xz + 0.5 * uSize.x, uSize.x) - 0.5 * uSize.x;
    // Esta gota solo se dibuja si el punto donde cae está dentro de una zona: la lluvia termina en el borde de la zona, no en el barco
    float zone = zoneIntensity(uCenter.xz + rel);
    if (aVar.y > zone) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vAlpha = 0.0;
      return;
    }
    float speed = uSpeed * (0.8 + 0.4 * aVar.x);
    vec2 rainXZ = uCenter.xz + rel;
    float minY = rainFloorY(rainXZ);
    float fallHeight = uSize.y + (uSeaY - minY);
    float fall = fract(position.y - uTime * speed / fallHeight);
    float h = max(fall * fallHeight - aEnd * uLength, 0.0);
    vec2 xz = rainXZ - uSlant * h;

    // Recalcula con el desplazamiento del viento para respetar el cono en la posición visible.
    for (int iteration = 0; iteration < 2; iteration++) {
      minY = rainFloorY(xz);
      fallHeight = uSize.y + (uSeaY - minY);
      fall = fract(position.y - uTime * speed / fallHeight);
      h = max(fall * fallHeight - aEnd * uLength, 0.0);
      xz = rainXZ - uSlant * h;
    }
    minY = rainFloorY(xz);
    gl_Position = projectionMatrix * viewMatrix * vec4(xz.x, minY + h, xz.y, 1.0);
    // Los bordes del volumen se desvanecen y cada gota tiene su propio brillo (no uniforme)
    float r = length(rel) / (0.5 * uSize.x);
    vAlpha = (1.0 - smoothstep(0.6, 1.0, r)) * (0.4 + 0.6 * aVar.x);
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;

  void main() {
    gl_FragColor = vec4(uColor, vAlpha * uOpacity);
    #include <colorspace_fragment>
  }
`;

// layer (capa): una de WEATHER.rain.layers; App monta una Rain por capa.
export default function Rain({ layer }) {
  const { color, slant } = WEATHER.rain;
  const { width, height, count, speed, length, opacity, seed } = layer;

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 2 * 3);
    const ends = new Float32Array(count * 2);
    const variation = new Float32Array(count * 2 * 2);
    THREE.MathUtils.seededRandom(seed); // Semilla de la capa: cada capa tiene su propia distribución
    for (let i = 0; i < count; i++) {
      const x = THREE.MathUtils.seededRandom();
      const y = THREE.MathUtils.seededRandom();
      const z = THREE.MathUtils.seededRandom();
      const vary = THREE.MathUtils.seededRandom();
      const threshold = THREE.MathUtils.seededRandom();
      for (let end = 0; end < 2; end++) {
        const vertex = i * 2 + end; // Cada gota tiene dos vértices con los mismos datos
        positions.set([x, y, z], vertex * 3);
        ends[vertex] = end;
        variation.set([vary, threshold], vertex * 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("aEnd", new THREE.BufferAttribute(ends, 1));
    g.setAttribute("aVar", new THREE.BufferAttribute(variation, 2));
    return g;
  }, [count, seed]);

  const material = useMemo(() => {
    const windSlant = new THREE.Vector2(...WEATHER.wind.direction).normalize().multiplyScalar(slant);
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uCenter: { value: new THREE.Vector3() },
        uSize: { value: new THREE.Vector2(width, height) },
        uSeaY: { value: VORTEX_CONFIG.seaLevel },
        uSpeed: { value: speed },
        uLength: { value: length },
        uSlant: { value: windSlant },
        uVortexXZ: { value: new THREE.Vector2(...VORTEX_CONFIG.entryXZ) },
        uVortexMouthRadius: {
          value:
            VORTEX_CONFIG.vortexMouthLocalRadius *
            VORTEX_CONFIG.vortexScale,
        },
        uVortexScale: { value: VORTEX_CONFIG.vortexScale },
        uOceanFloorY: { value: VORTEX_CONFIG.oceanFloorY },
        uWallProfile: {
          value: VORTEX_CONFIG.vortexWallProfile.map(
            ([depth, radius]) => new THREE.Vector2(depth, radius),
          ),
        },
        uCells: {
          value: Array.from(
            { length: WEATHER.storms.length },
            () => new THREE.Vector4(),
          ),
        },
        uEdge: { value: WEATHER.edgeSoftness },
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity },
      },
      vertexShader: logDepthVertex(VERT),
      fragmentShader: logDepthFragment(FRAG),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
  }, [
    width,
    height,
    speed,
    length,
    slant,
    color,
    opacity,
  ]);

  const rain = useMemo(() => {
    const lines = new THREE.LineSegments(geometry, material);
    lines.frustumCulled = false; // Sus posiciones se calculan en el shader
    lines.renderOrder = 2; // Se dibuja después del mar (que es transparente)
    lines.visible = false;
    return lines;
  }, [geometry, material]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  // oxlint-disable react/immutability -- La lluvia usa un objeto y uniforms Three.js mutables por frame.
  useFrame(({ clock }) => {
    // El shader recibe las zonas de este frame y solo se dibuja si alguna está activa
    const { cells } = worldState;
    const uniforms = material.uniforms;
    let anyActive = false;
    for (let i = 0; i < cells.length; i++) {
      uniforms.uCells.value[i].set(cells[i].x, cells[i].z, cells[i].radius, cells[i].active);
      if (cells[i].active > 0.01) anyActive = true;
    }
    rain.visible = anyActive; // Sin ninguna zona activa no se dibuja nada
    if (!anyActive) return;
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uCenter.value.copy(worldState.shipPosition);
  });
  // oxlint-enable react/immutability

  return <primitive object={rain} />;
}