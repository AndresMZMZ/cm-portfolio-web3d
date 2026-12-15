import ExternalLink from "@/components/ui/ExternalLink";
import { ISLANDS } from "@/config/islands";
import { CONTACT, RESUME, SOCIALS } from "@/data/portfolio";
import { MODES, useGameStore } from "@/store/useGameStore";
import { buildEmail, copyToClipboard } from "@/utils/contact";
import { useEffect, useRef, useState } from "react";
import "./IslandInfoPanel.css";
import "./ProjectPanel.css";
import { CloseIcon, HelmIcon } from "./SettingsIcons";
import "./SettingsPanel.css";

// Modal de Redes y Hoja de Vida
export default function ResumePanel() {
  const mode = useGameStore((s) => s.mode);
  const activePanel = useGameStore((s) => s.activePanel);
  const backToNavigation = useGameStore((s) => s.backToNavigation);

  const ref = useRef(null);
  const [copyFeedback, setCopyFeedback] = useState(null);

  const open = mode === MODES.PANEL && activePanel === "redes";

  const emails = [
    {
      id: "institutional",
      label: "institucional",
      email: buildEmail(CONTACT.institutional),
    },
    {
      id: "personal",
      label: "personal",
      email: buildEmail(CONTACT.personal),
    },
  ].filter((contact) => contact.email);

  const handleCopyEmail = async (email) => {
    const ok = await copyToClipboard(email);
    setCopyFeedback({ email, status: ok ? "ok" : "error" });
  };

  useEffect(() => {
    if (!copyFeedback) return;

    const timer = setTimeout(() => setCopyFeedback(null), 2000);
    return () => clearTimeout(timer);
  }, [copyFeedback]);

  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);

  if (!open) return null;

  const island = ISLANDS.find((i) => i.id === activePanel);

  return (
    <div className="sp-backdrop">
      <section
        ref={ref}
        className="sp-panel ip-panel rp-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rp-title"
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
          <p className="ip-eyebrow">ISLA DE REDES · CONTACTO</p>
          <h2 id="rp-title">{island?.name ?? "Redes y hoja de vida"}</h2>
          <div className="ip-ornament" aria-hidden="true">
            <HelmIcon />
          </div>
        </header>

        <div className="sp-body ip-body rp-body">
          <section>
            <h3 className="sp-section-title">Redes profesionales</h3>

            <ul className="pp-list">
              {SOCIALS.map((social) => (
                <li key={social.id} className="pp-card rp-card">
                  <h4>{social.label}</h4>
                  <p>
                    {social.id === "github"
                      ? "Explora mis repositorios y proyectos de desarrollo."
                      : "Conecta conmigo en mi perfil profesional."}
                  </p>
                  <ExternalLink
                    href={social.url}
                    label={`Abrir ${social.label}`}
                  />
                </li>
              ))}
            </ul>
          </section>

          {emails.length > 0 && (
            <section>
              <h3 className="sp-section-title">Correo electrónico</h3>

              <div className="rp-email-actions">
                {emails.map(({ id, label, email }) => (
                  <button
                    key={id}
                    type="button"
                    className="rp-copy-button"
                    onClick={() => handleCopyEmail(email)}
                  >
                    {copyFeedback?.email === email
                      ? copyFeedback.status === "ok"
                        ? "✓ Correo copiado"
                        : "No se pudo copiar"
                      : `Copiar correo ${label}`}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section>
            <h3 className="sp-section-title">Hoja de vida</h3>

            <div className="pp-card rp-card rp-cv-card">
              <h4>Currículum vitae</h4>
              <p>
                Consulta mi formación académica, experiencia y trayectoria
                profesional.
              </p>
              <ExternalLink href={RESUME.cvUrl} label="Ver hoja de vida" />
            </div>
          </section>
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
