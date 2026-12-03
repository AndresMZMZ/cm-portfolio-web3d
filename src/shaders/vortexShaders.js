import { wavesToGlsl } from "@/utils/waves";

/**
 * Shaders GLSL personalizados para el sistema Vórtice - Nubes Tormentosas - Portal de Salida
 * Implementado bajo las convenciones de la Clase 12 (GLSL en React Three Fiber)
 */

// 1. SHADER DEL VÓRTICE (Espiral de agua oceánica con espuma y núcleo oscuro)
export const vortexWaterVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uOceanTime;
  uniform float uWaveAmplitude;
  uniform float uSurfaceLocalY;
  varying vec2 vUv;
  varying vec3 vLocalPos;

  void addWave(vec2 p, vec2 dir, float k, float amp, float speed, inout float h, inout vec2 g) {
    vec2 d = normalize(dir);
    float phase = dot(d, p) * k + uOceanTime * speed;
    h += amp * sin(phase);
    g += amp * k * cos(phase) * d;
  }

  void waveCalc(vec2 p, out float h, out vec2 g) {
    h = 0.0;
    g = vec2(0.0);
    ${wavesToGlsl()}
  }

  void main() {
    vUv = uv;
    vLocalPos = position;

    float depth = clamp(
      (position.y - uSurfaceLocalY) / -uSurfaceLocalY,
      0.0,
      1.0
    );
    vec3 pos = position;
    float wave = sin(pos.x * 0.6 + uTime * 2.5) * cos(pos.z * 0.6 + uTime * 2.5);
    pos.y += wave * uWaveAmplitude * smoothstep(0.0, 0.08, depth);

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    float surfaceWave;
    vec2 surfaceGradient;
    waveCalc(vec2(worldPos.x, -worldPos.z), surfaceWave, surfaceGradient);
    worldPos.y += surfaceWave * (1.0 - smoothstep(0.0, 0.05, depth));

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const vortexWaterFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uSurfaceLocalY;
  varying vec2 vUv;
  varying vec3 vLocalPos;

  void main() {
    float radius = length(vLocalPos.xz);
    float angle = atan(vLocalPos.z, vLocalPos.x);
    float depth = clamp(
      (vLocalPos.y - uSurfaceLocalY) / -uSurfaceLocalY,
      0.0,
      1.0
    );

    // Narrow, continuous current streaks spiral down the funnel and move with its rotation.
    float phaseA = angle * 7.0 + radius * 2.1 + depth * 8.0 - uTime * uSpeed;
    float phaseB = angle * 12.0 - radius * 4.8 + depth * 15.0 - uTime * (uSpeed * 1.35);
    float lineDistanceA = abs(fract(phaseA * 0.15915494 + 0.5) - 0.5);
    float lineDistanceAInner = abs(fract((phaseA + 0.42) * 0.15915494 + 0.5) - 0.5);
    float lineDistanceAOuter = abs(fract((phaseA - 0.42) * 0.15915494 + 0.5) - 0.5);
    float lineDistanceB = abs(fract(phaseB * 0.15915494 + 0.5) - 0.5);
    float currentACenter = 1.0 - smoothstep(0.009, 0.032, lineDistanceA);
    float currentAInner = 1.0 - smoothstep(0.009, 0.032, lineDistanceAInner);
    float currentAOuter = 1.0 - smoothstep(0.009, 0.032, lineDistanceAOuter);
    float currentA = max(currentACenter, max(currentAInner, currentAOuter));
    float currentB = 1.0 - smoothstep(0.009, 0.034, lineDistanceB);
    float strokeVariation = 0.72 + 0.28 * (0.5 + 0.5 * sin(angle * 17.0 + depth * 13.0));
    float currents = clamp((currentA * 0.72 + currentB * 0.28) * strokeVariation, 0.0, 1.0);

    vec3 abyss = vec3(0.001, 0.002, 0.006);
    vec3 deepBlue = vec3(0.006, 0.035, 0.075);
    vec3 seaBlue = vec3(0.025, 0.24, 0.38);
    vec3 foamBlue = vec3(0.55, 0.88, 0.99);
    vec3 wallColor = mix(seaBlue, deepBlue, smoothstep(0.0, 1.0, depth));
    wallColor = mix(wallColor, foamBlue, currents * mix(0.82, 0.42, depth));

    // The central eye darkens into a compact, sharply defined abyss near the bottom.
    float lowerBasin = smoothstep(0.72, 0.96, depth);
    float coreRadius = mix(1.65, 0.72, depth);
    float core = (1.0 - smoothstep(coreRadius * 0.55, coreRadius, radius)) * lowerBasin;
    float coreRim = (1.0 - smoothstep(coreRadius, coreRadius + 0.28, radius)) * lowerBasin;
    vec3 finalColor = mix(wallColor, abyss, core);
    finalColor += vec3(0.025, 0.12, 0.18) * coreRim * (1.0 - core);

    gl_FragColor = vec4(finalColor, mix(0.94, 1.0, core));
  }
`;

// 2. SHADER DEL PORTAL DE SALIDA (Película celeste suave con ondas de agua fluidas)
export const portalFilmVertexShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vLocalPos;

  void main() {
    vUv = uv;
    vLocalPos = position;

    // Vibración sutil tipo membrana de agua
    vec3 pos = position;
    pos.z += sin(pos.x * 2.0 + uTime * 2.0) * 0.05;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const portalFilmFragmentShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vLocalPos;

  void main() {
    // Normalizar coordenadas respecto al centro del disco del portal
    vec2 p = vLocalPos.xy * 0.45;
    float dist = length(p);

    // Ondas orgánicas entrelazadas (efecto cáusticas de agua suave)
    float w1 = sin(p.x * 4.5 + uTime * 1.4 + cos(p.y * 4.0 - uTime * 1.1));
    float w2 = cos(p.y * 5.0 - uTime * 1.3 + sin(p.x * 3.5 + uTime * 1.2));
    float caustics = abs(w1 + w2);

    // Líneas blancas suaves de energía acuática
    float energyLines = 1.0 - smoothstep(0.04, 0.28, caustics);

    // Brillo suave en el centro del portal
    float centerGlow = 1.0 - smoothstep(0.0, 1.2, dist);

    // Colores suaves idénticos a la referencia (Azul celeste + Blanco luminoso)
    vec3 softBlue = vec3(0.24, 0.52, 0.82);
    vec3 skyCyan = vec3(0.45, 0.72, 0.94);
    vec3 whiteMist = vec3(0.92, 0.97, 1.0);

    vec3 baseCol = mix(softBlue, skyCyan, centerGlow * 0.7);
    vec3 finalCol = mix(baseCol, whiteMist, energyLines * 0.65 + centerGlow * 0.25);

    // Transparencia suave en los bordes para fundirse con el marco de piedra
    float alpha = mix(0.78, 0.95, energyLines);

    gl_FragColor = vec4(finalCol, alpha);
  }
`;

// 3. SHADER DEL ANILLO DE NUBES TORMENTOSAS (Iluminación localizada por truenos)
export const stormCloudVertexShader = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying float vCloudRadius;

  void main() {
    vCloudRadius = length(position.xy);

    // Deformación orgánica lenta en los vértices de la nube
    vec3 pos = position;
    float turbulence = sin(pos.x * 0.04 + uTime * 0.5) * cos(pos.z * 0.04 + uTime * 0.4);
    pos.z += turbulence * 8.0;

    // Calcular posición en coordenadas globales del mundo para comparar con el rayo
    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

export const stormCloudFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uLightningPos;
  uniform float uLightningIntensity;
  uniform float uStormIntensity;
  uniform float uCloudInnerRadius;
  uniform float uCloudOuterRadius;
  varying vec3 vWorldPos;
  varying float vCloudRadius;

  void main() {
    // Textura procedural de nubes densas en remolino
    float n1 = sin(vWorldPos.x * 0.015 + uTime * 0.25) * cos(vWorldPos.z * 0.015 - uTime * 0.2);
    float n2 = sin((vWorldPos.x + vWorldPos.z) * 0.03 - uTime * 0.35) * 0.5 + 0.5;
    float cloudDensity = smoothstep(-0.4, 0.8, n1 * 0.6 + n2 * 0.4);

    // Tono gris tormenta oscuro a gris nube
    vec3 darkStorm = vec3(0.08, 0.10, 0.14);
    vec3 midCloud = vec3(0.24, 0.28, 0.34);
    vec3 cloudColor = mix(darkStorm, midCloud, cloudDensity);

    // ILUMINACIÓN LOCALIZADA DEL TRUENO:
    // Calcula la distancia entre cada fragmento de nube y el punto exacto donde nace el rayo
    float distToBolt = distance(vWorldPos.xz, uLightningPos.xz);
    float localFlash = (1.0 - smoothstep(40.0, 260.0, distToBolt)) * uLightningIntensity;

    // Destello blanco-azulado eléctrico únicamente en el sector cercano al rayo
    vec3 lightningTint = vec3(0.75, 0.88, 1.0);
    cloudColor += lightningTint * localFlash * 1.35;

    float innerFade = smoothstep(uCloudInnerRadius, uCloudInnerRadius + 45.0, vCloudRadius);
    float outerFade = 1.0 - smoothstep(uCloudOuterRadius - 45.0, uCloudOuterRadius, vCloudRadius);
    float alpha = clamp(
      innerFade * outerFade * 0.92 * uStormIntensity,
      0.0,
      0.92
    );

    gl_FragColor = vec4(cloudColor, alpha);
  }
`;
