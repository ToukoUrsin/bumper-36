/** the GPU's name, read once from one throwaway context and shared (round 18 boot: a second probe context cost 0.5 s on software
 *  GL; main's tier pick and the view's antialias choice both read this one). The probe context is let go a few seconds later. */
let _info: { name: string; soft: boolean } | null = null;
export function gpuProbe(): { name: string; soft: boolean } {
  if (_info) return _info;
  let name = '';
  try {
    const c = document.createElement('canvas'); const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (gl) { const ext = gl.getExtension('WEBGL_debug_renderer_info'); name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); setTimeout(() => gl.getExtension('WEBGL_lose_context')?.loseContext(), 4000); }
    else name = 'none';
  } catch { name = 'none'; }
  return _info = { name, soft: /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name) };
}
