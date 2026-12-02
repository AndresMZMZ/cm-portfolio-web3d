// Minimapa circular (HU11). Valores ajustables en un solo lugar.
// Nombres en inglés: MINIMAP (minimapa), size (tamaño), pad (margen interno), margin (separación de la pantalla),
// viewRadius (radio visible), maxDpr (máximo de píxeles por píxel CSS), gridStep (paso de la cuadrícula),
// iconSize (tamaño de los íconos), colors (colores).
export const MINIMAP = {
  size: 180, // Diámetro del círculo del minimapa, en píxeles CSS
  pad: 12, // Espacio extra alrededor del círculo para el aro y la "N" (el canvas mide size + 2 * pad)
  margin: 16, // Separación entre el círculo y las esquinas de la pantalla
  viewRadius: 1500, // Unidades del mundo que se ven desde el centro hasta el borde (radio del radar)
  revealRadius: 950, // Radio alrededor del barco donde se despeja la niebla de guerra al navegar
  fogResolution: 512, // Resolución interna de la textura de niebla (512x512 px)
  fogEnabled: true, // Cambia a false si decides ocultar la niebla y dejar todo visible
  maxDpr: 2, // Límite de resolución en pantallas HiDPI, para no gastar GPU de más (mismo criterio que HU30)
  gridStep: 500, // Cada cuántas unidades del mundo se dibuja una línea de la cuadrícula
  contactIcon: 'ship', // Ícono por defecto de embarcaciones externas
  iconSize: { island: 24, ship: 16, contact: 16 }, // Tamaño de los íconos en píxeles CSS
  colors: {
    seaCenter: '#14506b', // Azul del mar en el centro del radar
    seaEdge: '#0b2e42', // Azul más oscuro hacia el borde
    grid: 'rgba(210, 230, 240, 0.14)', // Líneas de la cuadrícula
    ring: '#d4af37', // Aro dorado, el mismo dorado del resto de la interfaz
    ringShadow: 'rgba(0, 0, 0, 0.55)', // Sombra bajo el aro
    icon: '#f4ead0', // Relleno de los íconos de las islas
    outline: '#0b1522', // Contorno oscuro de los íconos, para que se lean sobre el mar
    ship: '#ffffff', // Ícono del barco del jugador
    north: '#d4af37', // Fondo del marcador "N"
    northText: '#0b1522', // Letra "N"
    fog: 'rgba(6, 13, 24, 0.86)', // Color oscuro de las zonas aún no exploradas
    contact: '#42d9ff', // Color por defecto de contactos externos
    enemy: '#ef4444', // Color para embarcaciones enemigas
  },
}