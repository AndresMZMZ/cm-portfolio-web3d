// Controles que se muestran en el panel "Antes de zarpar" (HU02), uno por pestaña.
// Mantén esta lista alineada con config/keyboardMap.js.
// Nombres en inglés (puedes renombrarlos a tu gusto): NAVIGATION_CONTROLS (controles de navegación),
// COMBAT_CONTROLS (controles de combate), keys (teclas), action (acción), soon (próximamente).

export const NAVIGATION_CONTROLS = [
  { keys: ['↑', '↓'], action: 'Avanzar y retroceder' },
  { keys: ['←', '→'], action: 'Girar el barco' },
  { keys: ['Enter', 'F'], action: 'Ver isla al acercarse' },
  { keys: ['M'], action: 'Carta de navegación (Mapa)' },
  { keys: ['G'], action: 'Usar catalejo (Esc o G para salir)' },
  { keys: ['N'], action: 'Silenciar o activar audio' },
  { keys: ['C'], action: 'Activar o desactivar clima' },
  { keys: ['Esc'], action: 'Cerrar panel o volver a navegar' },
]

// HU13: controles del modo cañones.
export const COMBAT_CONTROLS = [
  { keys: ['Q', 'E'], action: 'Cañones laterales (babor / estribor)' },
  { keys: ['R'], action: 'Cañones de popa' },
  { keys: ['W', 'S'], action: 'Subir o bajar la mira' },
  { keys: ['A', 'D'], action: 'Girar la mira lateralmente' },
  { keys: ['Espacio'], action: 'Disparar cañones' },
]
