import { WEATHER } from "@/config/weather";
import { useWorldStore } from "@/store/useWorldStore";
import { logDepthFragment, logDepthVertex } from "@/utils/logDepth";
import { playAudioEffect } from "@/utils/audio";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

// Corrientes de viento (HU20): líneas finas y onduladas que cruzan la escena de forma esporádica.
// Cada ráfaga es un grupo de líneas con la forma ya calculada; un shader hace avanzar una "ventana" visible a lo largo de cada línea.
// Nombres en inglés: gust (ráfaga), streak (línea de viento), progress (avance de la ráfaga), wobble (ondulación).
const POINTS = 28; // Puntos por línea
const windDirection = new THREE.Vector2(...WEATHER.wind.direction).normalize();
const WIND_ANGLE = Math.atan2(-windDirection.y, windDirection.x); // Giro sobre Y para que +X local apunte hacia donde sopla

const VERT = /* glsl */ `
  attribute float aU;   // 0 al inicio de la línea, 1 al final
  varying float vU;
  void main() {
    vU = aU;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uProgress;  // 0 a 1: avance de la ráfaga
  uniform float uOpacity;
  varying float vU;

  void main() {
    // Ventana visible que recorre la línea: se ve solo el tramo cercano a la "cabeza" y se desvanece en ambos extremos
    float width = 0.4;
    float head = uProgress * (1.0 + width);
    float t = clamp((vU - (head - width)) / width, 0.0, 1.0);
    float a = sin(t * 3.14159265) * uOpacity;
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`;

export default function WindStreaks() {
  const { streakCount, duration, firstDelay, minInterval, maxInterval, opacity, color } = WEATHER.wind;
  const groupRef = useRef();
  const gust = useRef({ active: false, start: 0, next: firstDelay }); // next: instante de la próxima ráfaga
  const forward = useMemo(() => new THREE.Vector3(), []);

  // Las líneas se crean una vez con su ondulación incluida (posiciones fijas respecto a la ráfaga).
  const { lines, geometries, material } = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uProgress: { value: 0 },
        uOpacity: { value: 0 },
      },
      vertexShader: logDepthVertex(VERT),
      fragmentShader: logDepthFragment(FRAG),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    THREE.MathUtils.seededRandom(23);
    const rand = (min, max) => THREE.MathUtils.lerp(min, max, THREE.MathUtils.seededRandom());
    const geoms = [];
    const lineObjects = [];
    for (let s = 0; s < streakCount; s++) {
      // Eje X: dirección del viento; Y: altura; Z: lado
      const streakLength = rand(90, 160);
      const startX = -streakLength / 2 + rand(-10, 10);
      const startY = rand(0, 28);
      const startZ = rand(-70, 70);
      const wobbleY = rand(2, 5); // Ondulación vertical
      const wobbleZ = rand(2, 5); // Ondulación lateral
      const frequency = rand(1.5, 3);
      const phase = rand(0, Math.PI * 2);
      const positions = new Float32Array(POINTS * 3);
      const us = new Float32Array(POINTS);
      for (let j = 0; j < POINTS; j++) {
        const u = j / (POINTS - 1);
        positions.set(
          [
            startX + u * streakLength,
            startY + wobbleY * Math.sin(u * Math.PI * 2 * frequency + phase),
            startZ + wobbleZ * Math.sin(u * Math.PI * 2 * frequency * 0.7 + phase * 1.3),
          ],
          j * 3,
        );
        us[j] = u;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      g.setAttribute("aU", new THREE.BufferAttribute(us, 1));
      geoms.push(g);
      lineObjects.push(new THREE.Line(g, m));
    }
    return { lines: lineObjects, geometries: geoms, material: m };
  }, [streakCount, color]);

  useEffect(
    () => () => {
      geometries.forEach((g) => g.dispose());
      material.dispose();
    },
    [geometries, material],
  );

  // oxlint-disable react/immutability -- Los vectores y recursos Three.js se reutilizan y mutan por frame.
  useFrame(({ camera, clock }) => {
    const group = groupRef.current;
    if (!group) return;
    const state = gust.current;
    const now = clock.elapsedTime;
    const enabled = useWorldStore.getState().weatherEnabled;

    if (!state.active) {
      group.visible = false;
      if (enabled && now >= state.next) {
        // Nace una ráfaga delante de la cámara, a una distancia y altura al azar
        camera.getWorldDirection(forward);
        if (forward.lengthSq() < 1e-6) forward.set(0, 0, -1);
        forward.normalize();
        const distance = 240 + Math.random() * 60;
        const side = (Math.random() - 0.5) * 24; // Variación lateral pequeña para mantener la ráfaga en el encuadre
        group.position.set(
          camera.position.x + forward.x * distance + -forward.z * side,
          camera.position.y + forward.y * distance - 14 + Math.random() * 28,
          camera.position.z + forward.z * distance + forward.x * side,
        );
        group.rotation.y = WIND_ANGLE + (Math.random() - 0.5) * 0.5; // Pequeña variación en cada ráfaga
        state.active = true;
        state.start = now;
        playAudioEffect("windGust");
      }
      return;
    }

    const progress = (now - state.start) / duration;
    if (progress >= 1 || !enabled) {
      state.active = false;
      state.next = now + minInterval + Math.random() * (maxInterval - minInterval);
      group.visible = false;
      return;
    }
    group.visible = true;
    material.uniforms.uProgress.value = progress;
    material.uniforms.uOpacity.value = Math.sin(progress * Math.PI) * opacity; // Entra y sale con suavidad
  });
  // oxlint-enable react/immutability

  return (
    <group ref={groupRef} visible={false} renderOrder={2}>
      {lines.map((line, i) => (
        <primitive key={i} object={line} />
      ))}
    </group>
  );
}