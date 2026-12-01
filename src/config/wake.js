// Estela del barco (HU10): ola de proa en V, rastro de popa y velocidad. Todo se ajusta aquí.
// Nombres en inglés: WAKE (estela), hull (casco), bow (proa), stern (popa), kelvinAngle (ángulo de Kelvin), trail (rastro),
// lifetime (vida), spacing (espaciado), tile (largo de un repetido de la textura), flow (corriente de la espuma).
export const WAKE = {
  foamColor: "#FFFFFF", // Espuma joven, cerca del casco
  tintColor: "#C2F5FF", // Turquesa pálido, a medida que la espuma se aleja y envejece
  opacity: 0.9,
  yOffset: 0.35, // Altura sobre la ola; evita el parpadeo por profundidad igual con el agua (z-fighting)
  nightFloor: 0.25, // Brillo mínimo de la espuma de noche (1 de día); se mezcla con worldState.day.seaLight

  // Anclas del casco, relativas al centro del barco: [x, z]. Coinciden con SHIP.colliders (proa -58, popa +79, semiancho 18).
  hull: { bow: [0, -58], stern: [0, 79], halfWidth: 18 },

  // Ángulo de cada brazo de la V respecto a la quilla. La estela de Kelvin teórica es de unos 19.47°.
  kelvinAngle: 19.5,

  // Velocidad con signo (WorldClock): smoothing suaviza el valor; limitFactor descarta muestras mayores a SHIP.speed * limitFactor (teletransportes).
  speed: { smoothing: 6, limitFactor: 2 },

  // Ola de proa (BowWave.jsx). minSpeedRatio y fullSpeedRatio: fracción de SHIP.speed donde la V aparece y alcanza su fuerza total.
  bow: {
    sections: 16, // Secciones de cada brazo
    armLength: 150, // Largo de cada brazo a velocidad máxima
    startOffset: 5, // Separación lateral del arranque de cada brazo respecto a la quilla
    startWidth: 1.2, // Semiancho de la cinta en la proa
    endWidth: 7, // Semiancho al final del brazo
    fadePower: 1.4, // Qué tan rápido se desvanece hacia la punta
    minSpeedRatio: 0.05,
    fullSpeedRatio: 0.6,
    tile: 40, // Largo, en unidades del mundo, de un repetido de la textura de espuma
    flow: 0.6, // Corriente de la espuma alejándose de la proa (cambia el signo si va hacia la proa)
  },

  // Rastro de popa (SternTrail.jsx). lifetime (vida), dissipateTime (tiempo de disipación), spacing (espaciado), tile (repetido de textura).
  trail: {
    lifetime: 14, // Segundos que vive una muestra navegando; a SHIP.speed el rastro mide casi lifetime × 50 u, unos 5 largos de barco
    dissipateTime: 5.5, // Al detenerse, la cola completa se disipa en este tiempo
    reverseAgeRate: 3, // En reversa las muestras envejecen 3 veces más rápido: rastro corto
    reverseFactor: 0.4, // En reversa la intensidad es del 40 %
    spacing: 5, // Distancia recorrida entre muestras
    resetDistance: 60, // Si el barco salta más que esto entre muestras (teletransporte), el rastro se reinicia
    startInset: 14, // El rastro nace esta distancia dentro del casco para que el inicio quede oculto bajo el barco
    startWidth: 11, // Semiancho en la popa
    endWidth: 44, // Semiancho al final de la cola
    widthPower: 0.7, // Menor que 1: se ensancha rápido al inicio y más lento al final
    fadePower: 1.2, // Qué tan rápido se desvanece con la edad
    minSpeedRatio: 0.03, // Fracción de SHIP.speed donde empieza a emitir
    fullSpeedRatio: 0.5, // Fracción de SHIP.speed donde alcanza intensidad total
    tile: 70, // Largo, en unidades del mundo, de un repetido de la textura
    opacity: 0.95,
  },

  // Textura de espuma procedural (foamTexture.js). seed (semilla) fija: siempre se genera igual.
  texture: { width: 256, height: 64, bubbles: 160, seed: 101 },
};