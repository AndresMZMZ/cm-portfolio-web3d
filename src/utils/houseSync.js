// Sincronía de los cubos con la casa móvil (HU48). Convierte la posición real de la casa en cada frame en las
// señales que necesita el ciclo de los cubos; no usa temporizadores, así que nunca se desfasa de la animación.
// Nombres en inglés: houseSync (sincronía con la casa), zRange (rango en Z), boardU (avance para abordar),
// appearU (avance para reaparecer), spawnBelowU (avance bajo el cual puede nacer un cubo), progress (avance).
// Puedes renombrarlos a tu gusto.

const clamp01 = (value) => Math.min(1, Math.max(0, value));

// z: posición de la casa en el eje Z del modelo (unidades del .glb). Devuelve una función que se llama una vez por frame.
export function createHouseSync({ zRange, boardU, appearU, spawnBelowU }) {
  let zMin = zRange[0];
  let zMax = zRange[1];
  let previousU = null;

  return function update(z) {
    // Si la casa llega más lejos de lo medido, el rango se amplía solo (nunca se reduce)
    if (z < zMin) zMin = z;
    if (z > zMax) zMax = z;
    const u = clamp01((z - zMin) / (zMax - zMin)); // 0 = lado de los cubos (tuberías), 1 = lado de la plataforma del árbol
    const du = previousU === null ? 0 : u - previousU;
    previousU = u;
    return {
      u,
      du,
      canSpawn: du < 0 && u < spawnBelowU, // La casa vuelve hacia el lado de los cubos: ya puede nacer uno
      atSpawnSide: u <= boardU, // La casa llegó donde espera el cubo: entra y desaparece
      atLandingSide: u >= appearU, // La casa llegó al otro extremo: el cubo reaparece
    };
  };
}