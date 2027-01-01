// Texture painters are shared by the worker and the main-thread renderer.
export function textureCanvas() {
  return typeof document === 'undefined'
    ? new OffscreenCanvas(1, 1)
    : document.createElement('canvas');
}
