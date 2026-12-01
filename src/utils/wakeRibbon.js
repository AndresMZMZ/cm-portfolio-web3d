import * as THREE from "three";

// Cintas (ribbons) para la estela (HU10): una tira de triángulos con dos vértices por sección (borde izquierdo y derecho),
// color por vértice con alpha (RGBA) y coordenadas UV. Se crea una vez y se reescribe cada frame sin crear objetos nuevos.
// Nombres en inglés: ribbon (cinta), section (sección), perp (perpendicular), halfWidth (semiancho).
export function createRibbon(sectionCount) {
  const vertexCount = sectionCount * 2;
  const positions = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 4); // r, g, b, alpha
  const uvs = new Float32Array(vertexCount * 2);

  // Dos triángulos por tramo entre secciones consecutivas
  const indices = new Uint16Array((sectionCount - 1) * 6);
  for (let s = 0; s < sectionCount - 1; s++) {
    const a = s * 2;
    indices.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], s * 6);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 4).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2).setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  return { geometry, positions, colors, uvs };
}

// Escribe la sección index: centro (x, y, z), dirección unitaria (dirX, dirZ) de la cinta, semiancho, color RGBA y coordenada u de la textura.
export function writeSection(ribbon, index, x, y, z, dirX, dirZ, halfWidth, r, g, b, a, u) {
  const { positions, colors, uvs } = ribbon;
  const perpX = -dirZ; // Perpendicular a la dirección, sobre el plano XZ
  const perpZ = dirX;

  const p = index * 6;
  positions[p] = x + perpX * halfWidth;
  positions[p + 1] = y;
  positions[p + 2] = z + perpZ * halfWidth;
  positions[p + 3] = x - perpX * halfWidth;
  positions[p + 4] = y;
  positions[p + 5] = z - perpZ * halfWidth;

  const c = index * 8;
  colors[c] = r;
  colors[c + 1] = g;
  colors[c + 2] = b;
  colors[c + 3] = a;
  colors[c + 4] = r;
  colors[c + 5] = g;
  colors[c + 6] = b;
  colors[c + 7] = a;

  const t = index * 4;
  uvs[t] = u;
  uvs[t + 1] = 0;
  uvs[t + 2] = u;
  uvs[t + 3] = 1;
}

// Avisa a Three.js que los buffers cambiaron; se llama una vez por cinta al terminar de escribir todas sus secciones.
export function finishRibbon(ribbon) {
  const { attributes } = ribbon.geometry;
  attributes.position.needsUpdate = true;
  attributes.color.needsUpdate = true;
  attributes.uv.needsUpdate = true;
}