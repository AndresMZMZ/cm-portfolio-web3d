import { INFO_PANELS } from "@/config/infoPanels";
import { ISLANDS } from "@/config/islands";
import { MODES, useGameStore } from "@/store/useGameStore";
import { useEffect, useRef } from "react";
import "./ProjectPanel.css";

// Panel genérico de las islas informativas (Sobre mí, Habilidades, Experiencia).
// Lee el contenido de INFO_PANELS según activePanel y reutiliza las clases pp-* de ProjectPanel.
// section (sección), kind (tipo), heading (encabezado), paragraphs (párrafos), items (elementos), cards (tarjetas), groups (grupos).
export default function IslandInfoPanel() {
  const mode = useGameStore((s) => s.mode);
  const activePanel = useGameStore((s) => s.activePanel);
  const backToNavigation = useGameStore((s) => s.backToNavigation);

  const ref = useRef(null);
  const config = INFO_PANELS[activePanel];
  const open = mode === MODES.PANEL && Boolean(config);

  // Al abrirse, el foco pasa al contenedor para que las flechas desplacen el texto y los lectores de pantalla lo anuncien.
  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);

  if (!open) return null;

  const island = ISLANDS.find((i) => i.id === activePanel);

  return (
    <div className="pp-backdrop">
      <section
        ref={ref}
        className="pp-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ip-title"
        tabIndex={-1}
      >
        <h2 id="ip-title">{island?.name ?? config.fallbackTitle}</h2>

        {config.sections.map((section, index) => (
          <InfoSection key={section.heading ?? index} section={section} />
        ))}

        <footer className="pp-footer">
          <p className="pp-hint">Presiona ESC o haz clic en Sigue Navegando</p>
          <button type="button" className="pp-close" onClick={backToNavigation}>
            Sigue Navegando
          </button>
        </footer>
      </section>
    </div>
  );
}

// Dibuja una sección según su tipo. Para un tipo nuevo, agrega otro case.
function InfoSection({ section }) {
  switch (section.kind) {
    case "text":
      return (
        <>
          {section.heading && <h3>{section.heading}</h3>}
          {section.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </>
      );
    case "tags":
      return (
        <>
          {section.heading && <h3>{section.heading}</h3>}
          <ul className="pp-roles">
            {section.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </>
      );
    case "cards":
      return (
        <>
          {section.heading && <h3>{section.heading}</h3>}
          <ul className="pp-list">
            {section.cards.map((card) => (
              <li key={card.id} className="pp-card">
                <h4>{card.title}</h4>
                <p>
                  {card.place}
                  {card.city ? ` · ${card.city}` : ""}
                  {card.detail ? ` · ${card.detail}` : ""}
                </p>
                {card.tools?.length > 0 && (
                  <ul className="pp-roles">
                    {card.tools.map((tool) => (
                      <li key={tool}>{tool}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </>
      );
    case "groups":
      return section.groups.map((group) => (
        <div key={group.id}>
          <h3>{group.title}</h3>
          <ul className="pp-roles">
            {group.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ));
    default:
      return null;
  }
}