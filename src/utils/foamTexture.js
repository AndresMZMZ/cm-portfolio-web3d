import * as THREE from "three";

function smoothstep(edge0, edge1, value) {
  const t = THREE.MathUtils.clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function periodicNoise(u, frequency, seed) {
  const position = u * frequency;
  const index = Math.floor(position);
  const fraction = position - index;
  const blend = fraction * fraction * (3 - 2 * fraction);
  const randomAt = (sample) => {
    const wrapped = ((sample % frequency) + frequency) % frequency;
    const value = Math.sin((wrapped + seed) * 127.1) * 43758.5453;
    return value - Math.floor(value);
  };
  return THREE.MathUtils.lerp(randomAt(index), randomAt(index + 1), blend) * 2 - 1;
}

function applyOrganicEdges(ctx, width, height, seed) {
  const image = ctx.getImageData(0, 0, width, height);
  const pixels = image.data;

  for (let x = 0; x < width; x++) {
    const u = x / width;
    const upperNoise =
      periodicNoise(u, 5, seed) * 0.55 +
      periodicNoise(u, 13, seed + 17) * 0.3 +
      periodicNoise(u, 29, seed + 37) * 0.15;
    const lowerNoise =
      periodicNoise(u, 7, seed + 53) * 0.55 +
      periodicNoise(u, 17, seed + 71) * 0.3 +
      periodicNoise(u, 31, seed + 97) * 0.15;
    const upperInset = 0.12 + upperNoise * 0.075;
    const lowerInset = 0.12 + lowerNoise * 0.075;
    const transition = 0.055;

    for (let y = 0; y < height; y++) {
      const v = (y + 0.5) / height;
      const upper = smoothstep(upperInset - transition, upperInset + transition, v);
      const lower = smoothstep(lowerInset - transition, lowerInset + transition, 1 - v);
      const alphaIndex = (y * width + x) * 4 + 3;
      pixels[alphaIndex] *= upper * lower;
    }
  }

  ctx.putImageData(image, 0, 0);
}

function drawSternPattern(ctx, width, height) {
  const core = ctx.createLinearGradient(0, 0, 0, height);
  core.addColorStop(0, "rgba(255, 255, 255, 0.08)");
  core.addColorStop(0.16, "rgba(255, 255, 255, 0.2)");
  core.addColorStop(0.32, "rgba(255, 255, 255, 0.42)");
  core.addColorStop(0.44, "rgba(255, 255, 255, 0.72)");
  core.addColorStop(0.56, "rgba(255, 255, 255, 0.72)");
  core.addColorStop(0.68, "rgba(255, 255, 255, 0.42)");
  core.addColorStop(0.84, "rgba(255, 255, 255, 0.2)");
  core.addColorStop(1, "rgba(255, 255, 255, 0.08)");
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, width, height);
}

function punchBubbleGaps(ctx, width, height, count) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < count; i++) {
    const x = THREE.MathUtils.seededRandom() * width;
    const y = height * (0.12 + THREE.MathUtils.seededRandom() * 0.76);
    const radiusX = 1.2 + THREE.MathUtils.seededRandom() * 3.2;
    const radiusY = 1 + THREE.MathUtils.seededRandom() * 2.4;
    const alpha = 0.3 + THREE.MathUtils.seededRandom() * 0.55;
    const rotation = (THREE.MathUtils.seededRandom() - 0.5) * 0.8;

    for (const offset of [-width, 0, width]) {
      const gap = ctx.createRadialGradient(
        x + offset,
        y,
        0,
        x + offset,
        y,
        Math.max(radiusX, radiusY),
      );
      gap.addColorStop(0, `rgba(0, 0, 0, ${alpha})`);
      gap.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = gap;
      ctx.beginPath();
      ctx.ellipse(
        x + offset,
        y,
        radiusX,
        radiusY,
        rotation,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  ctx.restore();
}

// Textura repetible de espuma con bordes orgánicos y encaje de burbujas en la estela de popa.
export function createFoamTexture({ width, height, bubbles, seed, pattern = "foam" }) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  const baseAlpha = pattern === "stern" ? 0.12 : 0.58;
  ctx.fillStyle = `rgba(255, 255, 255, ${baseAlpha})`;
  ctx.fillRect(0, 0, width, height);

  if (pattern === "stern") drawSternPattern(ctx, width, height);

  // seededRandom(seed) fija la semilla global; las llamadas siguientes sin argumento continúan esa secuencia.
  THREE.MathUtils.seededRandom(seed);
  const bubbleCount = pattern === "stern" ? Math.round(bubbles * 2.2) : bubbles;
  for (let i = 0; i < bubbleCount; i++) {
    const x = THREE.MathUtils.seededRandom() * width;
    const y = THREE.MathUtils.seededRandom() * height;
    const radius = 1.5 + THREE.MathUtils.seededRandom() * THREE.MathUtils.seededRandom() * 9;
    const alpha = 0.55 + THREE.MathUtils.seededRandom() * 0.4;
    const color =
      THREE.MathUtils.seededRandom() < 0.28 ? "194, 245, 255" : "255, 255, 255";
    // Se dibuja también desplazada un ancho a cada lado para que la textura se repita sin costura.
    for (const offset of [-width, 0, width]) {
      const gradient = ctx.createRadialGradient(x + offset, y, 0, x + offset, y, radius);
      gradient.addColorStop(0, `rgba(${color}, ${alpha})`);
      gradient.addColorStop(0.62, `rgba(${color}, ${alpha * 0.55})`);
      gradient.addColorStop(1, `rgba(${color}, 0)`);
      ctx.fillStyle = gradient;
      ctx.fillRect(x + offset - radius, y - radius, radius * 2, radius * 2);
    }
  }

  if (pattern === "stern") {
    punchBubbleGaps(ctx, width, height, Math.round(bubbles * 0.65));
  }
  applyOrganicEdges(ctx, width, height, seed);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping; // Se repite a lo largo de la cinta
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}