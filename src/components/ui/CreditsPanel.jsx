import ExternalLink from "@/components/ui/ExternalLink";
import { CREDITS } from "@/data/portfolio";
import { MODES, useGameStore } from "@/store/useGameStore";
import { useEffect, useRef } from "react";
import "./CreditsPanel.css";
import "./ProjectPanel.css";

// Panel de créditos (HU32): modelos, tipografías e imágenes con su autor, fuente y licencia.
// Se abre desde SidebarMenu y reutiliza el modo PANEL con activePanel "creditos"; Esc lo cierra.
// Reutiliza el aspecto de ProjectPanel (clases pp-*) y, como él, es HTML normal fuera del Canvas.
// Nombres en inglés: ref (referencia), open (abierto), group (grupo), item (elemento)

// Enlace seguro si hay URL; si no la hay (por ejemplo, una obra propia) se muestra solo el texto.
function CreditLink({ url, label }) {
  return url ? <ExternalLink href={url} label={label} /> : <span>{label}</span>;
}

export default function CreditsPanel() {
  const mode = useGameStore((s) => s.mode);
  const activePanel = useGameStore((s) => s.activePanel);
  const backToNavigation = useGameStore((s) => s.backToNavigation);

  const ref = useRef(null);
  const open = mode === MODES.PANEL && activePanel === "creditos";

  // Al abrirse, el foco pasa al contenedor para que las flechas desplacen el texto y los lectores de pantalla lo anuncien.
  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <div className="pp-backdrop">
      <section
        ref={ref}
        className="pp-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cp-title"
        tabIndex={-1}
      >
        <h2 id="cp-title">Créditos</h2>
        <p>
          Modelos, tipografías e imágenes que hacen posible este portafolio.
        </p>

        {CREDITS.map((group) => (
          <div key={group.group}>
            <h3>{group.group}</h3>
            <ul className="pp-list">
              {group.items.map((item) => (
                <li key={item.file} className="pp-card">
                  <h4>{item.title}</h4>
                  <p className="cp-row">
                    <strong>Archivo:</strong> <code>{item.file}</code>
                  </p>
                  <p className="cp-row">
                    <strong>{item.sources ? "Autores:" : "Autor:"}</strong>{" "}
                    {item.sources
                      ? item.sources.map((source, index) => (
                          <span key={source.sourceUrl}>
                            {index > 0 && " · "}
                            <CreditLink
                              url={source.authorUrl}
                              label={source.author}
                            />
                          </span>
                        ))
                      : <CreditLink url={item.authorUrl} label={item.author} />}
                  </p>
                  <p className="cp-row">
                    <strong>{item.sources ? "Fuentes base:" : "Fuente:"}</strong>{" "}
                    {item.sources
                      ? item.sources.map((source, index) => (
                          <span key={source.sourceUrl}>
                            {index > 0 && <br />}
                            <CreditLink
                              url={source.sourceUrl}
                              label={source.sourceLabel}
                            />
                          </span>
                        ))
                      : <CreditLink url={item.sourceUrl} label={item.sourceLabel} />}
                  </p>
                  <p className="cp-row">
                    <strong>Licencia:</strong>{" "}
                    <CreditLink url={item.licenseUrl} label={item.license} />
                  </p>
                  {item.changes && (
                    <p className="cp-row">
                      <strong>Modificaciones:</strong> {item.changes}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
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
