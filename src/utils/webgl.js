// Comprueba si el navegador ofrece WebGL 2 (HU31). Three.js r163 en adelante exige WebGL 2.
// Crea un canvas temporal, pide el contexto "webgl2" y lo libera de inmediato para no gastar uno de los contextos del navegador.
// Nombres en inglés: has (tiene), canvas (lienzo), gl (contexto gráfico).
export function hasWebGL2() {
  try {
    if (!window.WebGL2RenderingContext) return false;
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}