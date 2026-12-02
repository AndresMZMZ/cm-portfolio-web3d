import { NIGHT_SKY } from "@/config/dayCycle";
import { worldState } from "@/utils/worldState";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

// Estrellas del cielo nocturno (HU20): puntos con shader propio que titilan suave y aparecen al oscurecer.
// Nombres en inglés: stars (estrellas), size (tamaño), phase (fase del titileo), twinkle (titileo), opacity (opacidad).
// Puedes renombrarlos a tu gusto.
// El docente usa Stars de drei, pero usamos un shader propio porque Stars no permite desvanecerlas al amanecer
// y hace titilar todas las estrellas a la vez.
const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uPixelRatio;
  attribute float aSize;
  attribute float aPhase;
  varying float vTwinkle;

  void main() {
    // Cada estrella titila con su propia fase: la luz oscila entre 30 % y 100 % de forma suave
    vTwinkle = 0.65 + 0.35 * sin(uTime * uSpeed + aPhase);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    // Se envían al fondo del cielo (como el Sky): islas y mar las tapan y no dependen de la distancia
    gl_Position.z = gl_Position.w * 0.9999;
    gl_PointSize = aSize * uPixelRatio;
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vTwinkle;

  void main() {
    // Punto redondo y suave: opaco en el centro y transparente en el borde
    float d = length(gl_PointCoord - 0.5);
    float a = (1.0 - smoothstep(0.0, 0.5, d)) * uOpacity * vTwinkle;
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`;

export default function NightStars() {
  const groupRef = useRef();
  const pixelRatio = useThree((state) => state.gl.getPixelRatio());

  // Posiciones en la mitad superior de una esfera. Semilla fija: el cielo es siempre el mismo.
  const geometry = useMemo(() => {
    const count = NIGHT_SKY.starCount;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    THREE.MathUtils.seededRandom(7); // Fija la semilla
    for (let i = 0; i < count; i++) {
      const y = 0.03 + (1 - 0.03) * THREE.MathUtils.seededRandom(); // Altura (0.03 evita estrellas pegadas al horizonte)
      const angle = THREE.MathUtils.seededRandom() * Math.PI * 2;
      const ring = Math.sqrt(1 - y * y);
      positions.set(
        [
          Math.cos(angle) * ring * NIGHT_SKY.starRadius,
          y * NIGHT_SKY.starRadius,
          Math.sin(angle) * ring * NIGHT_SKY.starRadius,
        ],
        i * 3,
      );
      sizes[i] = THREE.MathUtils.lerp(NIGHT_SKY.starMinSize, NIGHT_SKY.starMaxSize, THREE.MathUtils.seededRandom());
      phases[i] = THREE.MathUtils.seededRandom() * Math.PI * 2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    g.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    return g;
  }, []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: NIGHT_SKY.twinkleSpeed },
          uPixelRatio: { value: pixelRatio },
          uColor: { value: new THREE.Color(NIGHT_SKY.starColor) },
          uOpacity: { value: 0 },
        },
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [pixelRatio],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  // oxlint-disable react/immutability -- El shader y el grupo Three.js se actualizan imperativamente por frame.
  useFrame(({ camera, clock }) => {
    // La bóveda acompaña a la cámara: las estrellas no se acercan ni se alejan al navegar.
    groupRef.current?.position.copy(camera.position);
    const opacity = worldState.day.nightSky;
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uOpacity.value = opacity;
    material.visible = opacity > 0.001; // De día no se dibujan
  });
  // oxlint-enable react/immutability

  return (
    <group ref={groupRef}>
      <points geometry={geometry} material={material} frustumCulled={false} />
    </group>
  );
}