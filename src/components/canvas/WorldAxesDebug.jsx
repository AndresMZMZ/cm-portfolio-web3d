import { BULLET } from "@/config/bullets";
import { WORLD } from "@/config/world";
import { Html } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";

const CENTER_X = (WORLD.bounds.left + WORLD.bounds.right) / 2;
const CENTER_Z = (WORLD.bounds.back + WORLD.bounds.front) / 2;
const RADIUS = Math.min(
  Math.abs(WORLD.bounds.right - WORLD.bounds.left) / 2,
  Math.abs(WORLD.bounds.front - WORLD.bounds.back) / 2,
);
const AXIS_LENGTH = RADIUS - 1200;
const LABEL_DISTANCE = RADIUS - 600;
const AXIS_HEIGHT = BULLET.seaLevel;
const AXIS_COLOR = 0xff5a00;

const AXES = [
  {
    id: "x-positive",
    label: "X+",
    direction: [1, 0, 0],
    position: [LABEL_DISTANCE, 24, 0],
  },
  {
    id: "x-negative",
    label: "X-",
    direction: [-1, 0, 0],
    position: [-LABEL_DISTANCE, 24, 0],
  },
  {
    id: "z-positive",
    label: "Z+",
    direction: [0, 0, 1],
    position: [0, 24, LABEL_DISTANCE],
  },
  {
    id: "z-negative",
    label: "Z-",
    direction: [0, 0, -1],
    position: [0, 24, -LABEL_DISTANCE],
  },
];

export default function WorldAxesDebug() {
  const arrows = useMemo(
    () =>
      AXES.map(({ direction }) => {
        const arrow = new THREE.ArrowHelper(
          new THREE.Vector3(...direction),
          new THREE.Vector3(),
          AXIS_LENGTH,
          AXIS_COLOR,
          500,
          320,
        );
        for (const object of [arrow.line, arrow.cone]) {
          object.renderOrder = 30;
          object.material.transparent = false;
          object.material.opacity = 1;
          object.material.depthTest = false;
          object.material.depthWrite = false;
          object.material.toneMapped = false;
        }
        return arrow;
      }),
    [],
  );

  useEffect(
    () => () => {
      for (const arrow of arrows) {
        arrow.line.geometry.dispose();
        arrow.line.material.dispose();
        arrow.cone.geometry.dispose();
        arrow.cone.material.dispose();
      }
    },
    [arrows],
  );

  return (
    <group position={[CENTER_X, AXIS_HEIGHT, CENTER_Z]}>
      {arrows.map((arrow, index) => (
        <primitive key={AXES[index].id} object={arrow} />
      ))}
      <mesh>
        <sphereGeometry args={[85, 16, 16]} />
        <meshBasicMaterial
          color={AXIS_COLOR}
          transparent={false}
          opacity={1}
          depthTest={false}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {AXES.map((axis) => (
        <Html
          key={axis.id}
          center
          position={axis.position}
          style={{ pointerEvents: "none" }}
        >
          <div
            style={{
              background: "rgba(0, 0, 0, 0.8)",
              border: "2px solid #fff",
              borderRadius: "4px",
              color: "#fff",
              fontFamily: "sans-serif",
              fontSize: "13px",
              fontWeight: 700,
              padding: "4px 7px",
              whiteSpace: "nowrap",
            }}
          >
            {axis.label}
          </div>
        </Html>
      ))}
    </group>
  );
}
