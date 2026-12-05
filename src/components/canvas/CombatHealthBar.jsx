import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useBulletStore } from "@/store/useBulletStore";
import { MODES, useGameStore } from "@/store/useGameStore";
import { enemyPose, useEnemyStore } from "@/store/useEnemyStore";
import { useShipDamageStore } from "@/store/useShipDamageStore";
import { ENEMY_SHIP } from "@/config/enemyShip";
import { worldState } from "@/utils/worldState";
import { useRef } from "react";

function isCombatActive() {
  if (useShipDamageStore.getState().isSunk) return false;
  if (!useEnemyStore.getState().alive) return false;
  const mode = useGameStore.getState().mode;
  if (mode !== MODES.NAVIGATION && mode !== MODES.COMBAT) return false;
  if (
    worldState.teleportPhase !== "idle" ||
    enemyPose.teleportPhase !== "idle"
  ) {
    return false;
  }
  if (mode === MODES.COMBAT) return true;
  if (useBulletStore.getState().activeSalvos.length > 0) return true;

  return (
    Math.hypot(
      worldState.shipPosition.x - enemyPose.x,
      worldState.shipPosition.z - enemyPose.z,
    ) <= ENEMY_SHIP.attackRange
  );
}

export default function CombatHealthBar({
  health,
  maxHealth,
  color,
  label,
}) {
  const elementRef = useRef(null);
  const percentage = Math.min(100, Math.max(0, (health / maxHealth) * 100));
  const fillColor =
    percentage <= 25 ? "#ef5350" : percentage <= 50 ? "#ffb74d" : color;

  useFrame(() => {
    const element = elementRef.current;
    if (!element) return;
    const visibility = isCombatActive() ? "visible" : "hidden";
    if (element.style.visibility !== visibility) {
      element.style.visibility = visibility;
    }
  });

  return (
    <Html center position={[0, 175, 0]} style={{ pointerEvents: "none" }}>
      <div
        ref={elementRef}
        aria-label={`${label}: ${Math.round(percentage)}% de vida`}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 5,
          width: 82,
          padding: "4px 6px",
          border: `1px solid ${color}66`,
          borderRadius: 999,
          background: "rgba(5, 16, 29, 0.84)",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.38)",
          color: "#eaf7f7",
          font: "600 9px/1 sans-serif",
          letterSpacing: "0.02em",
          visibility: "hidden",
        }}
      >
        <span style={{ minWidth: 22, textAlign: "right" }}>
          {Math.round(percentage)}%
        </span>
        <span
          aria-hidden="true"
          style={{
            height: 6,
            flex: 1,
            overflow: "hidden",
            borderRadius: 999,
            background: "rgba(0, 0, 0, 0.55)",
          }}
        >
          <span
            style={{
              display: "block",
              width: `${percentage}%`,
              height: "100%",
              borderRadius: 999,
              background: fillColor,
              boxShadow: `0 0 6px ${fillColor}88`,
            }}
          />
        </span>
      </div>
    </Html>
  );
}
