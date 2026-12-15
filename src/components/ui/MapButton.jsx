import { MINIMAP } from "@/config/minimap";
import { MODES, useGameStore } from "@/store/useGameStore";
import "./MapButton.css";

// Botón pequeño del mapa (HU12), a la derecha del minimapa. Recuerda que la tecla M abre el mapa y también se puede pulsar.
// Solo se muestra navegando: en combate el mapa no se abre (lo decide toggleMap en useGameStore).
// Nombres en inglés: MapButton (botón del mapa), toggleMap (alternar mapa), disc (disco), key (tecla).
// Puedes renombrarlos a tu gusto.
export default function MapButton() {
  const mode = useGameStore((s) => s.mode);
  const toggleMap = useGameStore((s) => s.toggleMap);

  if (mode !== MODES.NAVIGATION) return null;

  return (
    <button
      type="button"
      className="map-button"
      style={{ left: MINIMAP.margin + MINIMAP.size + 18, bottom: MINIMAP.margin }}
      aria-label="Abrir el mapa (M)"
      title="Abrir el mapa (M)"
      onClick={(event) => {
        toggleMap();
        event.currentTarget.blur(); // Evita que Enter o Espacio vuelvan a pulsar el botón después
      }}
    >
      <span className="map-button__disc">
        <svg viewBox="0 0 24 24" fill="none" stroke="#f4ead0" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20Z M9 4v13.5 M15 6.5V20" />
          <path d="m11.2 9.8 2.6 2.6m0-2.6-2.6 2.6" stroke="#d4af37" />
        </svg>
      </span>
      <span className="map-button__key" aria-hidden="true">M</span>
    </button>
  );
}