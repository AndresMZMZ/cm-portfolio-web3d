function injectLogDepthAfterPosition(src) {
  const shader = src.replace(
    /(gl_Position\s*=[^;]+;)/g,
    "$1\n#include <logdepthbuf_vertex>",
  );
  if (shader === src) {
    throw new Error("Log-depth vertex shader must assign gl_Position.");
  }
  return shader;
}

function injectLogDepthIntoMain(src) {
  const shader = src.replace(
    /void\s+main\s*\(\s*\)\s*\{/,
    (match) => `${match}\n#include <logdepthbuf_fragment>`,
  );
  if (shader === src) {
    throw new Error("Log-depth fragment shader must define void main().");
  }
  return shader;
}

export const logDepthVertex = (src) =>
  `#include <common>\n#include <logdepthbuf_pars_vertex>\n${injectLogDepthAfterPosition(src)}`;

export const logDepthFragment = (src) =>
  `#include <common>\n#include <logdepthbuf_pars_fragment>\n${injectLogDepthIntoMain(src)}`;
