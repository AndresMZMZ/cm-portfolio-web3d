import { MODES, useGameStore } from "@/store/useGameStore";

export default function AudioToggle() {
  const mode = useGameStore((state) => state.mode);
  const audioEnabled = useGameStore((state) => state.audioEnabled);
  const setAudioEnabled = useGameStore((state) => state.SET_AUDIO_ENABLED);

  if (mode !== MODES.NAVIGATION && mode !== MODES.COMBAT) return null;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={audioEnabled}
      aria-label={audioEnabled ? "Silenciar audio" : "Activar audio"}
      onClick={() => setAudioEnabled(!audioEnabled)}
      style={{
        padding: "8px 14px",
        fontSize: 14,
        fontFamily: "sans-serif",
        cursor: "pointer",
        borderRadius: 8,
        border: "1px solid rgba(255,255,255,0.6)",
        background: "rgba(11,19,41,0.85)",
        color: "#fff",
      }}
    >
      {audioEnabled ? "♫ Audio activado" : "♪ Audio silenciado"}
    </button>
  );
}
