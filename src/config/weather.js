import { VORTEX_CONFIG } from "@/config/vortex";

// Clima localizado (HU20): celdas de tormenta, lluvia, salpicaduras y viento. Todo se ajusta aquí.
// Nombres en inglés: WEATHER (clima), storms (tormentas), wander (vagabundeo: cuánto se mueve la celda), period (periodo),
// splashes (salpicaduras), gusts/wind (ráfagas/viento), streakCount (cantidad de líneas por ráfaga).
export const WEATHER = {
  // Para probar: pon un número de 0 a 1 y habrá tormenta de esa intensidad en cualquier parte. null = comportamiento normal.
  forceIntensity: null,

  // Qué tan suave es el borde de cada zona: fracción del radio donde la lluvia pasa de 100 % a 0 %.
  // 0.15 = el último 15 % del radio es el borde. Baja el valor para un borde más marcado.
  edgeSoftness: 0.15,

  // Cada celda es una zona circular de tormenta que se activa y desactiva con el tiempo.
  // center: [x, z] del centro; radius: radio; wander: cuánto se desplaza en círculo (0 la fija);
  // wanderPeriod: segundos por vuelta; period: segundos por ciclo de actividad; phase: desfase (cambia cuándo llueve).
  storms: [
    {
      name: "Zona 1",
      center: [-6750, 3950],
      radius: 1200,
      wander: 0,
      wanderPeriod: 200,
      period: 180,
      phase: Math.PI / 2,
    },
    { name: "Zona 2", center: [6200, 3200], radius: 1000, wander: 0, wanderPeriod: 260, period: 210, phase: Math.PI / 2 + 2.1 },
    { name: "Zona 3", center: VORTEX_CONFIG.entryXZ, radius: 1400, wander: 0, wanderPeriod: 300, period: 240, phase: Math.PI / 2 + 4.2, vortex: true },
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
    // Capas de lluvia: una cercana y densa y otra lejana, más ancha y tenue, para ver llover a lo lejos en la zona.
    // width: ancho del volumen alrededor del barco; height: altura de caída; count: gotas; speed: rapidez de caída;
    // length: largo de la gota; opacity: opacidad; seed: semilla (que las capas no repitan el mismo patrón).
    layers: [
      { width: 400, height: 140, count: 5000, speed: 120, length: 7, opacity: 0.45, seed: 11 },
      { width: 2400, height: 160, count: 9000, speed: 150, length: 28, opacity: 0.22, seed: 29 },
    ],
  },

  splashes: {
    count: 160, // Salpicaduras simultáneas como máximo
    radius: 190, // Zona alrededor del barco donde caen (dentro de una zona de tormenta)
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
    vortexBurstMinInterval: 1.8,
    vortexBurstMaxInterval: 3,
    vortexBurstMinStrikes: 3,
    vortexBurstMaxStrikes: 4,
  },
};
// Neblina fija en ubicaciones del plan (HU22). No confundir con la niebla de guerra del minimapa (HU11).
// Nombres en inglés: FOG (neblina), zones (zonas), maxDensity (densidad máxima), edgeSoftness (suavidad del borde),
// damping (suavizado del cambio), minBrightness (brillo mínimo del color de noche), skyHaze (bruma extra del cielo).
// Puedes renombrarlos a tu gusto.
export const FOG = {
  // Densidad de FogExp2 (niebla exponencial al cuadrado de Three.js) en el centro de la zona.
  // Referencia: 0.0009 deja ver la mitad de una isla a 1000 unidades; sube el valor para más niebla, bájalo para menos.
  maxDensity: 0.0009,
  edgeSoftness: 0.45, // Fracción del radio, desde el borde, donde la neblina sube de 0 a 100 % (más alto = entrada más gradual)
  damping: 1.5, // Qué tan rápido sigue la densidad al valor objetivo (más alto = más rápido)
  minBrightness: 0.6, // De noche el color de la neblina se atenúa hasta este factor del color del cielo
  skyHaze: 10, // Turbidez extra del cielo dentro de la neblina, para que el horizonte no quede cortado
  zones: [
    { name: "NEBLINA -ZN 1", center: [900, -7700], radius: 1100 },
    { name: "NEBLINA -ZN 2", center: [-7800, 300], radius: 1100 },
    { name: "NEBLINA -ZN 3", center: WEATHER.storms[1].center, radius: 1600 },
  ],
};