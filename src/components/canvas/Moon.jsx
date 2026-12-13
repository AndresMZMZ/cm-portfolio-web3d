import { NIGHT_SKY } from "@/config/dayCycle";
import { worldState } from "@/utils/worldState";
import { logDepthFragment, logDepthVertex } from "@/utils/logDepth";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

// Luna visible (HU20): disco con halo, siempre opuesta al sol. Es un plano que mira a la cámara (billboard).
// Nombres en inglés: Moon (luna), disc (disco), halo (halo), distance (distancia).
// Puedes renombrarlos a tu gusto.
const DISC_RATIO = 0.2; // El disco ocupa el 20 % del plano; el resto es el halo

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    float d = length(vUv - 0.5) * 2.0;              // 0 en el centro, 1 en el borde del plano
    float disc = 1.0 - smoothstep(${DISC_RATIO - 0.015}, ${DISC_RATIO}, d); // Disco con borde suave
    float halo = pow(1.0 - clamp(d, 0.0, 1.0), 3.0) * 0.45;                // Resplandor que se apaga hacia el borde
    float a = clamp(disc + halo, 0.0, 1.0) * uOpacity;
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`;

export default function Moon() {
  const meshRef = useRef();

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(NIGHT_SKY.moonDiscColor) },
          uOpacity: { value: 0 },
        },
        vertexShader: logDepthVertex(VERT),
        fragmentShader: logDepthFragment(FRAG),
        transparent: true,
        depthWrite: false, // El mar y las islas la tapan (depthTest), pero ella no tapa nada
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  // Tamaño del plano: el radio del disco es DISC_RATIO de la mitad del plano.
  const size = (NIGHT_SKY.moonRadius / DISC_RATIO) * 2;

  // oxlint-disable react/immutability -- El shader y el mesh Three.js se actualizan imperativamente por frame.
  useFrame(({ camera }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const opacity = worldState.day.nightSky;
    material.uniforms.uOpacity.value = opacity;
    mesh.visible = opacity > 0.001;
    if (!mesh.visible) return;
    const { sunDirection } = worldState;
    // Opuesta al sol, a NIGHT_SKY.moonDistance de la cámara
    mesh.position.set(
      camera.position.x - sunDirection.x * NIGHT_SKY.moonDistance,
      camera.position.y - sunDirection.y * NIGHT_SKY.moonDistance,
      camera.position.z - sunDirection.z * NIGHT_SKY.moonDistance,
    );
    mesh.quaternion.copy(camera.quaternion); // Billboard: siempre de frente a la cámara
  });
  // oxlint-enable react/immutability

  return (
    <mesh ref={meshRef} material={material} scale={[size, size, 1]} visible={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}