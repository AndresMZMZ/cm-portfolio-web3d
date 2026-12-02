import { MINIMAP } from '@/config/minimap'

// Íconos vectoriales del minimapa (HU11), dibujados con el canvas 2D: no usan imágenes, así que no pesan ni necesitan créditos.
// Cada función dibuja centrada en (0, 0) dentro de un cuadrado de lado 'size' y recibe el color de relleno.
// Para sumar un ícono nuevo (por ejemplo un volcán para HU21) basta con agregar una función y registrarla en MINIMAP_ICONS.
// Nombres en inglés: lighthouse (faro), port (puerto, dibujado como ancla), island (isla), ship (barco).
const { outline } = MINIMAP.colors

// Contorna y rellena el trazo actual; el contorno oscuro hace que el ícono se lea sobre el mar claro y el oscuro.
function paint(ctx, color, size) {
  ctx.lineJoin = 'round'
  ctx.lineWidth = Math.max(1.5, size * 0.09)
  ctx.strokeStyle = outline
  ctx.stroke()
  ctx.fillStyle = color
  ctx.fill()
}

// Silueta del barco: apunta hacia arriba (el norte) con rotación 0.
function ship(ctx, size, color) {
  const s = size / 2
  ctx.beginPath()
  ctx.moveTo(0, -s)
  ctx.lineTo(s * 0.65, s * 0.9)
  ctx.lineTo(0, s * 0.5)
  ctx.lineTo(-s * 0.65, s * 0.9)
  ctx.closePath()
  paint(ctx, color, size)
}

// Faro: torre, galería, linterna con techo y dos rayos de luz a cada lado.
function lighthouse(ctx, size, color) {
  const s = size
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(1, s * 0.05)
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(side * 0.18 * s, -0.38 * s)
    ctx.lineTo(side * 0.42 * s, -0.46 * s)
    ctx.moveTo(side * 0.18 * s, -0.34 * s)
    ctx.lineTo(side * 0.42 * s, -0.3 * s)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(-0.2 * s, 0.5 * s)
  ctx.lineTo(0.2 * s, 0.5 * s)
  ctx.lineTo(0.11 * s, -0.18 * s)
  ctx.lineTo(-0.11 * s, -0.18 * s)
  ctx.closePath()
  paint(ctx, color, size)
  ctx.beginPath()
  ctx.rect(-0.18 * s, -0.28 * s, 0.36 * s, 0.1 * s)
  paint(ctx, color, size)
  ctx.beginPath()
  ctx.rect(-0.1 * s, -0.44 * s, 0.2 * s, 0.16 * s)
  paint(ctx, color, size)
  ctx.beginPath()
  ctx.moveTo(-0.15 * s, -0.44 * s)
  ctx.lineTo(0, -0.58 * s)
  ctx.lineTo(0.15 * s, -0.44 * s)
  ctx.closePath()
  paint(ctx, color, size)
}

// Puerto: un ancla (argolla, caña, travesaño y brazos curvos). Se traza dos veces: primero el contorno oscuro y luego el color.
function port(ctx, size, color) {
  const s = size
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const strokes = () => {
    ctx.beginPath()
    ctx.arc(0, -0.38 * s, 0.09 * s, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, -0.29 * s)
    ctx.lineTo(0, 0.4 * s)
    ctx.moveTo(-0.2 * s, -0.16 * s)
    ctx.lineTo(0.2 * s, -0.16 * s)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 0.1 * s, 0.32 * s, 0.15 * Math.PI, 0.85 * Math.PI)
    ctx.stroke()
  }
  ctx.strokeStyle = outline
  ctx.lineWidth = 0.17 * s
  strokes()
  ctx.strokeStyle = color
  ctx.lineWidth = 0.08 * s
  strokes()
}

// Isla genérica: un montículo. Se usa cuando una isla no define su minimapIcon.
function island(ctx, size, color) {
  const s = size
  ctx.beginPath()
  ctx.moveTo(-0.45 * s, 0.3 * s)
  ctx.quadraticCurveTo(-0.2 * s, -0.3 * s, 0, -0.2 * s)
  ctx.quadraticCurveTo(0.25 * s, -0.35 * s, 0.45 * s, 0.3 * s)
  ctx.closePath()
  paint(ctx, color, size)
}

export const MINIMAP_ICONS = { ship, lighthouse, port, island }

// Dibuja el ícono 'key' centrado en (x, y), de lado 'size' y girado 'rotation' radianes (en sentido horario).
// Si la clave no existe se usa la isla genérica.
export function drawMinimapIcon(ctx, key, x, y, size, color = MINIMAP.colors.icon, rotation = 0) {
  const draw = MINIMAP_ICONS[key] ?? MINIMAP_ICONS.island
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rotation)
  draw(ctx, size, color)
  ctx.restore()
}