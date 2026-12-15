import { COMBAT_CONTROLS, NAVIGATION_CONTROLS } from "@/config/controls";
import { MODES, useGameStore } from "@/store/useGameStore";
import { useWorldStore } from "@/store/useWorldStore";
import { useEffect, useRef, useState } from "react";
import {
  CloseIcon,
  CompassIcon,
  CrosshairIcon,
  HelmIcon,
  SlidersIcon,
} from "./SettingsIcons";
import "./SettingsPanel.css";

// Panel de configuración inicial (HU02): aparece al pulsar el botón de inicio de la pantalla de carga.
// Permite elegir si el audio está activado y muestra las instrucciones de control.
// Es HTML normal fuera del Canvas, igual que ProjectPanel (clase 6: HTML sobre el canvas).
// audioEnabled (audio activado), ref (referencia).

// Opciones del ciclo de día y noche (HU20). value (valor) debe coincidir con cycleMode de useWorldStore y con fixedTimes de config/dayCycle.js.
// Nombres en inglés: CYCLE_OPTIONS (opciones del ciclo), label (etiqueta).
const CYCLE_OPTIONS = [
  { value: "auto", label: "Automático" },
  { value: "day", label: "Día" },
  { value: "night", label: "Noche" },
];
// Pestañas del panel. Nombres en inglés (puedes renombrarlos a tu gusto):
// TABS (pestañas), subtitle (subtítulo), Icon (ícono de la pestaña).
const TABS = [
  {
    id: "ajustes",
    label: "Ajustes",
    subtitle: "Configura tu viaje y consulta los controles",
    Icon: SlidersIcon,
  },
  {
    id: "navegacion",
    label: "Navegación",
    subtitle: "Controles de exploración y atajos",
    Icon: CompassIcon,
  },
  {
    id: "combate",
    label: "Combate",
    subtitle: "Artillería y defensa marítima",
    Icon: CrosshairIcon,
  },
];

// Lista de teclas y su acción. controls (controles) es un arreglo de config/controls.js.
function ControlList({ controls }) {
  return (
    <ul className="sp-controls">
      {controls.map((control) => (
        <li key={control.action} className="sp-control">
          <span className="sp-keys">
            {control.keys.map((key) => (
              <kbd key={key}>{key}</kbd>
            ))}
          </span>
          <span>
            {control.action}
            {control.soon && <em className="sp-soon">Próximamente</em>}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function SettingsPanel() {
  const mode = useGameStore((s) => s.mode);
  const audioEnabled = useGameStore((s) => s.audioEnabled);
  const setAudioEnabled = useGameStore((s) => s.SET_AUDIO_ENABLED);
  const confirmSettings = useGameStore((s) => s.confirmSettings);

  const cycleMode = useWorldStore((s) => s.cycleMode); // modo del ciclo elegido
  const setCycleMode = useWorldStore((s) => s.setCycleMode);
  const weatherEnabled = useWorldStore((s) => s.weatherEnabled); // clima activado
  const setWeatherEnabled = useWorldStore((s) => s.setWeatherEnabled);
  const resetExploration = useWorldStore((s) => s.resetExploration);

  const ref = useRef(null);
  const [activeTab, setActiveTab] = useState("ajustes"); // pestaña activa (puedes renombrarla a tu gusto)
  const open = mode === MODES.SETTINGS;

  // Al abrirse, el foco pasa al contenedor y no a un botón: si el visitante inició con Enter mantenido,
  // la repetición de la tecla no activaría el interruptor ni cerraría el panel sin querer.
  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);

  if (!open) return null;
  const currentTab = TABS.find((tab) => tab.id === activeTab); // pestaña actual

  return (
    <div className="sp-backdrop">
      {/* inicio cambio: falta este contenedor interior del modal (verifica si tu CSS lo llama sp-modal o sp-dialog) */}
      <section
        className="sp-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sp-title"
      >
        <div className="sp-tabs" role="tablist" aria-label="Secciones de Antes de zarpar">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`sp-tab-${id}`}
              aria-selected={activeTab === id}
              aria-controls={`sp-tabpanel-${id}`}
              className={`sp-tab ${activeTab === id ? "sp-tab-on" : ""}`}
              onClick={() => setActiveTab(id)}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
          <button
            type="button"
            className="sp-close"
            aria-label="Cerrar y empezar a navegar"
            onClick={confirmSettings}
          >
            <CloseIcon />
          </button>
        </div>

        <header className="sp-header">
          <h2 id="sp-title">Antes de zarpar</h2>
          <p className="sp-subtitle">{currentTab.subtitle}</p>
        </header>

        <div
          className="sp-body"
          role="tabpanel"
          id={`sp-tabpanel-${activeTab}`}
          aria-labelledby={`sp-tab-${activeTab}`}
        >
          {activeTab === "ajustes" && (
            <>
              <h3 className="sp-section-title">Sonido</h3>
              <div className="sp-row">
                <div className="sp-row-text">
                  <span id="sp-audio-label" className="sp-row-title">Audio principal</span>
                  <span className="sp-row-sub">Música y efectos de sonido</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={audioEnabled}
                  aria-labelledby="sp-audio-label"
                  className={`sp-switch ${audioEnabled ? "sp-switch-on" : ""}`}
                  onClick={() => setAudioEnabled(!audioEnabled)}
                >
                  <span className="sp-switch-knob" aria-hidden="true" />
                  <span className="sp-switch-text">
                    {audioEnabled ? "Activado" : "Desactivado"}
                  </span>
                </button>
              </div>

              <h3 className="sp-section-title">Ambiente</h3>
              <div className="sp-row">
                <div className="sp-row-text">
                  <span id="sp-cycle-label" className="sp-row-title">Ciclo de día y noche</span>
                </div>
                <div className="sp-segments" role="group" aria-labelledby="sp-cycle-label">
                  {CYCLE_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={cycleMode === option.value}
                      className={`sp-segment ${cycleMode === option.value ? "sp-segment-on" : ""}`}
                      onClick={() => setCycleMode(option.value)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sp-row">
                <div className="sp-row-text">
                  <span id="sp-weather-label" className="sp-row-title">Clima dinámico</span>
                  <span className="sp-row-sub">Lluvia, rayos y viento</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={weatherEnabled}
                  aria-labelledby="sp-weather-label"
                  className={`sp-switch ${weatherEnabled ? "sp-switch-on" : ""}`}
                  onClick={() => setWeatherEnabled(!weatherEnabled)}
                >
                  <span className="sp-switch-knob" aria-hidden="true" />
                  <span className="sp-switch-text">
                    {weatherEnabled ? "Activado" : "Desactivado"}
                  </span>
                </button>
              </div>

              <p className="sp-sidebar-hint">
                Durante el viaje, abre el menú lateral derecho para ajustar el sonido
                y el volumen o consultar los créditos.
              </p>
            </>
          )}

          {activeTab === "navegacion" && <ControlList controls={NAVIGATION_CONTROLS} />}
          {activeTab === "combate" && <ControlList controls={COMBAT_CONTROLS} />}

        </div>

        <footer className="sp-footer">
          <button type="button" className="sp-start" onClick={confirmSettings}>
            <HelmIcon />
            <span>Zarpar ahora</span>
          </button>
          <button
            type="button"
            className="sp-reset-exploration"
            onClick={resetExploration}
          >
            Reiniciar exploración
          </button>
        </footer>
      </section>
      {/* fin cambio */}
    </div>
  );
}