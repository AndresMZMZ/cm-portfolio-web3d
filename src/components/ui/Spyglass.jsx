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
              fill="none"
              stroke="#f4ead0"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 16 9-9 4 4-9 9-4-4Z" />
              <path d="m9 13 3 3m1-7 3 3M6 16l-3-3-2 2 4 4m10-12 3-3 4 4-3 3" />
              <ellipse
                cx="19"
                cy="6"
                rx="2.8"
                ry="1.5"
                transform="rotate(45 19 6)"
                stroke="#d4af37"
              />
              <path d="m4 18 2 2m4-3 1 1m5-11 1 1" stroke="#d4af37" />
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