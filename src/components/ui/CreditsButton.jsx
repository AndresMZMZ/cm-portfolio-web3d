import { MODES, useGameStore } from "@/store/useGameStore";

// Botón que abre el panel de créditos (HU32). Solo se ve navegando: en combate se oculta para no estorbar al HUD,
// y así la barra espaciadora (disparo) nunca puede activarlo por tener el foco.
// Estilos en línea, igual que IslandPrompt. Arriba a la derecha
//  (HU11): abajo a la izquierda está el minimapa,

export default function CreditsButton() {
  const mode = useGameStore((s) => s.mode);
  const openPanel = useGameStore((s) => s.openPanel);

  if (mode !== MODES.NAVIGATION) return null;

  return (
    <button
      type="button"
      aria-label="Abrir créditos y atribuciones"
      onClick={() => openPanel("creditos")}
      style={{
        position: "fixed",
        right: 16,
        top: 16,
        left: "auto",
        bottom: "auto",
        width: "auto",
        height: "auto",
        zIndex: 10,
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
      Créditos
    </button>
  );
}
