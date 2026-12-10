/** MapLibre remove disposes workers/listeners; explicitly lose the captured context too. */
export function releaseMap(map: { getCanvas(): HTMLCanvasElement; remove(): void }) {
  const canvas=map.getCanvas();
  const gl=(canvas.getContext('webgl2') || canvas.getContext('webgl')) as WebGLRenderingContext | null;
  map.remove();
  if(gl && !gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
  return gl;
}
