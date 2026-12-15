import { BULLET } from "@/config/bullets";
import { FOG } from "@/config/weather";
import { Html } from "@react-three/drei";

const FOG_COLOR = 0xb388ff;
const FOG_COLOR_CSS = "#b388ff";

export default function MysteryFogDebug() {
  return FOG.zones.map((zone, index) => {
    const [x, z] = zone.center;
    const edgeRadius = zone.radius * (1 - FOG.edgeSoftness);
    const label = zone.name ?? `NEBLINA -ZN ${index + 1}`;

    return (
      <group
        key={label}
        position={[x, BULLET.seaLevel + 2, z]}
      >
        <mesh rotation-x={-Math.PI / 2} renderOrder={20}>
          <ringGeometry args={[zone.radius - 4, zone.radius, 128]} />
          <meshBasicMaterial
            color={FOG_COLOR}
            transparent
            opacity={0.95}
            depthWrite={false}
            depthTest={false}
            toneMapped={false}
          />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} renderOrder={20}>
          <ringGeometry args={[edgeRadius - 4, edgeRadius, 128]} />
          <meshBasicMaterial
            color={FOG_COLOR}
            transparent
            opacity={0.55}
            depthWrite={false}
            depthTest={false}
            toneMapped={false}
          />
        </mesh>
        <Html center position={[0, 22, 0]} style={{ pointerEvents: "none" }}>
          <div
            style={{
              background: "rgba(0, 0, 0, 0.8)",
              border: `2px solid ${FOG_COLOR_CSS}`,
              borderRadius: "4px",
              color: FOG_COLOR_CSS,
              fontFamily: "sans-serif",
              fontSize: "12px",
              fontWeight: 700,
              padding: "5px 8px",
              transform: index === 2 ? "translateX(90px)" : undefined,
              whiteSpace: "nowrap",
            }}
          >
            {label}
          </div>
        </Html>
      </group>
    );
  });
}
