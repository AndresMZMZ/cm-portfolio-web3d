import { INFO_PANELS } from "@/config/infoPanels";
import { ISLANDS } from "@/config/islands";
import { MODES, useGameStore } from "@/store/useGameStore";
import { useEffect, useRef } from "react";
import "./IslandInfoPanel.css";
import "./ProjectPanel.css";
import {
  BallIcon,
  CapIcon,
  CloseIcon,
  DnaIcon,
  GlobeIcon,
  HelmIcon,
  ServerIcon,
  ShieldIcon,
} from "./SettingsIcons";
import "./SettingsPanel.css";

// Panel genérico de las islas informativas (Sobre mí, Habilidades, Experiencia).
// Lee el contenido de INFO_PANELS según activePanel y reutiliza las clases pp-* de ProjectPanel.
// Clave de ícono (campo icon de los datos) a componente. Nombres en inglés (puedes renombrarlos a tu gusto).
const CHIP_ICONS = {
  ball: BallIcon,
  globe: GlobeIcon,
  shield: ShieldIcon,
  server: ServerIcon,
  dna: DnaIcon,
};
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

  const title = config.title ?? island?.name ?? config.fallbackTitle;

  return (
    <div className="sp-backdrop">
      <section
        ref={ref}
        className="sp-panel ip-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ip-title"
        tabIndex={-1}
      >
        <button
          type="button"
          className="sp-close"
          aria-label="Cerrar y seguir navegando"
          onClick={backToNavigation}
        >
          <CloseIcon />
        </button>

        <header className="sp-header ip-header">
          {config.eyebrow && <p className="ip-eyebrow">{config.eyebrow}</p>}
          <h2 id="ip-title">{title}</h2>
          <div className="ip-ornament" aria-hidden="true">
            <HelmIcon />
          </div>
        </header>

        <div className="sp-body ip-body">
          {config.sections.map((section, index) => (
            <InfoSection key={section.heading ?? index} section={section} />
          ))}
        </div>

        <footer className="sp-footer ip-footer">
          <p className="ip-hint">
            Presiona <kbd>ESC</kbd> o haz clic en Sigue Navegando
          </p>
          <button type="button" className="sp-start" onClick={backToNavigation}>
            <HelmIcon />
            <span>Sigue navegando</span>
          </button>
        </footer>
      </section>
    </div>
  );
}

// Dibuja una sección según su tipo. Para un tipo nuevo, agrega otro case.
function InfoSection({ section }) {
  switch (section.kind) {
    case "profile":
      return (
        <div className="ip-profile">
          <h3 className="ip-profile-name">{section.name}</h3>
          <p className="ip-badge">
            <CapIcon />
            <span>{section.badge}</span>
          </p>
          <p className="ip-profile-text">{section.summary}</p>
        </div>
      );
    case "chips":
      return (
        <>
          {section.heading && (
            <h3 className="sp-section-title">{section.heading}</h3>
          )}
          <ul className="ip-chips">
            {section.items.map(({ label, icon }) => {
              const ChipIcon = CHIP_ICONS[icon];
              return (
                <li key={label} className="ip-chip">
                  {ChipIcon && <ChipIcon />}
                  <span>{label}</span>
                </li>
              );
            })}
          </ul>
        </>
      );
    case "text":
      return (
        <>
          {section.heading && (
            <h3 className="sp-section-title">{section.heading}</h3>
          )}
          {section.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </>
      );
    case "tags":
      return (
        <>
          {section.heading && (
            <h3 className="sp-section-title">{section.heading}</h3>
          )}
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
          {section.heading && (
            <h3 className="sp-section-title">{section.heading}</h3>
          )}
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
          <h3 className="sp-section-title">{group.title}</h3>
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
