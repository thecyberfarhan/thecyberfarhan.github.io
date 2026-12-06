// Whether to load a 3D scene at all: WebGL2, a real pointer, room for it, and motion allowed. Kept apart from
// the scenes themselves so checking costs nothing and Three.js only downloads when the answer is yes.
export function capable(reduced: boolean) {
  if (reduced || !matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)').matches) return false;
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}
