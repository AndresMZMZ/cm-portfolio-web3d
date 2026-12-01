import * as THREE from "three";

// Textura de espuma procedural (HU10-1): burbujas blancas suaves sobre un fondo tenue, con bordes difuminados a lo ancho.
// Se genera con la semilla (seed) fija y con repetición horizontal sin costura. Quien la crea debe llamar a texture.dispose().
// Nombres en inglés: bubbles (burbujas), radius (radio), edge (borde).
export function createFoamTexture({ width, height, bubbles, seed }) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // Base tenue: la espuma nunca queda con huecos totalmente transparentes.
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  ctx.fillRect(0, 0, width, height);

  // seededRandom(seed) fija la semilla global; las llamadas siguientes sin argumento continúan esa secuencia.
  THREE.MathUtils.seededRandom(seed);
  for (let i = 0; i < bubbles; i++) {
    const x = THREE.MathUtils.seededRandom() * width;
    const y = THREE.MathUtils.seededRandom() * height;
    const radius = 2 + THREE.MathUtils.seededRandom() * THREE.MathUtils.seededRandom() * 10; // Más burbujas pequeñas que grandes
    const alpha = 0.25 + THREE.MathUtils.seededRandom() * 0.6;
    // Se dibuja también desplazada un ancho a cada lado para que la textura se repita sin costura.
    for (const offset of [-width, 0, width]) {
      const gradient = ctx.createRadialGradient(x + offset, y, 0, x + offset, y, radius);
      gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(x + offset - radius, y - radius, radius * 2, radius * 2);
    }
  }

  // Bordes suaves a lo ancho: destination-in conserva lo dibujado solo donde la máscara es opaca.
  ctx.globalCompositeOperation = "destination-in";
  const edge = ctx.createLinearGradient(0, 0, 0, height);
  edge.addColorStop(0, "rgba(0, 0, 0, 0)");
  edge.addColorStop(0.35, "rgba(0, 0, 0, 1)");
  edge.addColorStop(0.65, "rgba(0, 0, 0, 1)");
  edge.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, width, height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping; // Se repite a lo largo de la cinta
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}