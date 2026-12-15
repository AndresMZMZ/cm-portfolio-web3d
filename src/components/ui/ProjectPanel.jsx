import ExternalLink from "@/components/ui/ExternalLink";
import { ISLANDS } from "@/config/islands";
import { PRACTICES, REPOS } from "@/data/portfolio";
import { MODES, useGameStore } from "@/store/useGameStore";
import { useEffect, useRef } from "react";
import "./ProjectPanel.css";
import { CloseIcon, HelmIcon } from "./SettingsIcons";
import "./SettingsPanel.css";

export default function ProjectPanel() {
  const mode = useGameStore((s) => s.mode);
  const activePanel = useGameStore((s) => s.activePanel);
  const backToNavigation = useGameStore((s) => s.backToNavigation);

  const ref = useRef(null);
  const open = mode === MODES.PANEL && activePanel === "proyectos";

  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);

  if (!open) return null;

  const island = ISLANDS.find((i) => i.id === activePanel);

  return (
    <div className="sp-backdrop">
      <section
        ref={ref}
        className="sp-panel pp-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pp-title"
        tabIndex={-1}
      >
        <button
          type="button"
          className="sp-close pp-modal-close"
          aria-label="Cerrar y seguir navegando"
          onClick={backToNavigation}
        >
          <CloseIcon />
        </button>

        <header className="sp-header ip-header pp-header">
          <p className="ip-eyebrow">ISLA DE PROYECTOS · PARADA 1</p>
          <h2 id="pp-title">{island?.name ?? "Proyectos"}</h2>
          <p className="sp-subtitle">
            Prácticas académicas y proyectos de desarrollo
          </p>
          <div className="ip-ornament" aria-hidden="true">
            <HelmIcon />
          </div>
        </header>

        <div className="sp-body pp-body">
          <section>
            <h3 className="sp-section-title">Proyectos y prácticas</h3>
            <p className="pp-description">
              Prácticas del curso organizadas por semana.
            </p>

            <ul className="pp-list">
              {PRACTICES.map((p) => (
                <li key={p.week} className="pp-card pp-project-card">
                  <span className="pp-week">Semana {p.week}</span>
                  <h4>{p.title}</h4>
                  <p>{p.description}</p>
                  <ExternalLink href={p.url} label="Ver práctica" />
                </li>
              ))}
            </ul>
          </section>

          <section className="pp-repositories">
            <h3 className="sp-section-title">Repositorios destacados</h3>

            <ul className="pp-list">
              {REPOS.map((r) => (
                <li key={r.title} className="pp-card pp-project-card">
                  <h4>{r.title}</h4>
                  <p>{r.description}</p>
                  <ExternalLink href={r.url} label="Ver en GitHub" />
                </li>
              ))}
            </ul>
          </section>
        </div>

        <footer className="sp-footer ip-footer pp-footer">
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
