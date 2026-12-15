// src/config/volcano.js
// Isla Volcán decorativa (HU21): sin panel, sin aviso de cercanía y sin ícono de ruta; solo colisión sólida.
// Puedes renombrar estas constantes y campos a tu gusto.
export const VOLCANO = {
  id: "volcan",
  position: [0, 0, 0], // Centro del océano: [X, Y, Z]
  rotationY: 0,
  modelY: -69,
  modelScale: 950, // El .glb mide ~2,15 u. de ancho: queda de ~2046 u.
  avoidRadius: 1100, // Evita que la ruta del barco enemigo atraviese el volcán.
  // La cruz y el cuadrado inscrito cubren la costa, con espacio para acercarse (radio ~840).
  colliders: [
    {
      label: "volcan-ancho",
      left: -840,
      right: 990,
      back: -480,
      front: 180,
      bottom: -75,
      top: 35,
    },
    {
      label: "volcan-largo",
      left: -760,
      right: 765,
      back: -780,
      front: 797,
      bottom: -75,
      top: 35,
    },
    {
      label: "volcan-diagonal",
      left: -494,
      right: 450,
      back: -494,
      front: 494,
      bottom: -75,
      top: 35,
    },
  ],
};
