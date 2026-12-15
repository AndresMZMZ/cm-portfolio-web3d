// CONFIGURACIÓN FÍSICA DE NAVEGACIÓN Y COLISIONES DEL BARCO
export const SHIP = {
  speed: 300,          // Velocidad de movimiento del barco al avanzar o retroceder
  turnSpeed: 1.5,     // Velocidad de giro del barco (qué tan rápido rota sobre su eje)
  spawnHeading: (3 * Math.PI) / 4, // 135°: apunta hacia X-/Z+, rumbo inicial hacia la isla Sobre mí.
  waterline: 5,     // Altura de flotación del barco (qué tan hundido o elevado está respecto al agua)

  // Bordes del colisionador del casco (CuboidCollider en Ship.jsx), relativos al centro del barco.
  colliders: [
    {
      label: 'casco',
      left: -18,   // borde izquierdo (-X, babor)
      right: 18,   // borde derecho (+X, estribor)
      back: -58,   // borde delantero hacia donde avanza (-Z, proa)
      front: 79,   // borde trasero (+Z, popa); extendido para cubrir bien la popa
      bottom: -12, // borde inferior (-Y, quilla bajo el agua)
      top: 22,     // borde superior (+Y, cubierta)
    },
  ],

// Vaivén del barco combinado con el oleaje (HU08). Súbelos para un balanceo más visible.
  swayHeave: 1.0, // subida y bajada vertical
  swayPitch: 0.09, // cabeceo adelante/atrás
  swayRoll: 0.18, // balanceo lateral izquierda/derecha
}
// Inicio del recorrido en el cuadrante inferior izquierdo X-/Z-, dentro de la barrera.
export const SHIP_SPAWN_POSITION = [-4200, 0, -7800];
export const SHIP_SPAWN_HEADING = SHIP.spawnHeading;