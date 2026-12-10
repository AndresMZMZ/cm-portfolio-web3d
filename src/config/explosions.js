// Explosión de un solo evento (HU16): bola de fuego, destello, onda sobre el agua, escombros y humo.
// Puedes renombrar estas constantes a tu gusto. Nombres en inglés: EXPLOSIONS (explosiones), maxActive (máximo
// activas), duration (duración), fireball (bola de fuego), flash (destello), ring (anillo de onda), debris
// (escombros), smoke (humo), baseRadius (radio base), scale (escala), sound (sonido).
// Los tamaños se calculan como baseRadius * scale: scale 1 sirve para objetos pequeños y ~4 para un barco.
export const EXPLOSIONS = {
  maxActive: 4, // Explosiones simultáneas; si se supera, se retira la más antigua
  duration: 5.5, // Segundos totales hasta que desaparece el humo
  baseRadius: 6, // Radio de referencia en unidades 3D (se multiplica por scale)
  sound: "cannon", // Clave de AUDIO_TRACKS en utils/audio.js

  fireballDuration: 1.4,
  fireballRadiusScale: 1.25, // Aumenta solo el radio de la bola de fuego
  fireballColor: "#ff7a1a",
  fireballEndColor: "#5a1a05",
  flashDuration: 0.25,
  flashColor: "#fff3c4",

  ringDuration: 1.1, // Onda expansiva sobre el agua
  ringColor: "#ffd9a0",
  ringOpacity: 0.55,

  debrisCount: 10,
  debrisSpeed: 3, // Velocidad horizontal máxima, en múltiplos del radio por segundo
  debrisGravity: 7, // Gravedad de los escombros, en múltiplos del radio por segundo al cuadrado
  debrisLife: 2.4,
  debrisColor: "#2b1a0f",

  smokePuffs: 10, // Esferas apiladas que forman la columna (como el humo del cañón)
  smokeStagger: 0.12, // Segundos entre una esfera y la siguiente
  smokePuffLife: 4, // Vida de cada esfera
  smokeRiseSpeed: 1.4, // Subida, en múltiplos del radio por segundo
  smokeDrift: 0.35, // Desvío por el viento, en múltiplos del radio
  smokeColor: "#4a4a4a",
  smokeOpacity: 0.4,
};