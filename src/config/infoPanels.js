// src/config/infoPanels.js
// Registro de paneles informativos (HU52 y HU48). La clave es el id de la isla.
// Para sumar una isla informativa: agrega una entrada aquí y registra la isla en islands.js.
// Puedes renombrar estas constantes y campos a tu gusto.
import { ABOUT, EXPERIENCE, SKILL_MODULES } from "@/data/portfolio";

export const INFO_PANELS = {
  "sobre-mi": {
    fallbackTitle: "Sobre mí",
    sections: [
      { kind: "text", heading: ABOUT.name, paragraphs: [ABOUT.intro, ABOUT.focus] },
      { kind: "tags", heading: "Intereses", items: ABOUT.interests },
    ],
  },
  habilidades: {
    fallbackTitle: "Habilidades",
    sections: [{ kind: "groups", groups: SKILL_MODULES }],
  },
  experiencia: {
    fallbackTitle: "Experiencia",
    sections: [{ kind: "cards", heading: "Trayectoria académica y profesional", cards: EXPERIENCE }],
  },
};