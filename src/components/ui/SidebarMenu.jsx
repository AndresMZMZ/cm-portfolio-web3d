import { MODES, useGameStore } from "@/store/useGameStore";
import { useWorldStore } from "@/store/useWorldStore";
import { useState } from "react";
import "./SidebarMenu.css";

function MenuIcon({ expanded }) {
  return expanded ? (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 6h16M4 12h16M4 18h16" />
      <circle cx="9" cy="6" r="1.5" />
      <circle cx="15" cy="12" r="1.5" />
      <circle cx="10" cy="18" r="1.5" />
    </svg>
  );
}

function SpeakerIcon({ enabled }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4Z" />
      {enabled ? (
        <>
          <path d="M16 9a5 5 0 0 1 0 6" />
          <path d="M18.5 6.5a8.5 8.5 0 0 1 0 11" />
        </>
      ) : (
        <path d="m17 9 5 6m0-6-5 6" />
      )}
    </svg>
  );
}

function WeatherIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 14a4 4 0 1 1 .8-7.92A5.5 5.5 0 0 1 18 8.5a3 3 0 0 1-.5 5.96H7Z" />
      <path d="m9 17-1 2m6-2-1 2m6-2-1 2" />
    </svg>
  );
}

function CreditsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 3.5h8l4 4v13H6z" />
      <path d="M14 3.5v4h4M9 12h6M9 16h6" />
    </svg>
  );
}

export default function SidebarMenu() {
  const [expanded, setExpanded] = useState(false);
  const mode = useGameStore((state) => state.mode);
  const audioEnabled = useGameStore((state) => state.audioEnabled);
  const toggleAudio = useGameStore((state) => state.toggleAudio);
  const masterVolume = useGameStore((state) => state.masterVolume);
  const setMasterVolume = useGameStore((state) => state.setMasterVolume);
  const openPanel = useGameStore((state) => state.openPanel);
  const weatherEnabled = useWorldStore((state) => state.weatherEnabled);
  const setWeatherEnabled = useWorldStore((state) => state.setWeatherEnabled);

  if (mode !== MODES.NAVIGATION && mode !== MODES.COMBAT) return null;

  const volumePercent = Math.round(masterVolume * 100);

  return (
    <aside
      className={`sidebar-menu ${expanded ? "sidebar-menu--expanded" : ""}`}
      aria-label="Menú lateral"
    >
      <div
        id="sidebar-menu-content"
        className="sidebar-menu__panel"
        aria-hidden={!expanded}
        inert={!expanded}
      >
        <div className="sidebar-menu__content">
          <button
            type="button"
            className="sidebar-menu__action"
            role="switch"
            aria-checked={audioEnabled}
            aria-label={audioEnabled ? "Silenciar audio (N)" : "Activar audio (N)"}
            title="Alternar audio (N)"
            onClick={toggleAudio}
          >
            <SpeakerIcon enabled={audioEnabled} />
            <span>
              <span className="sidebar-menu__action-label">Audio</span>
              <span className="sidebar-menu__action-state">
                {audioEnabled ? "Activo" : "Silenciado"}
              </span>
            </span>
          </button>

          <button
            type="button"
            className="sidebar-menu__action"
            role="switch"
            aria-checked={weatherEnabled}
            aria-label={
              weatherEnabled
                ? "Desactivar clima (lluvia, rayos y viento) (C)"
                : "Activar clima (lluvia, rayos y viento) (C)"
            }
            title="Alternar clima (C)"
            onClick={() => setWeatherEnabled(!weatherEnabled)}
          >
            <WeatherIcon />
            <span>
              <span className="sidebar-menu__action-label">Clima</span>
              <span className="sidebar-menu__action-state">
                {weatherEnabled ? "Activo" : "Desactivado"}
              </span>
            </span>
          </button>

          <section className="sidebar-menu__volume" aria-labelledby="master-volume-label">
            <div className="sidebar-menu__volume-heading">
              <label id="master-volume-label" htmlFor="master-volume">
                Volumen
              </label>
              <output htmlFor="master-volume">{volumePercent}%</output>
            </div>
            <div className="sidebar-menu__volume-scale">
              <span>100%</span>
              <input
                id="master-volume"
                type="range"
                min="0"
                max="100"
                step="1"
                value={volumePercent}
                aria-label="Volumen maestro"
                aria-valuetext={`${volumePercent}%`}
                onChange={(event) =>
                  setMasterVolume(Number(event.currentTarget.value) / 100)
                }
              />
              <span>0%</span>
            </div>
          </section>

          {mode === MODES.NAVIGATION && (
            <button
              type="button"
              className="sidebar-menu__action"
              aria-label="Abrir créditos y atribuciones"
              onClick={() => {
                setExpanded(false);
                openPanel("creditos");
              }}
            >
              <CreditsIcon />
              <span className="sidebar-menu__action-label">Créditos</span>
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        className="sidebar-menu__trigger"
        aria-label={expanded ? "Cerrar menú lateral" : "Abrir menú lateral"}
        aria-expanded={expanded}
        aria-controls="sidebar-menu-content"
        title={expanded ? "Cerrar menú" : "Abrir opciones"}
        onClick={() => setExpanded((open) => !open)}
      >
        <span className="sidebar-menu__trigger-icon">
          <MenuIcon expanded={expanded} />
        </span>
      </button>
    </aside>
  );
}
