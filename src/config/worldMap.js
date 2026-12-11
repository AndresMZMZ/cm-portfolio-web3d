import { ISLANDS } from "@/config/islands";
import { VORTEX_CONFIG } from "@/config/vortex";

// Mapa del mundo (HU12). Los destinos construidos salen de config/islands.js y config/vortex.js; los que faltan son
// acertijos. Puedes renombrar estas constantes a tu gusto.
// Nombres en inglés: WORLD_MAP (mapa del mundo), extent (semi-ancho del mapa), limitRadius (radio del muro),
// kind (tipo), built (construido), riddle (acertijo), travelable (se puede viajar), icon (ícono).
export const WORLD_MAP = {
  extent: 8600, // El mundo navegable llega a 8000 (config/world.js); el resto es margen del pergamino
  limitRadius: 8000, // Círculo del muro del mundo, dibujado con línea discontinua
};

export const MAP_DESTINATIONS = [
  ...ISLANDS.map((island) => ({
    id: island.id,
    kind: "island",
    built: true,
    travelable: true,
    name: island.name,
    label: island.title,
    description: island.description,
    icon: island.minimapIcon ?? "island",
    x: island.position[0],
    z: island.position[2],
  })),
  {
    id: "vortice",
    kind: "vortex",
    built: true,
    travelable: false,
    name: "El Vórtice",
    label: "EL VÓRTICE",
    description: "Un remolino sin retorno que te lleva al otro lado del mundo. Solo para quien se atreve a explorar.",
    icon: "vortex",
    x: VORTEX_CONFIG.entryXZ[0],
    z: VORTEX_CONFIG.entryXZ[1],
  },
  {
    id: "portal",
    kind: "portal",
    built: true,
    travelable: false,
    name: "Portal de Salida",
    label: "PORTAL DE SALIDA",
    description: "Aquí reaparece quien cruza el vórtice. No hay camino de vuelta.",
    icon: "portal",
    x: VORTEX_CONFIG.portalXZ[0],
    z: VORTEX_CONFIG.portalXZ[1],
  },
  // Destinos que aún faltan: posiciones provisionales; actualízalas (y pasa built a true) cuando existan las islas.
  {
    id: "sobre-mi",
    kind: "island",
    built: false,
    travelable: false,
    name: "Isla de Sobre mí",
    label: "ISLA DE SOBRE MÍ",
    riddle: "Donde el capitán guarda su bitácora, el mar susurra quién escribe la ruta.",
    icon: "mystery",
    x: -3600,
    z: -2600,
  },
  {
    id: "habilidades",
    kind: "island",
    built: false,
    travelable: false,
    name: "Isla de Habilidades",
    label: "ISLA DE HABILIDADES",
    riddle: "Cajas sin dueño flotan a la deriva y cada una guarda una herramienta. ¿Cuántas sabrás nombrar?",
    icon: "mystery",
    x: 3400,
    z: -3600,
  },
  {
    id: "experiencia",
    kind: "island",
    built: false,
    travelable: false,
    name: "Isla de Experiencia",
    label: "ISLA DE EXPERIENCIA",
    riddle: "Tres muelles en fila, cada uno una etapa del viaje. Sigue el rastro del tiempo.",
    icon: "mystery",
    x: -3800,
    z: 2800,
  },
];