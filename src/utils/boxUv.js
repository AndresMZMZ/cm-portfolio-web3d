import { BufferAttribute } from "three";

// Corrige las UV (coordenadas de textura) del RoundedBox de drei.
// drei construye el RoundedBox con un ExtrudeGeometry, cuyas UV están en unidades del mundo (por ejemplo de -10 a 10)
// y no de 0 a 1: por eso cada cara mostraba un solo píxel de la textura, como un color liso.
// Aquí se reemplazan por una proyección cúbica: cada cara toma la normal dominante y muestra la textura completa,
// derecha y sin espejo, vista desde fuera. Se llama una vez, después de que drei centre la geometría y calcule sus normales.
// Nombres en inglés: applyBoxUv (aplicar UV de caja). Puedes renombrarlo a tu gusto.
export function applyBoxUv(geometry) {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const size = Math.max(max.x - min.x, max.y - min.y, max.z - min.z); // Arista del cubo
  const centerX = (min.x + max.x) / 2;
  const centerY = (min.y + max.y) / 2;
  const centerZ = (min.z + max.z) / 2;
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  let uv = geometry.attributes.uv;
  if (!uv) {
    uv = new BufferAttribute(new Float32Array(position.count * 2), 2);
    geometry.setAttribute("uv", uv);
  }

  for (let i = 0; i < position.count; i += 1) {
    const x = (position.getX(i) - centerX) / size + 0.5;
    const y = (position.getY(i) - centerY) / size + 0.5;
    const z = (position.getZ(i) - centerZ) / size + 0.5;
    const nx = normal.getX(i);
    const ny = normal.getY(i);
    const nz = normal.getZ(i);
    const ax = Math.abs(nx);
    const ay = Math.abs(ny);
    const az = Math.abs(nz);
    if (az >= ax && az >= ay) {
      uv.setXY(i, nz > 0 ? x : 1 - x, y); // Caras +Z y -Z
    } else if (ax >= ay) {
      uv.setXY(i, nx > 0 ? 1 - z : z, y); // Caras +X y -X
    } else {
      uv.setXY(i, x, ny > 0 ? 1 - z : z); // Tapa y base
    }
  }
  uv.needsUpdate = true;
}
