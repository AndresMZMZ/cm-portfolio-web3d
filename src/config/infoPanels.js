// src/config/infoPanels.js
// Registro de paneles informativos (HU52 y HU48). La clave es el id de la isla.
// Para sumar una isla informativa: agrega una entrada aquí y registra la isla en islands.js.
// Puedes renombrar estas constantes y campos a tu gusto.
import { ABOUT, EXPERIENCE, SKILL_MODULES } from "@/data/portfolio";

export const INFO_PANELS = {
  "sobre-mi": {
    fallbackTitle: "Sobre mí",
    eyebrow: "ISLA SOBRE MÍ · PARADA 1", // eyebrow (texto superior pequeño)
    title: "El Hogar de mi Historia", // si falta, se usa el nombre de la isla
    sections: [
      {
        kind: "profile",
        name: ABOUT.name,
        badge: ABOUT.badge,
        summary: ABOUT.summary,
      },
      { kind: "chips", heading: "Intereses", items: ABOUT.interests },
    ],
  },
  habilidades: {
    fallbackTitle: "Habilidades",
    sections: [{ kind: "groups", groups: SKILL_MODULES }],
  },
  experiencia: {
    fallbackTitle: "Experiencia",
    sections: [
      {
        kind: "cards",
        heading: "Trayectoria académica y profesional",
        cards: EXPERIENCE,
      },
    ],
  },
};
