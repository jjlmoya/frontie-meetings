const vertex = `
attribute vec2 uv;
varying vec2 tile;
void main() {
  tile = uv;
  gl_Position = vec4((uv.x*2.-1.)*.95,(1.-uv.y*2.)*.95-.03,0.,1.);
}`;
const fragment = `
precision mediump float;
varying vec2 tile;
uniform sampler2D sprite;
uniform sampler2D openLip;
uniform vec4 lipRect;
uniform float useDrawnLip;
uniform float mouth;
uniform vec4 muzzle;
uniform float arch;
void main(){
  vec4 original = texture2D(sprite,tile);
  if (mouth < .035) { gl_FragColor = original; return; }
  if (useDrawnLip > .5) {
    vec2 region = (tile-lipRect.xy)/lipRect.zw;
    vec2 edge = min(region,1.-region);
    float mask = smoothstep(.015,.16,min(edge.x,edge.y));
    vec4 drawn = texture2D(openLip,region);
    float blend = smoothstep(.07,.66,mouth)*mask*drawn.a;
    gl_FragColor = vec4(mix(original.rgb,drawn.rgb,blend),original.a);
    return;
  }
  vec2 local = tile-muzzle.xy;
  float x = local.x / muzzle.z;
  float opening = clamp(mouth,0.,1.);
  float width = .88 + opening*.12;
  float spread = max(0.,1.-pow(abs(x)/width,2.));
  float lip = muzzle.w*local.x + arch*x*x;
  float y = local.y-lip;
  float lower = opening*.0105*pow(spread,1.3);
  // The cut follows the drawn lip and tapers to zero at its two original corners.
  float lowerArea = smoothstep(lower-.001,lower+.001,y);
  float lowerLipShift = lower * lowerArea * (1.-smoothstep(lower+.002,.026,y));
  vec4 shifted = texture2D(sprite,tile-vec2(0.,lowerLipShift));
  float inside = smoothstep(-.001,.0008,y) * (1.-lowerArea);
  inside *= smoothstep(.0007,.0025,lower) * original.a;
  float floorLight = smoothstep(.43,.88,y/max(.0025,lower));
  vec3 cavity = mix(vec3(.035,.020,.035),vec3(.103,.057,.073),floorLight*.75);
  gl_FragColor = vec4(mix(shifted.rgb,cavity,inside),original.a);
}`;

export function attachDuelPuppet(canvas: HTMLCanvasElement, source: string, light: boolean) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
  if (!gl) return null;
  const program = gl.createProgram();
  if (!program) return null;
  function attach(type: number, code: string) {
    const shader = gl!.createShader(type);
    if (!shader) return;
    gl!.shaderSource(shader, code);
    gl!.compileShader(shader);
    gl!.attachShader(program!, shader);
    gl!.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, vertex);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  const values = [0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1];
  const buffer = gl.createBuffer();
  const texture = gl.createTexture();
  const turnedTexture = gl.createTexture();
  const gestureTexture = gl.createTexture();
  const braceTexture = gl.createTexture();
  const counterTexture = gl.createTexture();
  const yieldTexture = gl.createTexture();
  const lipTexture = gl.createTexture();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);
  gl.useProgram(program);
  const position = gl.getAttribLocation(program, 'uv');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const mouthUniform = gl.getUniformLocation(program, 'mouth');
  const muzzleUniform = gl.getUniformLocation(program, 'muzzle');
  const archUniform = gl.getUniformLocation(program, 'arch');
  const lipEnabledUniform = gl.getUniformLocation(program, 'useDrawnLip');
  const lipRectUniform = gl.getUniformLocation(program, 'lipRect');
  gl.uniform1i(gl.getUniformLocation(program, 'openLip'), 1);
  const lipBox = light ? [378, 276, 55, 45] : [242, 312, 64, 45];
  gl.uniform4f(lipRectUniform, lipBox[0] / 660, lipBox[1] / 990, lipBox[2] / 660, lipBox[3] / 990);
  function load(path: string, target: WebGLTexture | null) {
    const image = new Image();
    const frame = { image, ready: false, target };
    image.onload = () => {
      gl!.activeTexture(gl!.TEXTURE0);
      gl!.bindTexture(gl!.TEXTURE_2D, target);
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, image);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
      frame.ready = true;
    };
    image.src = path;
    return frame;
  }
  const main = load(source, texture);
  const turned = load(source.replace('.webp', '-turn.webp'), turnedTexture);
  const gesture = load(source.replace('.webp', '-gesture.webp'), gestureTexture);
  const brace = load(source.replace('.webp', '-brace.webp'), braceTexture);
  const counter = load(source.replace('.webp', '-counter.webp'), counterTexture);
  const yielding = load(source.replace('.webp', '-yield.webp'), yieldTexture);
  const poses = [main, turned, gesture, brace, counter, yielding];
  const lip = load(source.replace('.webp', '-lip.webp'), lipTexture);
  // Coordinates follow the center, half width, slope and curvature of each drawn lip.
  const muzzles = light
    ? [[.618,.294,.032,-.12,.001],[.560,.266,.035,.01,.009],[.592,.300,.034,-.24,.003],[.669,.317,.025,-.31,-.001],[.623,.288,.025,-.22,.002],[.595,.286,.024,-.22,.002]]
    : [[.410,.328,.039,.14,.012],[.507,.334,.051,-.01,.012],[.476,.300,.033,.08,.008],[.347,.560,.026,.13,.006],[.335,.267,.027,.51,.008],[.414,.323,.028,.13,.006]];
  return {
    draw(mouth: number, pose: number) {
      if (!main.ready) return;
      const index = poses[pose]?.ready ? pose : 0;
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, lip.ready ? lipTexture : poses[index].target);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, poses[index].target);
      gl.uniform1f(lipEnabledUniform, index === 0 && lip.ready ? 1 : 0);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const [x, y, width, slope, arch] = muzzles[index];
      gl.uniform1f(mouthUniform, mouth);
      gl.uniform4f(muzzleUniform, x, y, width, slope);
      gl.uniform1f(archUniform, arch);
      gl.drawArrays(gl.TRIANGLES, 0, values.length / 2);
      if (canvas.dataset.ready !== 'true') canvas.dataset.ready = 'true';
      if (canvas.dataset.pose !== String(index)) canvas.dataset.pose = String(index);
    },
    dispose() {
      for (const pose of poses) {
        pose.image.onload = null;
        gl.deleteTexture(pose.target);
      }
      lip.image.onload = null;
      gl.deleteTexture(lipTexture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
