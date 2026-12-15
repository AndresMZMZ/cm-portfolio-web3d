import * as THREE from "three";

let smokeTexture;

export function getSmokeTexture() {
  if (smokeTexture) return smokeTexture;

  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo crear la textura procedural del humo.");

  for (let index = 0; index < 9; index += 1) {
    const x = 25 + ((index * 47) % 80);
    const y = 24 + ((index * 67) % 80);
    const radius = 20 + ((index * 19) % 25);
    const gradient = context.createRadialGradient(x, y, 2, x, y, radius);
    gradient.addColorStop(0, "rgba(255,255,255,0.62)");
    gradient.addColorStop(0.55, "rgba(255,255,255,0.34)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  for (let index = 0; index < 420; index += 1) {
    const x = (index * 73) % 128;
    const y = (index * 41) % 128;
    const alpha = ((index * 29) % 9) / 100;
    context.fillStyle = `rgba(255,255,255,${alpha})`;
    context.fillRect(x, y, 1 + (index % 3), 1 + (index % 2));
  }

  smokeTexture = new THREE.CanvasTexture(canvas);
  smokeTexture.colorSpace = THREE.SRGBColorSpace;
  return smokeTexture;
}
