/**
 * Shaders GLSL personalizados para el sistema Vórtice - Nubes Tormentosas - Portal de Salida
 * Implementado bajo las convenciones de la Clase 12 (GLSL en React Three Fiber)
 */

// 1. SHADER DEL VÓRTICE (Espiral de agua oceánica con espuma y núcleo oscuro)
export const vortexWaterVertexShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vLocalPos;

  void main() {
    vUv = uv;
    vLocalPos = position;

    // Ligera ondulación vertical en las paredes del remolino
    vec3 pos = position;
    float wave = sin(pos.x * 0.6 + uTime * 2.5) * cos(pos.z * 0.6 + uTime * 2.5);
    pos.y += wave * 0.08;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const vortexWaterFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  varying vec2 vUv;
  varying vec3 vLocalPos;

  void main() {
    // Coordenadas polares desde el centro del embudo (XZ)
    float radius = length(vLocalPos.xz);
    float angle = atan(vLocalPos.z, vLocalPos.x);

    // Con uSpeed positivo, el ángulo de la espiral aumenta: giro horario visto desde arriba.
    float spiral = sin(angle * 5.0 + radius * 1.15 - uTime * uSpeed);
    float fineRipples = cos(angle * 11.0 - radius * 2.4 - uTime * (uSpeed * 1.4)) * 0.5 + 0.5;

    // Factor de espuma blanca en las crestas de la corriente
    float foamMask = smoothstep(0.45, 0.92, spiral * 0.65 + fineRipples * 0.35);

    // Paleta oceánica acorde al mundo (Negro abisal -> Azul tormenta -> Blanco espuma)
    vec3 deepAbyss = vec3(0.01, 0.03, 0.06);
    vec3 oceanStorm = vec3(0.10, 0.32, 0.46);
    vec3 foamWhite = vec3(0.88, 0.95, 0.99);

    // Gradiente de profundidad: cuanto más cerca del centro (radius bajo), más oscuro
    float depthFactor = smoothstep(0.6, 8.5, radius);
    vec3 waterColor = mix(deepAbyss, oceanStorm, depthFactor);
    vec3 finalColor = mix(waterColor, foamWhite, foamMask * depthFactor * 0.85);

    gl_FragColor = vec4(finalColor, 0.96);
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
