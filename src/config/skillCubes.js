export const SKILL_CUBES = {
  islandId: "habilidades",
  poolSize: 8,
  size: 20, // Un poco más compacto (20 en vez de 24) para que quepa holgado dentro de la cabina de la casa

  // 1. Aparición dentro del punto donde se detiene la casa en el peñasco izquierdo:
  spawn: [-2, 34.5, -24], // Bajado de 37.5 a 34.5 para quedar oculto dentro de la estructura

  // 2. Aterrizaje justo donde la casa suelta la carga en el peñasco derecho:
  landing: [-2, 39.5, 34], // Ajustado ligeramente hacia el centro de la plataforma derecha
  landingSpread: [3, 4],
  slab: { center: [-2, 38, 42], halfSize: [19, 0.3, 11] },

  // 3. Sincronización con el ciclo de 12 segundos de la casa móvil:
  spawnInterval: 12, // Sale 1 cubo por cada ciclo completo de 12s de la casa (si quieres 2 seguidos, usa 6)
  growTime: 1.2, // Crece rápido mientras la casa está estacionada a la izquierda
  flightTime: 5.5, // Misma duración del viaje de ida de la casa (de izquierda a derecha)

  maxOnPlatform: 5,
  pushSpeed: 45,
  respawnDelay: [1.5, 3.0],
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
