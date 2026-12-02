import { create } from "zustand";

// Si el sistema del visitante pide reducir el movimiento, el clima (lluvia, rayos, viento) empieza desactivado.
// Si en tu equipo no ves clima, revisa esa opción del sistema o actívalo en el panel de configuración.
const prefersReducedMotion =
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Preferencias del visitante sobre el mundo (HU20). El estado que cambia en cada frame NO va aquí, sino en utils/worldState.js.
// Nombres en inglés: cycleMode (modo del ciclo): "auto" = ciclo continuo, "day" = día fijo, "night" = noche fija.
export const useWorldStore = create((set) => ({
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
}));