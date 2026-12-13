import { createOceanDiscGeometry } from "@/utils/oceanGeometry";
import { wavesToGlsl } from "@/utils/waves";
import { VORTEX_CONFIG } from "@/config/vortex";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useEffect } from "react";
import { worldState } from "@/utils/worldState";
import * as THREE from "three";

//  CONFIGURACIÓN DEL ENTORNO DEL OCÉANO:
const OCEAN_RADIUS = 11500; // Deja 500 unidades de agua después del límite navegable.
const OCEAN_RINGS = 360;    // Anillos concéntricos; más anillos, más detalle y más peso para la GPU.
const OCEAN_SEGMENTS = 360; // Vértices por anillo.

// PARÁMETROS DEL MAR (Variables de control estético y visual):
const SEA = {
  deep: "#0d6ea8",      // Color del (valle) de la ola punto mas bajo.
  shallow: "#3fc1e6",   // Color brillante en el punto más alto (cresta) de la ola.
  sky: "#bfe0ff",       // Color simulado del cielo
  glow: 0.3,            // Luminiscencia propia; evita que el agua luzca completamente negra en zonas oscuras.
  fresnel: 0.9,         // Intensidad del reflejo al mirar el agua
  ripple: 0.35,         // Multiplicador de fuerza para las micro-ondas/ondas pequeñas que brillan con el sol.
  foamFrom: 0.5,        // Altura normalizada (Z local) donde la espuma empieza a generarse.
  foamTo: 0.85,         // Altura máxima donde la espuma blanca
};

/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║ VERTEX DECLARATIONS (GLSL)                                               ║
 * ║ Modifica la forma de la malla elevando los vértices para crear olas.     ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 */
const VERTEX_DECLARATIONS = /* glsl */ `
  #include <common>
  uniform float uTime;   // Tiempo transcurrido enviado desde la CPU.
  varying float vWave;   // Pasa la altura calculada de la ola al Fragment Shader.
  varying vec3 vWorld;   // Pasa las coordenadas globales del mundo para calcular las micro-ondas.

  // Algoritmo matemático para acumular ondas sinusoidales independientes:
  void addWave(vec2 p, vec2 dir, float k, float amp, float speed, inout float h, inout vec2 g) {
    vec2 d = normalize(dir);
    float phase = dot(d, p) * k + uTime * speed;
    h += amp * sin(phase);       // Acumula la altura vertical de la ola.
    g += amp * k * cos(phase) * d; // Acumula el vector de pendiente (gradiente) para recalcular las normales.
  }

  // Mezcla de 3 espectros de olas (Grandes, medianas y pequeñas) para romper la simetría artificial:
  void waveCalc(vec2 p, out float h, out vec2 g) {
    h = 0.0;
    g = vec2(0.0);
    ${wavesToGlsl()}
  }
`;

/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║ FRAGMENT DECLARATIONS (GLSL)                                             ║
 * ║ Calcula el color píxel a píxel, combinando agua profunda, espuma y sol.  ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 */
const FRAGMENT_DECLARATIONS = /* glsl */ `
  #include <common>
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uSky;
  uniform float uGlow;
  uniform float uFresnel;
  uniform float uRipple;
  uniform float uFoamFrom;
  uniform float uFoamTo;
  uniform vec2 uVortexCenter;
  uniform float uVortexRadius;
  varying float vWave;
  varying vec3 vWorld;

  // Genera ondas finas de ruido matemático en el plano XZ:
  vec2 ripple(vec2 p, vec2 dir, float k, float speed, float amp) {
    vec2 d = normalize(dir);
    float phase = dot(d, p) * k + uTime * speed;
    return d * (k * amp * cos(phase));
  }

  // Suma de micro-detalles en la superficie marina (Simula rugosidad y viento):
  vec2 rippleGrad(vec2 p) {
    vec2 g = vec2(0.0);
    g += ripple(p, vec2(1.0, 0.3),   0.9, 1.7, 0.30);
    g += ripple(p, vec2(-0.6, 1.0),  1.3, 2.1, 0.22);
    g += ripple(p, vec2(0.4, -1.0),  2.1, 2.8, 0.15);
    g += ripple(p, vec2(-1.0, -0.5), 3.4, 3.5, 0.10);
    return g;
  }
`;

