// Clima localizado (HU20): celdas de tormenta, lluvia, salpicaduras y viento. Todo se ajusta aquí.
// Nombres en inglés: WEATHER (clima), storms (tormentas), wander (vagabundeo: cuánto se mueve la celda), period (periodo),
// splashes (salpicaduras), gusts/wind (ráfagas/viento), streakCount (cantidad de líneas por ráfaga).
export const WEATHER = {
  // Para probar: pon un número de 0 a 1 y habrá tormenta de esa intensidad en cualquier parte. null = comportamiento normal.
  forceIntensity: null,

  // Cada celda es una zona circular de tormenta que se mueve despacio y se activa y desactiva con el tiempo.
  // center: [x, z] del centro; radius: radio; wander: cuánto se desplaza en círculo (unidades);
  // wanderPeriod: segundos por vuelta; period: segundos por ciclo de actividad; phase: desfase (cambia cuándo llueve).
  storms: [
    { center: [-600, 450], radius: 500, wander: 150, wanderPeriod: 200, period: 180, phase: Math.PI / 2 },
    { center: [450, -350], radius: 550, wander: 200, wanderPeriod: 260, period: 210, phase: Math.PI / 2 + 2.1 },
    { center: [-1500, -600], radius: 650, wander: 250, wanderPeriod: 300, period: 240, phase: Math.PI / 2 + 4.2 },
  ],

  rain: {
    count: 2500, // Gotas dibujadas con intensidad máxima
    width: 240, // Ancho del volumen de lluvia alrededor del barco
    height: 140, // Altura desde la que caen las gotas
    speed: 120, // Rapidez de caída (unidades por segundo)
    length: 7, // Largo de cada gota
    slant: 0.12, // Inclinación por el viento (desplazamiento horizontal por cada unidad de caída)
    color: "#dfeaff",
    opacity: 0.45,
  },

  splashes: {
    count: 90, // Salpicaduras simultáneas como máximo
    radius: 110, // Zona alrededor del barco donde caen
    life: 0.6, // Segundos que dura cada salpicadura
    maxScale: 4, // Tamaño final de la onda
    color: "#e6f1ff",
  },

  // Ráfagas de viento (Paso 6): líneas onduladas que cruzan el aire de forma esporádica.
  wind: {
    direction: [1, 0.35], // Hacia dónde sopla [x, z] en el mundo; también inclina la lluvia
    streakCount: 7, // Líneas por ráfaga
    duration: 3, // Segundos que dura cada ráfaga
    firstDelay: 6, // Segundos hasta la primera ráfaga
    minInterval: 8, // Mínimo de segundos entre ráfagas
    maxInterval: 18, // Máximo de segundos entre ráfagas
    opacity: 0.85, // Contraste suficiente para distinguir las líneas durante el día
    color: "#9acfff",
  },

  // Rayos (HU20): solo aparecen cuando la tormenta supera minStorm.
  lightning: {
    minStorm: 0.4,
    firstDelay: 4,
    minInterval: 6, // Un solo destello por rayo y al menos 6 segundos entre eventos
    maxInterval: 14,
    range: 450,
    nearShipChance: 0.15, // Los rayos cercanos son visuales y no causan daño
    nearShipRadius: 40,
    cloudHeight: 260,
    boltJitter: 18,
    flashStrength: 1.6,
    markLife: 1.4,
    color: "#e6efff",
  },
};