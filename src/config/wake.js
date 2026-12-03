// Estela del barco (HU10): ola de proa en V, rastro de popa y velocidad. Todo se ajusta aquí.
// Nombres en inglés: WAKE (estela), hull (casco), bow (proa), stern (popa), kelvinAngle (ángulo de Kelvin), trail (rastro),
// lifetime (vida), spacing (espaciado), tile (largo de un repetido de la textura), flow (corriente de la espuma).
export const WAKE = {
  foamColor: "#FFFFFF", // Espuma joven, cerca del casco
  tintColor: "#C2F5FF", // Turquesa pálido, a medida que la espuma se aleja y envejece
  opacity: 1,
  yOffset: 0.35, // Altura sobre la ola; evita el parpadeo por profundidad igual con el agua (z-fighting)
  nightFloor: 0.25, // Brillo mínimo de la espuma de noche (1 de día); se mezcla con worldState.day.seaLight
  submergeFadeDepth: 28, // Profundidad bajo la línea de flotación para ocultar suavemente la espuma.

  // Anclas relativas al centro del barco; la proa visual que corta el agua queda detrás del bauprés (-Z).
  hull: { bow: [0, -26], stern: [0, 79], halfWidth: 18 },

  // Ángulo de cada brazo de la V respecto a la quilla. La estela de Kelvin teórica es de unos 19.47°.
  kelvinAngle: 19.5,

  // Velocidad con signo (WorldClock): smoothing suaviza el valor; limitFactor descarta muestras mayores a SHIP.speed * limitFactor (teletransportes).
  speed: { smoothing: 6, limitFactor: 2 },

  // Ola de proa (BowWave.jsx). minSpeedRatio y fullSpeedRatio: fracción de SHIP.speed donde la V aparece y alcanza su fuerza total.
  bow: {
    sections: 32, // Secciones de cada brazo para suavizar la curva y el perfil ancho
    armLength: 180, // Largo de cada ala a velocidad máxima
    startOffset: 8, // Sitúa el nacimiento cerca de los costados del casco
    startWidth: 5, // Semiancho del collar pegado a la proa
    collarLength: 10, // Tramo ceñido al casco antes de abrir la V
    collarAngle: 3, // Ángulo inicial del collar respecto a la quilla, en grados
    midWidth: 14, // Máximo semiancho plumoso en el centro del brazo
    widthPeakAt: 0.55, // La espuma alcanza su máximo ancho en la mitad
    endWidth: 28, // Semiancho ancho antes de que la punta se desvanezca
    fadeStart: 0.4, // La transparencia empieza solo en el 60 % final de cada brazo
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
    spacing: 2.5, // Más secciones para suavizar los bordes de la cola
    resetDistance: 60, // Si el barco salta más que esto entre muestras (teletransporte), el rastro se reinicia
    startInset: 17, // El rastro nace junto al borde trasero del casco
    startWidth: 20, // Semiancho inicial: cubre el ancho completo de la popa
    endWidth: 54, // Semiancho amplio al final de la cola
    widthPower: 0.85, // Ensanchamiento progresivo desde el ancho del casco
    fadePower: 1.2, // Qué tan rápido se desvanece con la edad
    fadeStart: 0.4, // La transparencia empieza solo en el 60 % final de la cola
    minSpeedRatio: 0.03, // Fracción de SHIP.speed donde empieza a emitir
    fullSpeedRatio: 0.5, // Fracción de SHIP.speed donde alcanza intensidad total
    tile: 70, // Largo, en unidades del mundo, de un repetido de la textura
    opacity: 1,
  },

  // Textura de espuma procedural (foamTexture.js). seed (semilla) fija: siempre se genera igual.
  texture: { width: 256, height: 64, bubbles: 260, seed: 101 },
};