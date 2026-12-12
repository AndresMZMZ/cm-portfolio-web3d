import { BULLET } from "@/config/bullets";
import { SHIP_SPAWN_POSITION } from "@/config/ship";
import { MAP_DESTINATIONS, MAP_ROUTE_IDS } from "@/config/worldMap";
import { Line } from "@react-three/drei";
import * as THREE from "three";

const ROUTE_HEIGHT = BULLET.seaLevel + 14;
const ROUTE_COLOR = "#54f4ff";
const ARROW_COLOR = "#ffe45e";
const ARROW_LENGTH = 180;
const ARROWHEAD_SHAPE = new THREE.Shape();
ARROWHEAD_SHAPE.moveTo(-70, ARROW_LENGTH);
ARROWHEAD_SHAPE.lineTo(70, ARROW_LENGTH);
ARROWHEAD_SHAPE.lineTo(0, 0);
ARROWHEAD_SHAPE.closePath();
const ROUTE_POINTS = [
  [SHIP_SPAWN_POSITION[0], ROUTE_HEIGHT, SHIP_SPAWN_POSITION[2]],
  ...MAP_ROUTE_IDS.map((id) => {
    const destination = MAP_DESTINATIONS.find((item) => item.id === id);
    return [destination.x, ROUTE_HEIGHT, destination.z];
  }),
];
const ROUTE_CURVES = ROUTE_POINTS.slice(1).map((to, index) => {
  const from = ROUTE_POINTS[index];
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const length = Math.hypot(dx, dz);
  const offset = Math.min(1000, length * 0.15) * (index % 2 === 0 ? 1 : -1);
  const control = new THREE.Vector3(
    (from[0] + to[0]) / 2 - (dz / length) * offset,
    ROUTE_HEIGHT,
    (from[2] + to[2]) / 2 + (dx / length) * offset,
  );

  return new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(...from),
    control,
    new THREE.Vector3(...to),
  );
});
const ROUTE_LINE_POINTS = ROUTE_CURVES.flatMap((curve, index) =>
  curve.getPoints(24).slice(index === 0 ? 0 : 1),
);
const ROUTE_ARROWS = ROUTE_CURVES.map((curve, index) => {
  const progress = 0.7;
  const point = curve.getPoint(progress);
  const tangent = curve.getTangent(progress);

  return {
    id: MAP_ROUTE_IDS[index],
    position: [point.x, ROUTE_HEIGHT + 2, point.z],
    yaw: Math.atan2(tangent.x, tangent.z),
  };
});

export default function WorldRouteDebug() {
  return (
    <>
      <Line
        points={ROUTE_LINE_POINTS}
        color={ROUTE_COLOR}
        lineWidth={3}
        dashed
        dashSize={260}
        gapSize={180}
        transparent
        opacity={0.95}
        toneMapped={false}
      />
      {ROUTE_ARROWS.map((arrow) => (
        <mesh
          key={arrow.id}
          position={arrow.position}
          rotation={[-Math.PI / 2, arrow.yaw, 0]}
          renderOrder={21}
        >
          <shapeGeometry args={[ARROWHEAD_SHAPE]} />
          <meshBasicMaterial
            color={ARROW_COLOR}
            depthTest={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </>
  );
}
