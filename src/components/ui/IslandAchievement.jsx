import { ISLANDS } from "@/config/islands";
import { MODES, useGameStore } from "@/store/useGameStore";
import { useWorldStore } from "@/store/useWorldStore";
import { useEffect } from "react";
import "./IslandAchievement.css";

// Aviso sobrio al explorar una isla por primera vez (HU37). Se oculta solo.
// El contenedor con role="status" queda siempre en el DOM (Document Object Model, Modelo de Objetos del Documento)
// para que los lectores de pantalla anuncien el texto cuando aparece la tarjeta.
// Nombres en inglés: NOTICE_DURATION_MS (duración del aviso en milisegundos), achievement (logro), island (isla).
// Puedes renombrarlos a tu gusto.
const NOTICE_DURATION_MS = 4500;

export default function IslandAchievement() {
  const mode = useGameStore((s) => s.mode);
  const achievement = useWorldStore((s) => s.achievement);
  const clearAchievement = useWorldStore((s) => s.clearAchievement);

  useEffect(() => {
    if (!achievement) return undefined;
    const timeout = window.setTimeout(clearAchievement, NOTICE_DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, [achievement, clearAchievement]);

  const island = achievement ? ISLANDS.find((item) => item.id === achievement.id) : null;
  const visible = island && (mode === MODES.NAVIGATION || mode === MODES.COMBAT);

  return (
    <div className="island-achievement" role="status" aria-live="polite">
      {visible && (
        <div className="island-achievement__card" key={achievement.stamp}>
          <svg className="island-achievement__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 21V4M6 4h11l-2.5 4L17 12H6" />
          </svg>
          <div>
            <p className="island-achievement__title">Exploraste {island.shortName ?? island.name}</p>
            <p className="island-achievement__count">
              {achievement.count} de {ISLANDS.length} islas
            </p>
          </div>
        </div>
      )}
    </div>
  );
}