export const SKILL_CUBES = {
  islandId: "habilidades",
  poolSize: 8,
  size: 20, // Arista del cubo en unidades del mundo (en el modelo son 4 unidades)

  // 1. Aparición sobre el suelo de la plataforma del peñasco de las tuberías (bridge_suspended.010).
  // El suelo está en y = 35.5 (modelo) y el cubo mide 4, así que su centro va en 35.5 + 2 = 37.5.
  spawn: [-2, 37.5, -24],

  // 2. Reaparición sobre la plataforma del árbol, donde la casa llega al otro extremo
  landing: [-2, 39.5, 34],
  landingSpread: [3, 4],
  // El suelo visible de esa plataforma está en y = 39 (modelo): la losa invisible queda con su cara superior ahí
  slab: { center: [-2, 38.7, 42], halfSize: [19, 0.3, 11] },

  // 3. Sincronía con la casa móvil (nodo home_02). Todo sale de su posición real en cada frame, sin temporizadores.
  house: {
    nodeName: "home_02",
    zRange: [-12.9, 20.6], // Extremos de la casa en Z (modelo), medidos en las claves de la animación de 12 s
    spawnBelowU: 0.35, // El cubo nace cuando la casa vuelve hacia las tuberías y baja de este avance (0 a 1)
    boardU: 0.06, // La casa llegó al lado del cubo: entra y desaparece. Más alto = antes; más bajo = más tarde
    appearU: 0.94, // La casa llegó al otro extremo: el cubo reaparece. Más bajo = antes
  },
  growTime: 1.2, // Segundos que tarda en crecer al nacer
  enterTime: 0.35, // Segundos que tarda en deslizarse hacia la casa y desaparecer
  appearTime: 0.25, // Segundos que tarda en crecer al reaparecer
  dropHeight: 6, // Altura (mundo) sobre la losa desde la que cae al reaparecer

  maxOnPlatform: 5,
  pushSpeed: 45,
  icons: [
    "javascript",
    "python",
    "cplusplus",
    "react",
    "threedotjs",
    "blender",
    "vite",
    "dassaultsystemes",
    "autocad",
    "postgresql",
    "mongodb",
    "docker",
    "linux",
    "git",
    "figma",
    "postman",
    "ncbi",
  ],
};