import { BULLET } from "@/config/bullets";
import { MAP_DESTINATIONS } from "@/config/worldMap";
import { Html, Line } from "@react-three/drei";

const PLACEHOLDER_RADIUS = 420;
const RING_SEGMENTS = 64;
const PLACEHOLDER_COLOR = "#f4d94e";
const RING_POINTS = Array.from({ length: RING_SEGMENTS + 1 }, (_, index) => {
  const angle = (index / RING_SEGMENTS) * Math.PI * 2;
  return [
    Math.cos(angle) * PLACEHOLDER_RADIUS,
    0,
    Math.sin(angle) * PLACEHOLDER_RADIUS,
  ];
});

const ROUTE_NUMBERS = {
  "sobre-mi": 1,
  habilidades: 2,
  experiencia: 3,
};
const PLACEHOLDERS = [
  ...MAP_DESTINATIONS.filter(
    (destination) =>
      !destination.built &&
      (destination.kind === "island" || destination.kind === "landmark"),
  ).map((destination) => ({
    id: destination.id,
    number: ROUTE_NUMBERS[destination.id],
    label: destination.label,
    x: destination.x,
    z: destination.z,
  })),
];

export default function WorldPlanDebug() {
  return PLACEHOLDERS.map((placeholder) => (
    <group
      key={placeholder.id}
      position={[placeholder.x, BULLET.seaLevel + 4, placeholder.z]}
    >
      <Line
        points={RING_POINTS}
        color={PLACEHOLDER_COLOR}
        lineWidth={2}
        dashed
        dashSize={28}
        gapSize={18}
        depthTest={false}
        transparent
        opacity={0.95}
      />
      <Html center position={[0, 36, 0]} style={{ pointerEvents: "none" }}>
        {placeholder.number && (
          <div
            style={{
              background: "rgba(0, 0, 0, 0.8)",
              border: `2px dashed ${PLACEHOLDER_COLOR}`,
              borderRadius: "50%",
              color: PLACEHOLDER_COLOR,
              fontFamily: "sans-serif",
              fontSize: "13px",
              fontWeight: 700,
              minWidth: "28px",
              padding: "5px",
              textAlign: "center",
              whiteSpace: "nowrap",
            }}
          >
            {placeholder.number}
          </div>
        )}
        <div
          style={{
            background: "rgba(0, 0, 0, 0.8)",
            border: `1px dashed ${PLACEHOLDER_COLOR}`,
            borderRadius: "4px",
            color: "#fff",
            fontFamily: "sans-serif",
            fontSize: "11px",
            fontWeight: 700,
            marginTop: "3px",
            padding: "3px 6px",
            whiteSpace: "nowrap",
          }}
        >
          {placeholder.number
            ? `${placeholder.number}. I-${placeholder.label.replace(/^ISLA DE /, "")}`
            : placeholder.id === "volcan-central"
              ? placeholder.label
              : `${placeholder.label} · FUTURA`}
        </div>
      </Html>
    </group>
  ));
}
