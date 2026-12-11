import { create } from 'zustand'
import { useShipDamageStore } from '@/store/useShipDamageStore'
// MODOS DEL JUEGO (Máquina de estados):
// Object.freeze bloquea este objeto para que ningún otro script pueda modificar o alterar 
export const MODES = Object.freeze({
  INTRO: 'intro',           // Fase inicial: pantalla de carga activa y controles del barco congelados.
  SETTINGS: 'settings',     // Fase de configuración (HU02): panel con audio e instrucciones antes de navegar.
  NAVIGATION: 'navigation', // Fase de exploración: el barco tiene el timón libre y navega por el océano.
  COMBAT: 'combat',         // Fase de acción: cañones laterales desplegados y listos para apuntar.
  PANEL: 'panel',           // Fase de portafolio: se detiene el barco para leer los proyectos de una isla.
})
// ALMACÉN GLOBAL DE ESTADOS (Zustand Store):
// El docente usa Zustand solo de forma indirecta (lo trae KeyboardControls),
// pero creamos un store propio porque centraliza los modos del juego en un único lugar.
export const useGameStore = create((set) => ({
  
  // ESTADOS INICIALES:
  mode: MODES.INTRO,     // El juego arranca obligatoriamente en la pantalla de carga (INTRO).
  activePanel: null,     // Toma el ID string de la isla cuyo portafolio se está leyendo (ej: 'proyectos').
  nearIsland: null,      // Almacena el ID de la isla si el barco está en su radio de choque, o null si está en alta mar.
  combatSide: null,      // Batería activa (HU13): 'left', 'right', 'stern' o null si no hay combate.
  outOfBounds: false,    // Bandera booleana (true/false) indica si el barco entró en la franja límite del océano (HU09).
  isTeleporting: false,
  isTeleportFading: false,
  mapTravelRequest: null,
  spyglassActive: false, // catalejo activo (HU17)
  audioEnabled: true,    // Audio activado (activado = enabled): lo elige el visitante en el panel de HU02 y lo usará HU03 (puedes renombrarla a tu gusto).
  masterVolume: 0.7,
  
  // ACCIÓN: Registrar cercanía con una isla
  // Se invocada constantemente por el bucle del barco (Ship.jsx) para mostrar u ocultar el botón flotante en HTML.
  setNearIsland: (id) => set({ nearIsland: id }),
  // ACCIÓN: Activar o desactivar la alerta de límite del mundo (HU09)
  // Invocada por los sensores de WorldBounds.jsx para que BoundaryWarning.jsx muestre el cartel "Regresa al mar abierto".
  setOutOfBounds: (value) => set({ outOfBounds: value }),
  setTeleporting: (value) => set({ isTeleporting: value }),
  setTeleportFading: (value) => set({ isTeleportFading: value }),
  clearMapTravelRequest: () => set({ mapTravelRequest: null }),
  requestMapTravel: (destinationId) =>
    set((s) =>
      typeof destinationId === 'string' &&
      destinationId.length > 0 &&
      s.mode === MODES.PANEL &&
      s.activePanel === 'mapa' &&
      !s.isTeleporting &&
      !s.isTeleportFading &&
      !useShipDamageStore.getState().isSunk
        ? {
            mode: MODES.NAVIGATION,
            activePanel: null,
            combatSide: null,
            nearIsland: null,
            isTeleporting: true,
            mapTravelRequest: destinationId,
          }
        : s,
    ),

  // ACCIÓN: Pasar de la pantalla de carga al panel de configuración (Botón INICIAR de la pantalla de carga)
  // Regla estricta: Solo cambia el modo a CONFIGURACIÓN (SETTINGS) si el jugador se encuentra actualmente en la fase INTRO.
  startGame: () => set((s) => (s.mode === MODES.INTRO ? { mode: MODES.SETTINGS } : s)),
 // ACCIÓN: Elegir si el audio está activado o no (interruptor del panel de HU02)
  SET_AUDIO_ENABLED: (value) => set({ audioEnabled: value }),
  toggleAudio: () => set((state) => ({ audioEnabled: !state.audioEnabled })),
  setMasterVolume: (volume) => {
    if (!Number.isFinite(volume)) {
      throw new TypeError("El volumen maestro debe ser un número.");
    }
    set({ masterVolume: Math.min(1, Math.max(0, volume)) });
  },
  // ACCIÓN: Confirmar el panel de configuración (botón Empezar del panel de HU02)
  // Regla estricta: Solo pasa a NAVEGACIÓN si el jugador está en la fase SETTINGS.
  confirmSettings: () =>
    set((s) => (s.mode === MODES.SETTINGS ? { mode: MODES.NAVIGATION } : s)),

  // ACCIÓN: Activa el modo combate o cambia de flanco (Q: babor, E: estribor). Solo disponible desde navegación en mar abierto o ya en combate.
  startCombat: (side) =>
    set((s) =>
      !useShipDamageStore.getState().isSunk &&
      !s.isTeleporting &&
      (s.mode === MODES.NAVIGATION || s.mode === MODES.COMBAT)
        ? { mode: MODES.COMBAT, combatSide: side }
        : s,
    ),

  // ACCIÓN: Desplegar el portafolio de una isla (Teclas Enter / F o clic en el botón)
  // Cambia el modo a PANEL e inyecta el ID correspondiente para saber qué lista de proyectos renderizar en el HTML.
  openPanel: (id) =>
    set((s) =>
      s.isTeleporting ? s : { mode: MODES.PANEL, activePanel: id },
    ),

  // ACCIÓN: Salir de menús o combate (Tecla Esc o botón "Sigue Navegando")
  // Regla estricta: Si el jugador presiona Esc estando todavía en la pantalla de carga (INTRO), el estado se ignora (s)
  // para evitar que se salte la carga. En cualquier otro modo, devuelve al barco a NAVEGACIÓN y limpia el panel activo.
  backToNavigation: () =>
    set((s) =>
      s.mode === MODES.INTRO || s.mode === MODES.SETTINGS
        ? s
        : { mode: MODES.NAVIGATION, activePanel: null, combatSide: null, spyglassActive: false },// Esc también cierra el catalejo
    ),
    
  // ACCIÓN: Abrir o cerrar el mapa del mundo con la tecla M (HU12). Reutiliza el modo PANEL con activePanel "mapa".
  // Solo se abre navegando, sin teletransporte en curso y con el barco a flote; con el mapa abierto, M lo cierra.
  toggleMap: () =>
    set((s) => {
      if (s.mode === MODES.PANEL && s.activePanel === 'mapa') {
        return { mode: MODES.NAVIGATION, activePanel: null, combatSide: null }
      }
      if (
        s.mode !== MODES.NAVIGATION ||
        s.isTeleporting ||
        useShipDamageStore.getState().isSunk
      ) {
        return s
      }
      return { mode: MODES.PANEL, activePanel: 'mapa' }
    }),

  // ACCIÓN: Alternar el catalejo con la tecla G (HU17). Solo se activa navegando, sin teletransporte y con el barco a flote.
  toggleSpyglass: () =>
    set((s) =>
      s.spyglassActive
        ? { spyglassActive: false }
        : s.mode === MODES.NAVIGATION &&
            !s.isTeleporting &&
            !useShipDamageStore.getState().isSunk
          ? { spyglassActive: true }
          : s,
    ),
  setSpyglassActive: (value) => set({ spyglassActive: Boolean(value) }),
}))