export default function Ocean() {
  const shaderRef = useRef(null);
  
  // "sombreado" (onBeforeCompile):
  // El material se genera una sola vez. Modificamos el MeshStandardMaterial nativo de Three.js 
  // insertando nuestro código GLSL personalizado en puntos clave de su ciclo de compilación.
  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      roughness: 0.15,
      metalness: 0,
      transparent: true,
      opacity: 0.85,
      // Prioriza el terreno cuando el agua y la isla coinciden en profundidad.
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    
    m.onBeforeCompile = (shader) => {
      // 1. Vinculación de Uniforms (Variables compartidas CPU -> GPU):
      shader.uniforms.uTime = { value: 0 };
      shader.uniforms.uDeep = { value: new THREE.Color(SEA.deep) };
      shader.uniforms.uShallow = { value: new THREE.Color(SEA.shallow) };
      shader.uniforms.uSky = { value: new THREE.Color(SEA.sky) };
      shader.uniforms.uGlow = { value: SEA.glow };
      shader.uniforms.uFresnel = { value: SEA.fresnel };
      shader.uniforms.uRipple = { value: SEA.ripple };
      shader.uniforms.uFoamFrom = { value: SEA.foamFrom };
      shader.uniforms.uFoamTo = { value: SEA.foamTo };
      shader.uniforms.uVortexCenter = {
        value: new THREE.Vector2(...VORTEX_CONFIG.entryXZ),
      };
      shader.uniforms.uVortexRadius = {
        value:
          VORTEX_CONFIG.vortexMouthLocalRadius * VORTEX_CONFIG.vortexScale,
      };

      // 2. Modificaciones al Vertex Shader (Físicas del oleaje):
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", VERTEX_DECLARATIONS)
        .replace(
          "#include <beginnormal_vertex>",
          `#include <beginnormal_vertex>
           float wh; vec2 wg;
           waveCalc(position.xy, wh, wg);
           objectNormal = normalize(vec3(-wg, 1.0)); // Inclina las normales para reaccionar correctamente a las luces`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           transformed.z += wh; // Desplaza físicamente la altura del vértice hacia arriba/abajo
           vWave = wh;          // Pasa la altura actual al shader de fragmento
           vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz; // Almacena coordenadas de mundo`,
        );

      // 3. Modificaciones al Fragment Shader (Estética y renderizado):
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", FRAGMENT_DECLARATIONS)
        .replace(
          "#include <color_fragment>",
          `if (distance(vWorld.xz, uVortexCenter) < uVortexRadius) discard;
           #include <color_fragment>
           // Mezcla los colores profundo y claro basados en la altura de la ola
           diffuseColor.rgb = mix(uDeep, uShallow, smoothstep(-0.8, 0.8, vWave));
           // Genera espuma blanca en los picos más altos de las olas
           float foam = smoothstep(uFoamFrom, uFoamTo, vWave);
           diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), foam * 0.7);`,
        )
        // Difuminado de micro-ondas: Evita el parpadeo por interferencia (Efecto Moiré) a la distancia.
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
           float rippleFade = 1.0 - smoothstep(60.0, 300.0, length(vViewPosition));
           vec2 rg = rippleGrad(vWorld.xz) * uRipple * rippleFade;
           normal = normalize(normal - (viewMatrix * vec4(rg.x, 0.0, rg.y, 0.0)).xyz); // Deforma las normales para el brillo solar`,
        )
        // Efecto Fresnel (Reflejos dinámicos) e iluminación indirecta:
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
           // Fresnel: Brillo reflectivo que aumenta cuando la cámara mira con un ángulo rasante hacia el horizonte
           float fres = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0);
           totalEmissiveRadiance += uSky * fres * uFresnel;  // Reflejo del color celeste del cielo
           totalEmissiveRadiance += diffuseColor.rgb * uGlow; // Luz interna simulada del agua
           totalEmissiveRadiance += vec3(foam) * uGlow;       // Brillo sutil de la espuma; baja de noche junto con el brillo del agua`,
        );
      
      // Guarda la referencia del shader compilado para actualizarlo dinámicamente
      shaderRef.current = shader;
    };
    return m;
  }, []);

  // COMPENSACIÓN DE RENDIMIENTO EN GPU:
  // A diferencia del método del profesor que calcula olas en la CPU (saturando el hilo principal),
  // aquí los cálculos complejos corren en la tarjeta gráfica a nivel de hardware.
  // useFrame únicamente se encarga de enviar el contador de tiempo global para la animación.
  useFrame(({ clock }) => {
    const shader = shaderRef.current;
    if (shader) {
      shader.uniforms.uTime.value = clock.elapsedTime;
      // El reflejo del cielo y el brillo propio del agua siguen la hora del ciclo (HU20).
      const { day } = worldState;
      shader.uniforms.uSky.value.copy(day.seaSky);
      shader.uniforms.uGlow.value = SEA.glow * day.seaLight;
    }
  });

  const geometry = useMemo(
    () => createOceanDiscGeometry(OCEAN_RADIUS, OCEAN_RINGS, OCEAN_SEGMENTS),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <group>
      <mesh
        position-y={VORTEX_CONFIG.seaLevel} // Elevación del plano del mar en el eje Y global.
        rotation={[-Math.PI / 2, 0, 0]} // Rota el plano horizontalmente para que actúe como suelo.
        receiveShadow
        material={material}
        geometry={geometry}
      />
      {/* Ajusta aquí la profundidad y el color del fondo marino. */}
      <mesh position-y={VORTEX_CONFIG.oceanFloorY} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[OCEAN_RADIUS, 96]} />
        <meshBasicMaterial color="#052336" />
      </mesh>
    </group>
  );
}