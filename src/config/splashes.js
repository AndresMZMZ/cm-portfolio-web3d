// Salpicadura de una bala que cae al mar (HU16). Puedes renombrar estas constantes a tu gusto.
// Nombres en inglés: SPLASHES (salpicaduras), crown (corona), jet (chorro central), cavity (cavidad de aire),
// ring (anillo de onda), droplet (gota), maxActive (máximo activas).
export const SPLASHES = {
  maxActive: 8, // Salpicaduras simultáneas; si se supera, se retira la más antigua
  duration: 2.6, // Segundos totales (lo marca el último anillo)

  cavityDuration: 0.45, // La cavidad se abre y se cierra rápido
  cavityRadius: 6,
  cavityColor: "#06222e",
  cavityOpacity: 0.55,

  crownDuration: 0.9,
  crownHeight: 16,
  crownRadius: 7,
  crownColor: "#e8f6ff",
  crownOpacity: 0.7,

  jetDelay: 0.08, // El chorro central sube un instante después del impacto
  jetDuration: 0.7,
  jetHeight: 24,
  jetRadius: 2.2,

  dropletCount: 10,
  dropletSpeed: 22, // Unidades por segundo
  dropletGravity: 60,
  dropletLife: 1.1,
  dropletSize: 0.9,
  dropletColor: "#f4fbff",

  ringCount: 4, // Anillos concentricos
  ringDelay: 0.2, // Segundos entre un anillo y el siguiente
  ringDuration: 1.8,
  ringStartRadius: 4,
  ringEndRadius: 46,
  ringColor: "#dff6ff",
  ringOpacity: 0.5,
};