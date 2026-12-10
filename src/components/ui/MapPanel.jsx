import { MODES, useGameStore } from "@/store/useGameStore";
import { useEffect, useRef } from "react";
import "./ProjectPanel.css";

// Mapa del mundo (HU12). Se abre con la tecla M reutilizando el modo PANEL con activePanel "mapa"; Esc o M lo cierran.
// Reutiliza el aspecto de ProjectPanel (clases pp-*). Esta versión es provisional: el pergamino llega en el commit 2.
export default function MapPanel() {
  const mode = useGameStore((s) => s.mode);
  const activePanel = useGameStore((s) => s.activePanel);
  const backToNavigation = useGameStore((s) => s.backToNavigation);

  const ref = useRef(null);
  const open = mode === MODES.PANEL && activePanel === "mapa";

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
        aria-labelledby="map-title"
        tabIndex={-1}
      >
        <h2 id="map-title">Mapa del mundo</h2>
        <p>En construcción (HU12).</p>
        <footer className="pp-footer">
          <p className="pp-hint">Presiona M o ESC para cerrar</p>
          <button type="button" className="pp-close" onClick={backToNavigation}>
            Sigue Navegando
          </button>
        </footer>
      </section>
    </div>
  );
}