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

// 3. SHADER DE NUBES TORMENTOSAS (cúmulos opacos con dispersión interna)
export const stormCloudVertexShader = /* glsl */ `
  uniform float uTime;
  attribute float aCloudLayer;
  attribute float aCloudSeed;
  varying vec3 vCloudWorldPosition;
  varying vec3 vCloudWorldNormal;
  varying float vCloudNoise;
  varying float vCloudLayer;

  float cloudHash(vec3 point) {
    point = fract(point * 0.3183099 + vec3(0.1));
    point *= 17.0;
    return fract(point.x * point.y * point.z * (point.x + point.y + point.z));
  }

  float cloudNoise(vec3 point) {
    vec3 cell = floor(point);
    vec3 local = fract(point);
    local = local * local * (3.0 - 2.0 * local);

    float x00 = mix(cloudHash(cell), cloudHash(cell + vec3(1.0, 0.0, 0.0)), local.x);
    float x10 = mix(cloudHash(cell + vec3(0.0, 1.0, 0.0)), cloudHash(cell + vec3(1.0, 1.0, 0.0)), local.x);
    float x01 = mix(cloudHash(cell + vec3(0.0, 0.0, 1.0)), cloudHash(cell + vec3(1.0, 0.0, 1.0)), local.x);
    float x11 = mix(cloudHash(cell + vec3(0.0, 1.0, 1.0)), cloudHash(cell + vec3(1.0, 1.0, 1.0)), local.x);
    return mix(mix(x00, x10, local.y), mix(x01, x11, local.y), local.z);
  }

  float cloudFbm(vec3 point) {
    float value = 0.0;
    float amplitude = 0.5;
    for (int octave = 0; octave < 3; octave++) {
      value += cloudNoise(point) * amplitude;
      point = point * 2.03 + vec3(17.1, 9.2, 13.7);
      amplitude *= 0.5;
    }
    return value;
  }

  void main() {
    float layer = aCloudLayer;
    vec3 seedOffset = vec3(aCloudSeed * 0.31, aCloudSeed * 0.73, aCloudSeed * 1.17);
    vec3 wind = vec3(uTime * 0.008, 0.0, -uTime * 0.006);
    float broadNoise = cloudFbm(position * 2.6 + seedOffset + wind);
    float detailNoise = cloudFbm(position * 6.4 + seedOffset * 1.7 - wind);
    float crest = pow(max(detailNoise - 0.52, 0.0), 2.0) * mix(0.55, 1.8, layer);
    float displacement = (broadNoise - 0.5) * 0.48 +
      (detailNoise - 0.5) * 0.2 + crest * 0.45;
    vec3 sculptedPosition = position + normalize(normal) * displacement;

    vec4 instancePosition = instanceMatrix * vec4(sculptedPosition, 1.0);
    vec4 worldPosition = modelMatrix * instancePosition;
    vec3 instanceScale = vec3(
      length(instanceMatrix[0].xyz),
      length(instanceMatrix[1].xyz),
      length(instanceMatrix[2].xyz)
    );
    vec3 correctedNormal = normal / max(instanceScale, vec3(0.0001));

    vCloudWorldPosition = worldPosition.xyz;
    vCloudWorldNormal = normalize(
      mat3(modelMatrix) * mat3(instanceMatrix) * correctedNormal
    );
    vCloudNoise = broadNoise * 0.68 + detailNoise * 0.32;
    vCloudLayer = layer;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

export const stormCloudFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uLightningPos;
  uniform float uLightningIntensity;
  uniform vec3 uCloudCenter;
  uniform float uCloudInnerRadius;
  uniform float uCloudOuterRadius;
  uniform float uCloudFlashIntensity;
  varying vec3 vCloudWorldPosition;
  varying vec3 vCloudWorldNormal;
  varying float vCloudNoise;
  varying float vCloudLayer;

  void main() {
    vec3 normal = normalize(vCloudWorldNormal);
    vec3 viewDirection = normalize(cameraPosition - vCloudWorldPosition);
    float form = smoothstep(0.18, 0.82, vCloudNoise);
    float layer = clamp(vCloudLayer, 0.0, 1.0);
    float cloudRadius = length(vCloudWorldPosition.xz - uCloudCenter.xz);
    float ringProgress = clamp(
      (cloudRadius - uCloudInnerRadius) /
        max(uCloudOuterRadius - uCloudInnerRadius, 1.0),
      0.0,
      1.0
    );

    vec3 stormGray = vec3(0.22, 0.24, 0.27);
    vec3 cloudGray = vec3(0.46, 0.49, 0.53);
    vec3 softWhite = vec3(0.78, 0.81, 0.85);
    vec3 cloudColor = mix(stormGray, cloudGray, form);
    float upperCrests = smoothstep(0.45, 0.9, form) *
      smoothstep(0.3, 0.95, layer);
    cloudColor = mix(cloudColor, softWhite, upperCrests * 0.72);
    float diffuse = max(dot(normal, normalize(vec3(-0.4, 0.78, 0.32))), 0.0);
    cloudColor *= 0.82 + diffuse * 0.18;
    cloudColor *= 1.0 - smoothstep(0.68, 1.0, ringProgress) * 0.12;
    cloudColor *= mix(0.94, 1.08, layer);

    vec3 toLightning = uLightningPos - vCloudWorldPosition;
    float lightningDistance = length(toLightning);
    vec3 lightningDirection = toLightning / max(lightningDistance, 0.001);
    float layerSpread = mix(700.0, 1300.0, layer);
    float localIllumination = exp(-lightningDistance / layerSpread);
    float coreIllumination = exp(-lightningDistance / 520.0);
    float chordThickness = max(dot(normal, viewDirection), 0.0);
    float edgeScatter = pow(1.0 - chordThickness, 2.0);
    float backScatter = pow(max(dot(-normal, lightningDirection), 0.0), 2.0);
    float subsurface =
      (0.32 + chordThickness * 0.68) * (0.62 + backScatter * 0.38) +
      edgeScatter * 0.25;
    float layerAttenuation = mix(1.0, 0.78, layer);
    float electricGlow = clamp(
      (localIllumination * 0.82 + coreIllumination * 0.48) *
        subsurface * layerAttenuation *
        uLightningIntensity * uCloudFlashIntensity,
      0.0,
      1.15
    );

    float crackSignal = abs(
      sin(vCloudWorldPosition.x * 0.043 + sin(vCloudWorldPosition.y * 0.057)) *
        cos(vCloudWorldPosition.z * 0.047 + vCloudWorldPosition.y * 0.031)
    );
    float cloudCracks = 1.0 - smoothstep(0.025, 0.19, crackSignal);
    vec3 iceWhite = vec3(0.86, 0.95, 1.0);
    cloudColor += iceWhite * electricGlow * (1.45 + cloudCracks * 0.85);

    gl_FragColor = vec4(cloudColor, 1.0);
  }
`;
