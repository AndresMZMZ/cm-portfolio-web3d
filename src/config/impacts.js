// Efectos visuales de impactos de cañón (HU15) y humo de disparo.
export const IMPACTS = {
  maxScorchMarks: 60,
  scorchMarkDuration: 45, // Residuo persistente de pólvora y esquirlas en la roca
  maxActiveIslandEffects: 8,
  islandEffectDuration: 12.5, // Duración total del efecto hasta disiparse por completo
  flameDuration: 7.0, // Llamas naranja intenso que pierden fuerza gradualmente
  fireExtinguishDuration: 4.5, // Segundos de lluvia intensa para apagar por completo el fuego del barco
  smokeDuration: 10.0, // Columna de humo alta que asciende y se desvanece
  smokePuffsPerImpact: 13, // Más segmentos para formar una columna vertical continua
  smokeOpacity: 0.22,
  scorchSize: 4.2,
  maxCannonSmokePuffs: 16,// Permite ver todos los cañones de la salva al mismo tiempo
  cannonSmokeDuration: 1.35, // Tiempo en segundos que tarda en dispersarse
  cannonSmokeOpacity: 0.26, // Visibilidad clara pero ligera (ni invisible en 0.09 ni densa en 0.18)
};
