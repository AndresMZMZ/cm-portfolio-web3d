import { CONTROLS } from "@/config/controls";
import { MODES, useGameStore } from "@/store/useGameStore";
import { useWorldStore } from "@/store/useWorldStore";
import { useEffect, useRef } from "react";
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
  const open = mode === MODES.SETTINGS;

  // Al abrirse, el foco pasa al contenedor y no a un botón: si el visitante inició con Enter mantenido,
  // la repetición de la tecla no activaría el interruptor ni cerraría el panel sin querer.
  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <div className="sp-backdrop">
      <section
        ref={ref}
        className="sp-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sp-title"
        tabIndex={-1}
      >
        <h2 id="sp-title">Antes de zarpar</h2>
        <p className="sp-sidebar-hint">
          Durante el viaje, abre el menú lateral derecho para ajustar el sonido
          y el volumen o consultar los créditos.
        </p>

        <h3>Sonido</h3>
        <div className="sp-row">
          <span id="sp-audio-label">Audio</span>
          {/* role="switch" y aria-checked: los lectores de pantalla lo anuncian como interruptor activado o desactivado. */}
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

        <h3>Ambiente</h3>
        <div className="sp-row">
          <span id="sp-cycle-label">Ciclo de día y noche</span>
          {/* aria-pressed: los lectores de pantalla anuncian cuál opción está activa. */}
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
          <span id="sp-weather-label">Clima (lluvia, rayos y viento)</span>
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

        <h3>Controles</h3>
        <ul className="sp-controls">
          {CONTROLS.map((control) => (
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

        <footer className="sp-footer">
          <button type="button" className="sp-start" onClick={confirmSettings}>
            Empezar a navegar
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
    </div>
  );
}
