import { BULLET } from "@/config/bullets";
import { WEATHER } from "@/config/weather";
import { worldState } from "@/utils/worldState";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const ZONE_COLORS = [
  { color: 0xff3d81, css: "#ff3d81" },
  { color: 0x00e5ff, css: "#00e5ff" },
  { color: 0xffd600, css: "#ffd600" },
];
const WIND_COLOR = 0x6dff4e;
const PLAYER_MARKER_HEIGHT = 90;

export default function StormDebug() {
  const zoneRefs = useRef([]);
  const ringRefs = useRef([]);
  const windRef = useRef();
  const windArrow = useMemo(() => {
    const [x, z] = WEATHER.wind.direction;
    const direction = new THREE.Vector3(x, 0, z).normalize();
    const arrow = new THREE.ArrowHelper(
      direction,
      new THREE.Vector3(),
      90,
      WIND_COLOR,
      18,
      12,
    );
    for (const object of [arrow.line, arrow.cone]) {
      object.renderOrder = 20;
      object.material.depthTest = false;
      object.material.depthWrite = false;
      object.material.toneMapped = false;
    }
    return arrow;
  }, []);

  useEffect(
    () => () => {
      windArrow.line.geometry.dispose();
      windArrow.line.material.dispose();
      windArrow.cone.geometry.dispose();
      windArrow.cone.material.dispose();
    },
    [windArrow],
  );

  useFrame(() => {
    for (let i = 0; i < worldState.cells.length; i++) {
      const cell = worldState.cells[i];
      zoneRefs.current[i]?.position.set(
        cell.x,
        BULLET.seaLevel + 2,
        cell.z,
      );
      ringRefs.current[i]?.scale.setScalar(
        cell.radius / WEATHER.storms[i].radius,
      );
    }
    windRef.current?.position.set(
      worldState.shipPosition.x,
      worldState.shipPosition.y + PLAYER_MARKER_HEIGHT,
      worldState.shipPosition.z,
    );
  });

  return (
    <>
      {WEATHER.storms.map((storm, index) => {
        const { color, css } = ZONE_COLORS[index % ZONE_COLORS.length];
        const edgeRadius = storm.radius * (1 - WEATHER.edgeSoftness);
        const zoneNumber = index + 1;
        const label = `LLUVIA TR - ZN ${zoneNumber}`;

        return (
          <group
            key={zoneNumber}
            ref={(group) => {
              zoneRefs.current[index] = group;
            }}
            position={[
              storm.center[0],
              BULLET.seaLevel + 2,
              storm.center[1],
            ]}
          >
            <group ref={(group) => { ringRefs.current[index] = group; }}>
              <mesh rotation-x={-Math.PI / 2} renderOrder={20}>
                <ringGeometry args={[storm.radius - 4, storm.radius, 128]} />
                <meshBasicMaterial
                  color={color}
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
                  color={color}
                  transparent
                  opacity={0.55}
                  depthWrite={false}
                  depthTest={false}
                  toneMapped={false}
                />
              </mesh>
            </group>
            <Html
              center
              position={[0, 22, 0]}
              style={{ pointerEvents: "none" }}
            >
              <div
                style={{
                  background: "rgba(0, 0, 0, 0.8)",
                  border: `2px solid ${css}`,
                  borderRadius: "4px",
                  color: css,
                  fontFamily: "sans-serif",
                  fontSize: "12px",
                  fontWeight: 700,
                  padding: "5px 8px",
                  transform: index === 1 ? "translateX(-90px)" : undefined,
                  whiteSpace: "nowrap",
                }}
              >
                {label}
              </div>
            </Html>
          </group>
        );
      })}
      <group ref={windRef}>
        <primitive object={windArrow} />
        <Html center position={[0, 18, 0]} style={{ pointerEvents: "none" }}>
          <div
            style={{
              background: "rgba(0, 0, 0, 0.8)",
              border: `2px solid #${WIND_COLOR.toString(16)}`,
              borderRadius: "4px",
              color: `#${WIND_COLOR.toString(16)}`,
              fontFamily: "sans-serif",
              fontSize: "12px",
              fontWeight: 700,
              padding: "5px 8px",
              whiteSpace: "nowrap",
            }}
          >
            TU
          </div>
        </Html>
      </group>
    </>
  );
}
