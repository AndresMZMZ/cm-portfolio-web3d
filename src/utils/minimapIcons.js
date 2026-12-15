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

// Remolino cartográfico: brazos curvos radiales que giran y convergen al núcleo.
function vortex(ctx, size, color) {
  const s = size
  const arms = () => {
    const armCount = 10
    ctx.beginPath()
    for (let i = 0; i < armCount; i++) {
      const angle = (i / armCount) * Math.PI * 2
      const point = (radius, turn) => [
        Math.cos(angle + turn) * radius * s,
        Math.sin(angle + turn) * radius * s,
      ]
      const start = point(0.48, 0)
      const control1 = point(0.4, 0.35)
      const control2 = point(0.18, 1.0)
      const end = point(0.045, 1.35)
      ctx.moveTo(...start)
      ctx.bezierCurveTo(
        ...control1,
        ...control2,
        ...end,
      )
    }
    ctx.stroke()
  }
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = outline
  ctx.lineWidth = 0.17 * s
  arms()
  ctx.strokeStyle = color
  ctx.lineWidth = 0.08 * s
  arms()
  ctx.beginPath()
  ctx.arc(0, 0, 0.045 * s, 0, Math.PI * 2)
  paint(ctx, color, size)
}

// Portal: arco luminoso sobre una base, con un destello en el núcleo.
function portal(ctx, size, color) {
  const s = size
  const strokes = () => {
    ctx.beginPath()
    ctx.moveTo(-0.34 * s, 0.3 * s)
    ctx.lineTo(-0.34 * s, -0.08 * s)
    ctx.arc(0, -0.08 * s, 0.34 * s, Math.PI, 0)
    ctx.lineTo(0.34 * s, 0.3 * s)
    ctx.moveTo(-0.45 * s, 0.34 * s)
    ctx.lineTo(0.45 * s, 0.34 * s)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, -0.28 * s)
    ctx.lineTo(0.055 * s, -0.13 * s)
    ctx.lineTo(0.2 * s, -0.08 * s)
    ctx.lineTo(0.055 * s, -0.025 * s)
    ctx.lineTo(0, 0.12 * s)
    ctx.lineTo(-0.055 * s, -0.025 * s)
    ctx.lineTo(-0.2 * s, -0.08 * s)
    ctx.lineTo(-0.055 * s, -0.13 * s)
    ctx.closePath()
    ctx.stroke()
  }
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = outline
  ctx.lineWidth = 0.17 * s
  strokes()
  ctx.strokeStyle = color
  ctx.lineWidth = 0.08 * s
  strokes()
  ctx.beginPath()
  ctx.moveTo(-0.42 * s, 0.4 * s)
  ctx.lineTo(0.42 * s, 0.4 * s)
  ctx.lineTo(0.34 * s, 0.5 * s)
  ctx.lineTo(-0.34 * s, 0.5 * s)
  ctx.closePath()
  paint(ctx, color, size)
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

export const MINIMAP_ICONS = {
  ship,
  lighthouse,
  port,
  bridge,
  "mobile-home": mobileHome,
  fortress,
  volcano,
  vortex,
  portal,
  island,
}
// Puente de piedra (Sobre mí - "bridge"): tableros, pilares, arco central y bolardos.
function bridge(ctx, size, color) {
  const s = size
  ctx.beginPath()
  ctx.moveTo(-0.46 * s, -0.05 * s)
  ctx.lineTo(0.46 * s, -0.05 * s)
  ctx.lineTo(0.42 * s, 0.36 * s)
  ctx.lineTo(0.24 * s, 0.36 * s)
  ctx.quadraticCurveTo(0, 0.02 * s, -0.24 * s, 0.36 * s)
  ctx.lineTo(-0.42 * s, 0.36 * s)
  ctx.closePath()
  paint(ctx, color, size)
  // Postes superiores del puente
  ctx.beginPath()
  ctx.rect(-0.36 * s, -0.22 * s, 0.1 * s, 0.17 * s)
  ctx.rect(0.26 * s, -0.22 * s, 0.1 * s, 0.17 * s)
  paint(ctx, color, size)
}

// Casa móvil sobre engranaje (Habilidades - "mobile-home"): techo pagodado, cabina y rueda inferior.
function mobileHome(ctx, size, color) {
  const s = size
  // Techo curvo
  ctx.beginPath()
  ctx.moveTo(-0.46 * s, -0.1 * s)
  ctx.quadraticCurveTo(-0.18 * s, -0.22 * s, 0, -0.44 * s)
  ctx.quadraticCurveTo(0.18 * s, -0.22 * s, 0.46 * s, -0.1 * s)
  ctx.closePath()
  paint(ctx, color, size)
  // Cuerpo de la cabina
  ctx.beginPath()
  ctx.rect(-0.3 * s, -0.1 * s, 0.6 * s, 0.28 * s)
  paint(ctx, color, size)
  // Rueda mecánica inferior
  ctx.beginPath()
  ctx.arc(0, 0.34 * s, 0.15 * s, 0, Math.PI * 2)
  paint(ctx, color, size)
}

// Fortaleza con almenas (Experiencia - "fortress"): muralla almenada y portón central.
function fortress(ctx, size, color) {
  const s = size
  ctx.beginPath()
  ctx.moveTo(-0.42 * s, 0.42 * s)
  ctx.lineTo(-0.42 * s, -0.32 * s)
  ctx.lineTo(-0.24 * s, -0.32 * s)
  ctx.lineTo(-0.24 * s, -0.16 * s)
  ctx.lineTo(-0.08 * s, -0.16 * s)
  ctx.lineTo(-0.08 * s, -0.32 * s)
  ctx.lineTo(0.08 * s, -0.32 * s)
  ctx.lineTo(0.08 * s, -0.16 * s)
  ctx.lineTo(0.24 * s, -0.16 * s)
  ctx.lineTo(0.24 * s, -0.32 * s)
  ctx.lineTo(0.42 * s, -0.32 * s)
  ctx.lineTo(0.42 * s, 0.42 * s)
  ctx.lineTo(0.12 * s, 0.42 * s)
  ctx.arc(0, 0.42 * s, 0.12 * s, 0, Math.PI, true)
  ctx.closePath()
  paint(ctx, color, size)
}

// Volcán (La Fragua del Océano - "volcano"): cono volcánico, cráter de lava y columna de humo.
function volcano(ctx, size, color) {
  const s = size
  // Humo sobre el cráter
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(1.2, s * 0.06)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-0.06 * s, -0.26 * s)
  ctx.quadraticCurveTo(-0.14 * s, -0.38 * s, -0.02 * s, -0.48 * s)
  ctx.moveTo(0.06 * s, -0.26 * s)
  ctx.quadraticCurveTo(0.16 * s, -0.36 * s, 0.06 * s, -0.46 * s)
  ctx.stroke()
  // Cono del volcán con cráter en V
  ctx.beginPath()
  ctx.moveTo(-0.48 * s, 0.42 * s)
  ctx.lineTo(-0.16 * s, -0.18 * s)
  ctx.lineTo(0, -0.06 * s)
  ctx.lineTo(0.16 * s, -0.18 * s)
  ctx.lineTo(0.48 * s, 0.42 * s)
  ctx.closePath()
  paint(ctx, color, size)
}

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