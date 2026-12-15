import { ISLANDS } from "@/config/islands";
import { VORTEX_CONFIG } from "@/config/vortex";
import { WORLD, WORLD_BARRIER } from "@/config/world";
import { worldState } from "@/utils/worldState";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";

const ENEMY_MARKER_HEIGHT = 90;
const WORLD_CENTER_X = (WORLD.bounds.left + WORLD.bounds.right) / 2;
const WORLD_CENTER_Y = (WORLD.bounds.bottom + WORLD.bounds.top) / 2;
const WORLD_CENTER_Z = (WORLD.bounds.back + WORLD.bounds.front) / 2;
const WORLD_RADIUS = Math.min(
  Math.abs(WORLD.bounds.right - WORLD.bounds.left) / 2,
  Math.abs(WORLD.bounds.front - WORLD.bounds.back) / 2,
);
const ISLAND_ROUTE_ORDER = { proyectos: 4, redes: 5 };

const LANDMARKS = [
  ...ISLANDS.map((island) => ({
    id: island.id,
    label: ISLAND_ROUTE_ORDER[island.id]
      ? `${ISLAND_ROUTE_ORDER[island.id]}. I-${island.shortName}`
      : `I-${island.shortName}`,
    position: [
      island.position[0],
      island.modelY + island.titleOffset[1] + 48,
      island.position[2],
    ],
    color: "#ffd166",
  })),
  {
    id: "vortex",
    label: "VÓRTICE",
    position: [
      VORTEX_CONFIG.entryXZ[0],
      VORTEX_CONFIG.cloudY + 100,
      VORTEX_CONFIG.entryXZ[1],
    ],
    color: "#63e6ff",
  },
  {
    id: "portal",
    label: "PORTAL",
    position: [
      VORTEX_CONFIG.portalXZ[0],
      VORTEX_CONFIG.portalY +
        VORTEX_CONFIG.portalColliderRingRadius * VORTEX_CONFIG.portalScale +
        40,
      VORTEX_CONFIG.portalXZ[1],
    ],
    color: "#63e6ff",
  },
  {
    id: "world-limit",
    label: "LÍMITE",
    position: [
      WORLD_CENTER_X + WORLD_RADIUS / Math.sqrt(2),
      WORLD_CENTER_Y + WORLD_BARRIER.height / 2 + 20,
      WORLD_CENTER_Z + WORLD_RADIUS / Math.sqrt(2),
    ],
    color: WORLD_BARRIER.baseColor,
  },
];

function DebugLabel({ label, color, position }) {
  return (
    <group position={position}>
      <Html center style={{ pointerEvents: "none" }}>
        <div
          style={{
            background: "rgba(0, 0, 0, 0.8)",
            border: `2px solid ${color}`,
            borderRadius: "4px",
            color,
            fontFamily: "sans-serif",
            fontSize: "12px",
            fontWeight: 700,
            padding: "5px 8px",
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </div>
      </Html>
    </group>
  );
}

export default function WorldLabelsDebug() {
  const enemyRef = useRef(null);

  useFrame(() => {
    const enemy = worldState.contacts.find((contact) => contact.isEnemy);
    const marker = enemyRef.current;
    if (!marker) return;

    marker.visible = Boolean(enemy);
    if (enemy) {
      marker.position.set(
        enemy.position.x,
        (enemy.position.y ?? 0) + ENEMY_MARKER_HEIGHT,
        enemy.position.z,
      );
    }
  });

  return (
    <>
      {LANDMARKS.map((landmark) => (
        <DebugLabel key={landmark.id} {...landmark} />
      ))}
      <group ref={enemyRef} visible={false}>
        <DebugLabel label="ENEMIGO" color="#ff3b3b" position={[0, 0, 0]} />
      </group>
    </>
  );
}
