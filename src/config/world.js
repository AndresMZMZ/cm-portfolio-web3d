// Límites navegables del mundo (HU09 / WorldBounds.jsx): radio 11000, alineado con el mapa de 22000 unidades.
export const WORLD = {
  // Rango horizontal de referencia para el centro y radio del límite circular.
  bounds: {
    left: -11000, // Borde izquierdo (-X)
    right: 11000, // Borde derecho (+X)
    back: -11000, // Borde inferior del mapa (-Z)
    front: 11000, // Borde superior del mapa (+Z)
    bottom: -35,   // Borde inferior (-Y, profundidad del muro bajo el agua)
    top: 45,       // Borde superior (+Y, altura del muro sobre el agua)
  },
  wallHalfThickness: 50, // Mitad del grosor del muro; evita que el barco lo atraviese
  warningDistance: 300, // Distancia antes de tocar cada muro donde se activa la alerta HTML (BoundaryWarning)
};

export const WORLD_BARRIER = {
  height: 550,
  activationDistance: 850,
  baseColor: "#13d6b3",
  veinColor: "#f34bcf",
  opacity: 0.48,
  flowSpeed: 0.55,
  impactRadius: 320,
  impactDuration: 2.4,
  impactCooldown: 0.65,
};