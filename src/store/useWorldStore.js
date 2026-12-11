import { ISLANDS } from "@/config/islands";
import { create } from "zustand";

// Si el sistema del visitante pide reducir el movimiento, el clima (lluvia, rayos, viento) empieza desactivado.
// Si en tu equipo no ves clima, revisa esa opción del sistema o actívalo en el panel de configuración.
const prefersReducedMotion =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Clave de localStorage (almacenamiento local del navegador) para recordar las islas visitadas (HU37).
// Puedes renombrar estas constantes y funciones a tu gusto.
// Nombres en inglés: VISITED_STORAGE_KEY (clave de islas visitadas), loadVisitedIslands (cargar islas visitadas),
// saveVisitedIslands (guardar islas visitadas), visitedIslands (islas visitadas), achievement (logro),
// visitIsland (visitar isla), clearAchievement (limpiar logro), count (cantidad), stamp (marca de tiempo).
const VISITED_STORAGE_KEY = "cm-portfolio:visited-islands";

// localStorage puede estar bloqueado, vacío o alterado por el visitante desde las herramientas del navegador.
// Por eso va en try/catch y solo se aceptan IDs de texto que existan en ISLANDS (validar datos no confiables, OWASP).
function loadVisitedIslands() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(VISITED_STORAGE_KEY));
    if (!Array.isArray(stored)) return [];
    const knownIds = new Set(ISLANDS.map((island) => island.id));
    return [
      ...new Set(
        stored.filter((id) => typeof id === "string" && knownIds.has(id)),
      ),
    ];
  } catch {
    return [];
  }
}

function saveVisitedIslands(ids) {
  try {
    window.localStorage.setItem(VISITED_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Sin almacenamiento disponible: el avance dura solo mientras la pestaña esté abierta
  }
}

function clearVisitedIslandsStorage() {
  try {
    window.localStorage.removeItem(VISITED_STORAGE_KEY);
  } catch {
    // Sin almacenamiento disponible: el avance solo se limpia en el estado actual
  }
}

// Preferencias del visitante sobre el mundo (HU20). El estado que cambia en cada frame NO va aquí, sino en utils/worldState.js.
// Nombres en inglés: cycleMode (modo del ciclo): "auto" = ciclo continuo, "day" = día fijo, "night" = noche fija.
export const useWorldStore = create((set, get) => ({
  cycleMode: "auto",
  setCycleMode: (cycleMode) => set({ cycleMode }),
  weatherEnabled: !prefersReducedMotion,
  setWeatherEnabled: (weatherEnabled) => set({ weatherEnabled }),
  discoveredIslands: [], // IDs de islas descubiertas por el jugador (HU11)
  discoverIsland: (id) =>
    set((state) =>
      state.discoveredIslands.includes(id)
        ? state
        : { discoveredIslands: [...state.discoveredIslands, id] },
    ),
  visitedIslands: loadVisitedIslands(), // IDs de islas visitadas (HU37); se guardan en localStorage
  achievement: null, // Último aviso pendiente de mostrar: { id, count, stamp }
  explorationResetVersion: 0,
  // Marca una isla como visitada. Si ya estaba (o el ID no existe) no hace nada, así el aviso no se repite.
  visitIsland: (id) => {
    const { visitedIslands } = get();
    if (
      visitedIslands.includes(id) ||
      !ISLANDS.some((island) => island.id === id)
    )
      return;
    const next = [...visitedIslands, id];
    saveVisitedIslands(next);
    set({
      visitedIslands: next,
      achievement: { id, count: next.length, stamp: Date.now() },
    });
  },
  resetExploration: () => {
    clearVisitedIslandsStorage();
    set((state) => ({
      visitedIslands: [],
      achievement: null,
      explorationResetVersion: state.explorationResetVersion + 1,
    }));
  },
  clearAchievement: () => set({ achievement: null }),
}));
