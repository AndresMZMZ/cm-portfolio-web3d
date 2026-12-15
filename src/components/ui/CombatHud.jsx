import { MODES, useGameStore } from "@/store/useGameStore";
import { useBulletStore } from "@/store/useBulletStore";
import { getRange } from "@/utils/ballistics";
import { useShipDamageStore } from "@/store/useShipDamageStore";

// modo cañones (HU13): muestra el lado activo y las teclas disponibles. Solo aparece en combate.
// pointerEvents: "none" evita que el cartel bloquee clics sobre el Canvas (igual que BoundaryWarning).
// Nombres en inglés: SIDE_LABEL (nombre del lado), side (lado activo).
const SIDE_LABEL = {
  left: "Babor (izquierda)",
  right: "Estribor (derecha)",
  stern: "Popa",
};

export default function CombatHud() {
  const mode = useGameStore((s) => s.mode);
  const side = useGameStore((s) => s.combatSide);
  const elevation = useBulletStore((state) => state.aim.elevation); // elevación de la mira en radianes
  const health = useShipDamageStore((state) => state.health);
  const maxHealth = useShipDamageStore((state) => state.maxHealth);
  const range = Math.round(getRange(elevation)); // alcance estimado en unidades del mundo
  const elevationDeg = Math.round((elevation * 180) / Math.PI); // elevación en grados

  if (mode !== MODES.COMBAT || !side) return null;

  return (
    <div
      role="status"
      style={{
        position: "fixed",
        bottom: 48,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 10,
        padding: "12px 22px",
        fontSize: 18,
        fontFamily: "sans-serif",
        textAlign: "center",
        borderRadius: 10,
        border: "2px solid #fff",
        background: "rgba(11,19,41,0.85)",
        color: "#fff",
        pointerEvents: "none",
      }}
    >
      <strong>Cañones de {SIDE_LABEL[side]}</strong>
      <div style={{ fontSize: 14, marginTop: 6 }}>
        Integridad del barco: {health}/{maxHealth}
        {health < maxHealth && " · ¡Fuego a bordo!"}
      </div>
      <div style={{ fontSize: 14, marginTop: 6 }}>
        Alcance: {range} u · Elevación: {elevationDeg}°
      </div>
      <div style={{ fontSize: 14, marginTop: 6 }}>
        W/S ajustar alcance · A/D girar · Arrastrar con botón derecho ajustar mira y alcance ·
        Espacio disparar · Q/E lados · R popa · Esc salir
      </div>
    </div>
  );
}
