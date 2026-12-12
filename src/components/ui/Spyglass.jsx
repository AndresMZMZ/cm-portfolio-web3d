import { MINIMAP } from "@/config/minimap";
import { MODES, useGameStore } from "@/store/useGameStore";
import { useShipDamageStore } from "@/store/useShipDamageStore";
import { useEffect } from "react";
import "./MapButton.css";
import "./Spyglass.css";

// Máscara del catalejo (HU17): un div HTML sobre el canvas, sin costo de GPU. El zoom lo hace FollowCamera.jsx.
// Además cierra el catalejo cuando ya no se permite: combate, paneles, mapa, teletransporte o barco hundido.
// Nombres en inglés: Spyglass (catalejo), active (activo), allowed (permitido), lens (lente).
// Puedes renombrarlos a tu gusto.
export default function Spyglass() {
  const mode = useGameStore((s) => s.mode);
  const active = useGameStore((s) => s.spyglassActive);
  const isTeleporting = useGameStore((s) => s.isTeleporting);
  const toggleSpyglass = useGameStore((s) => s.toggleSpyglass);
  const setSpyglassActive = useGameStore((s) => s.setSpyglassActive);
  const isSunk = useShipDamageStore((s) => s.isSunk);

  const allowed = mode === MODES.NAVIGATION && !isTeleporting && !isSunk;

  useEffect(() => {
    if (active && !allowed) setSpyglassActive(false);
  }, [active, allowed, setSpyglassActive]);

  return (
    <>
      {allowed && !active && (
        <button
          type="button"
          className="map-button"
          style={{
            left: MINIMAP.margin + MINIMAP.size + 18 + 58,
            bottom: MINIMAP.margin,
          }}
          aria-label="Activar catalejo (G)"
          title="Usar el catalejo (G)"
          onClick={(event) => {
            toggleSpyglass();
            event.currentTarget.blur();
          }}
        >
          <span className="map-button__disc">
            <svg
              viewBox="0 0 24 24"
              style={{ width: 30, height: 30 }}
              fill="none"
              stroke="#ded5bd"
              strokeWidth="0.85"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <g transform="rotate(45 12 12)">
                <path
                  d="M2.3 9.4 5 7.8l14.8 1.6 2 1v3.2l-2 1L5 16.2l-2.7-1.6Z"
                  fill="#777366"
                  stroke="#d4af37"
                />
                <path d="M6.3 9.2v5.6m5-4.7v3.8m5-3.3v2.8" />
                <path d="M4.6 8.2v7.6m14.1-6.3v5" stroke="#d4af37" />
                <path d="m7.2 9.5 10.4 1.1" stroke="#f4ead0" strokeWidth="0.55" />
                <ellipse
                  cx="3"
                  cy="12"
                  rx="2.7"
                  ry="4.3"
                  fill="#88734f"
                  stroke="#e1c77b"
                />
                <ellipse
                  cx="3"
                  cy="12"
                  rx="1.7"
                  ry="3.1"
                  fill="#26313a"
                  stroke="#d4af37"
                  strokeWidth="0.7"
                />
                <ellipse
                  cx="3"
                  cy="12"
                  rx="0.9"
                  ry="2.2"
                  fill="#5b625e"
                  stroke="#b9b19d"
                  strokeWidth="0.45"
                />
                <ellipse
                  cx="21.8"
                  cy="12"
                  rx="1.2"
                  ry="2.3"
                  fill="#8a744c"
                  stroke="#e1c77b"
                  strokeWidth="0.75"
                />
              </g>
            </svg>
          </span>
          <span className="map-button__key" aria-hidden="true">
            G
          </span>
        </button>
      )}

      <div
        className={`spyglass${active && allowed ? " spyglass--on" : ""}`}
        aria-hidden={!active || !allowed}
      >
        <div className="spyglass__lens">
          <div className="spyglass__reticle" aria-hidden="true">
            <span className="spyglass__arm spyglass__arm--top" />
            <span className="spyglass__arm spyglass__arm--bottom" />
            <span className="spyglass__arm spyglass__arm--left" />
            <span className="spyglass__arm spyglass__arm--right" />
            <span className="spyglass__center" />
          </div>
          {active && allowed && (
            <div className="spyglass__controls" role="group" aria-label="Controles del catalejo">
              <span>
                <kbd>G</kbd> close
              </span>
              <span>
                <kbd>SCROLL</kbd> zoom
              </span>
            </div>
          )}
        </div>
      </div>
    </>
  );
}