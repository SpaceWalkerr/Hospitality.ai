/**
 * A sheet of paper you can lift.
 *
 * The sheet is a fine mesh rolled around a cylinder. Everything about the roll
 * follows from two points: the corner being held (in the sheet) and where it
 * is being held (on the page). So dragging is one-to-one by construction, and
 * scrolling, letting go and the entrance are all just other ways of moving the
 * second point.
 *
 *   u       distance of a bit of paper past the fold line
 *   u <= 0  still lying flat
 *   0..s0   wrapped round the cylinder
 *   > s0    turned over and heading back, rising slightly off the page
 *
 * Shadows are worked out per pixel from the same roll rather than drawn from a
 * second render pass: for any point on the page we can ask which bit of paper
 * is above it, how high, and how far inside the sheet's edge.
 *
 * Nothing runs unless something is moving. No library, no build step, no eval,
 * so it works under the site's content security policy.
 */

export type Vec = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };

/** How far round the paper goes before it runs straight. Just short of flat. */
const TURN = (171 * Math.PI) / 180;
/** Distance from the reader's eye to the page, in CSS pixels. */
const EYE = 2300;

const VERT = `#version 300 es
in vec2 a_uv;
uniform vec2 u_view, u_origin, u_size, u_n, u_f;
uniform float u_r, u_turn, u_eye;
out vec2 v_q;
void main() {
  vec2 q = u_origin + a_uv * u_size;
  float u = dot(q - u_f, u_n);
  float s0 = u_r * u_turn;
  float along = u, z = 0.0;
  if (u > s0) {
    float e = u - s0;
    along = u_r * sin(u_turn) + e * cos(u_turn);
    z = u_r * (1.0 - cos(u_turn)) + e * sin(u_turn);
  } else if (u > 0.0) {
    float t = u / u_r;
    along = u_r * sin(t);
    z = u_r * (1.0 - cos(t));
  }
  vec2 p = q + u_n * (along - u);
  float w = (u_eye - z) / u_eye;
  vec2 c = u_view * 0.5;
  vec2 s = c + (p - c) / w;
  vec2 ndc = vec2(s.x / u_view.x * 2.0 - 1.0, 1.0 - s.y / u_view.y * 2.0);
  gl_Position = vec4(ndc * w, -z / 4000.0 * w, w);
  v_q = q;
}`;

/** Shared by both fragment shaders: what is above this point of the page? */
const CAST = `
uniform vec2 u_origin, u_size, u_n, u_f;
uniform float u_r, u_turn;
float sheetEdge(vec2 q) {
  vec2 d = abs(q - (u_origin + u_size * 0.5)) - u_size * 0.5;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
/* x: distance along the paper, y: height above the page. */
vec2 above(float a) {
  float turned = u_r * sin(u_turn);
  if (a <= turned) {
    float e = (a - turned) / cos(u_turn);
    return vec2(u_r * u_turn + e, u_r * (1.0 - cos(u_turn)) + e * sin(u_turn));
  }
  if (a <= u_r) {
    float t = 3.14159265 - asin(clamp(a / u_r, -1.0, 1.0));
    return vec2(u_r * t, u_r * (1.0 - cos(t)));
  }
  return vec2(u_r * 1.5707963 + (a - u_r), u_r);
}
/* The side still rising: flat paper before the fold, then the near wall of the
   roll. */
vec2 rising(float a) {
  if (a <= 0.0) return vec2(a, 0.0);
  float t = asin(min(a / u_r, 1.0));
  return vec2(u_r * t + max(a - u_r, 0.0), u_r * (1.0 - cos(t)));
}
const vec2 LEAN = vec2(0.30, 0.46);
float soft(vec2 q, float a, vec2 m) {
  float edge = max(sheetEdge(q + u_n * (m.x - a)), a - u_r);
  float blur = 5.0 + 0.42 * m.y;
  return (1.0 - smoothstep(-blur, blur * 1.25, edge)) / (1.0 + m.y * 0.0042);
}
/* Shade thrown by the turned-over part of the sheet on a point of the page. */
float umbra(vec2 p) {
  float h = above(dot(p - u_f, u_n)).y;
  h = above(dot(p - LEAN * h - u_f, u_n)).y;
  vec2 q = p - LEAN * h;
  float a = dot(q - u_f, u_n);
  return soft(q, a, above(a));
}
/* The same for the part that has not turned over yet. */
float contact(vec2 p) {
  float h = rising(dot(p - u_f, u_n)).y;
  vec2 q = p - vec2(1.5, 3.5) - LEAN * h;
  float a = dot(q - u_f, u_n);
  return soft(q, a, rising(a));
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v_q;
uniform sampler2D u_tex;
uniform vec3 u_paper, u_carbon, u_lit;
uniform float u_night;
out vec4 o;
${CAST}
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  float u = dot(v_q - u_f, u_n);
  float t = clamp(u / u_r, 0.0, u_turn);
  vec3 n = vec3(-u_n * sin(t), cos(t));
  vec3 light = normalize(vec3(-0.42, -0.62, 1.0));
  vec3 tex = texture(u_tex, (v_q - u_origin) / u_size).rgb;
  float rim = 1.0 - smoothstep(0.4, 1.7, -sheetEdge(v_q));
  vec3 c;
  if (gl_FrontFacing) {
    float lam = dot(n, light) / light.z;
    float shade = mix(0.66, 1.0, smoothstep(-0.1, 1.0, lam));
    shade += 0.05 * smoothstep(1.0, 1.25, lam);
    c = tex * shade;
    if (u <= 0.0) c *= 1.0 - (0.44 + 0.2 * u_night) * umbra(v_q);
    c = mix(c, c * 0.86, rim * 0.6);
  } else {
    /* The carbon side: waxy, faintly creased, and carrying a mirror image of
       everything that was ever pressed through it. */
    vec2 g = v_q * vec2(0.013, 0.021);
    float a = noise(g), b = noise(g * 3.1 + 7.0);
    n.xy += (vec2(noise(g + vec2(0.6, 0.0)) - a, noise(g + vec2(0.0, 0.6)) - a)) * 0.16;
    n.xy += (vec2(noise(g * 3.1 + 7.0 + vec2(0.6, 0.0)) - b, noise(g * 3.1 + 7.0 + vec2(0.0, 0.6)) - b)) * 0.05;
    vec3 m = -normalize(n);
    vec3 h = normalize(light + vec3(0.0, 0.0, 1.0));
    /* A window somewhere down to the left: it only ever shows in the wax. */
    vec3 h2 = normalize(vec3(-0.44, 0.40, 0.92));
    float diff = max(dot(m, light), 0.0);
    float gloss = pow(max(dot(m, h), 0.0), 90.0) + 0.9 * pow(max(dot(m, h2), 0.0), 70.0);
    float sheen = pow(max(dot(m, h), 0.0), 9.0) + 0.5 * pow(max(dot(m, h2), 0.0), 7.0);
    float mark = smoothstep(0.16, 0.6, distance(tex, u_paper));
    c = u_carbon * (0.42 + 0.72 * diff);
    c += u_lit * (0.30 * sheen + 0.16 * mark * (0.4 + diff));
    c += vec3(0.86, 0.90, 1.0) * gloss * 0.55;
    c *= 0.94 + 0.12 * a;
    c = mix(c, mix(u_paper, vec3(1.0), 0.2), rim * 0.85);
  }
  o = vec4(c, 1.0);
}`;

const SHADE_VERT = `#version 300 es
in vec2 a_uv;
uniform vec2 u_view;
out vec2 v_p;
void main() {
  v_p = a_uv * u_view;
  gl_Position = vec4(a_uv.x * 2.0 - 1.0, 1.0 - a_uv.y * 2.0, 0.0, 1.0);
}`;

const SHADE_FRAG = `#version 300 es
precision highp float;
in vec2 v_p;
uniform vec3 u_shadow;
uniform float u_depth;
out vec4 o;
${CAST}
void main() {
  float s = (1.0 - (1.0 - 0.6 * umbra(v_p)) * (1.0 - 0.46 * contact(v_p))) * u_depth;
  o = vec4(u_shadow * s, s);
}`;

export type Palette = {
  paper: [number, number, number];
  carbon: [number, number, number];
  lit: [number, number, number];
  shadow: [number, number, number];
  night: boolean;
};

type Program = { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };

/** How far along the page the paper has travelled at distance `u` past the fold. */
function travelled(u: number, r: number) {
  const s0 = r * TURN;
  if (u <= 0) return u;
  if (u <= s0) return r * Math.sin(u / r);
  return r * Math.sin(TURN) + (u - s0) * Math.cos(TURN);
}
function heightAt(u: number, r: number) {
  const s0 = r * TURN;
  if (u <= 0) return 0;
  if (u <= s0) return r * (1 - Math.cos(u / r));
  return r * (1 - Math.cos(TURN)) + (u - s0) * Math.sin(TURN);
}

export class PageCurl {
  private gl: WebGL2RenderingContext;
  private sheet: Program;
  private shade: Program;
  private meshVao: WebGLVertexArrayObject;
  private meshVerts: WebGLBuffer;
  private meshIndex: WebGLBuffer;
  private quadVao: WebGLVertexArrayObject;
  private meshCount = 0;
  private tex: WebGLTexture;
  private view = { w: 1, h: 1, dpr: 1 };
  private rect: Rect = { x: 0, y: 0, w: 1, h: 1 };
  private corner: Vec = { x: 0, y: 0 };
  private maxRadius = 70;
  private palette: Palette;

  /** Where the corner is held, in canvas pixels, and how fast it is moving. */
  private at: Vec = { x: 0, y: 0 };
  private vel: Vec = { x: 0, y: 0 };
  private goal: Vec = { x: 0, y: 0 };
  private stiffness = 1;
  private friction = 1;
  private held = false;

  private frame = 0;
  private last = 0;
  private running = true;

  onDraw: (() => void) | null = null;

  static create(canvas: HTMLCanvasElement, palette: Palette) {
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: "low-power",
      // Software rendering cannot keep this smooth; the flat version is better.
      failIfMajorPerformanceCaveat: true,
    });
    if (!gl || gl.isContextLost()) return null;
    // Some browsers hand back a software renderer without calling it slow.
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return null;
    }
    try {
      return new PageCurl(gl, palette);
    } catch (e) {
      if (process.env.NODE_ENV !== "production") console.error("Page curl:", e);
      return null;
    }
  }

  private constructor(gl: WebGL2RenderingContext, palette: Palette) {
    this.gl = gl;
    this.palette = palette;
    this.sheet = this.link(VERT, FRAG);
    this.shade = this.link(SHADE_VERT, SHADE_FRAG);
    this.meshVao = gl.createVertexArray()!;
    this.meshVerts = gl.createBuffer()!;
    this.meshIndex = gl.createBuffer()!;
    this.quadVao = gl.createVertexArray()!;
    this.tex = gl.createTexture()!;
    gl.bindVertexArray(this.quadVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.spring(0.4, 1);
  }

  private link(vs: string, fs: string): Program {
    const { gl } = this;
    const program = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
      }
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, "a_uv");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? "link");
    }
    const cache = new Map<string, WebGLUniformLocation | null>();
    return {
      program,
      at: (name) => {
        if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
        return cache.get(name)!;
      },
    };
  }

  /** Sizes the canvas and places the sheet in it. */
  layout(view: { w: number; h: number; dpr: number }, rect: Rect, corner: "bl" | "tl", maxRadius: number) {
    const { gl } = this;
    this.view = view;
    this.rect = rect;
    this.maxRadius = maxRadius;
    this.corner = { x: rect.x, y: corner === "bl" ? rect.y + rect.h : rect.y };
    const canvas = gl.canvas as HTMLCanvasElement;
    canvas.width = Math.round(view.w * view.dpr);
    canvas.height = Math.round(view.h * view.dpr);

    // Fine enough that the silhouette of the roll reads as a curve.
    const cols = Math.min(110, Math.ceil(rect.w / 7));
    const rows = Math.min(150, Math.ceil(rect.h / 7));
    const verts = new Float32Array((cols + 1) * (rows + 1) * 2);
    let v = 0;
    for (let y = 0; y <= rows; y++) {
      for (let x = 0; x <= cols; x++) {
        verts[v++] = x / cols;
        verts[v++] = y / rows;
      }
    }
    const index = new Uint16Array(cols * rows * 6);
    let i = 0;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const a = y * (cols + 1) + x;
        const b = a + cols + 1;
        index[i++] = a;
        index[i++] = b;
        index[i++] = a + 1;
        index[i++] = a + 1;
        index[i++] = b;
        index[i++] = b + 1;
      }
    }
    this.meshCount = index.length;
    gl.bindVertexArray(this.meshVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.meshVerts);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.meshIndex);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.wake();
  }

  print(face: HTMLCanvasElement, palette: Palette) {
    const { gl } = this;
    this.palette = palette;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, face);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    this.wake();
  }

  /* ---- moving the corner ----
     Positions are offsets from the sheet's own corner, so a resize never
     strands the paper halfway across the page. */

  private abs(offset: Vec): Vec {
    return { x: this.corner.x + offset.x, y: this.corner.y + offset.y };
  }
  get offset(): Vec {
    return { x: this.at.x - this.corner.x, y: this.at.y - this.corner.y };
  }

  /** response: seconds to get there. damping: 1 settles without overshoot. */
  private spring(response: number, damping: number) {
    const w = (2 * Math.PI) / response;
    this.stiffness = w * w;
    this.friction = 2 * damping * w;
  }

  jump(offset: Vec) {
    this.at = this.abs(offset);
    this.goal = { ...this.at };
    this.vel = { x: 0, y: 0 };
    this.wake();
  }
  moveTo(offset: Vec, response = 0.4, damping = 1) {
    this.goal = this.abs(offset);
    this.spring(response, damping);
    if (!this.held) this.wake();
  }
  /** A draught under the corner. */
  nudge(velocity: Vec) {
    this.vel = { x: this.vel.x + velocity.x, y: this.vel.y + velocity.y };
    this.wake();
  }
  hold() {
    this.held = true;
    this.vel = { x: 0, y: 0 };
  }
  drag(offset: Vec) {
    this.at = this.abs(offset);
    this.wake();
  }
  /** Lets go. The spring picks up at the hand's own speed. */
  release(velocity: Vec) {
    this.held = false;
    this.vel = velocity;
    this.wake();
  }

  pause() {
    this.running = false;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }
  resume() {
    this.running = true;
    this.wake();
  }
  private wake() {
    if (this.frame || !this.running) return;
    this.last = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.frame = 0;
    const dt = this.last ? Math.min(0.04, (now - this.last) / 1000) : 1 / 60;
    this.last = now;
    let moving = false;
    if (!this.held) {
      const steps = Math.max(1, Math.ceil(dt * 240));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        this.vel.x += (this.stiffness * (this.goal.x - this.at.x) - this.friction * this.vel.x) * h;
        this.vel.y += (this.stiffness * (this.goal.y - this.at.y) - this.friction * this.vel.y) * h;
        this.at.x += this.vel.x * h;
        this.at.y += this.vel.y * h;
      }
      moving =
        Math.hypot(this.goal.x - this.at.x, this.goal.y - this.at.y) > 0.15 ||
        Math.hypot(this.vel.x, this.vel.y) > 2;
      if (!moving) this.at = { ...this.goal };
    }
    this.draw();
    if (moving && this.running) this.frame = requestAnimationFrame(this.tick);
  };

  /** Works out the fold from the corner and where it is held. */
  private fold() {
    const dx = this.corner.x - this.at.x;
    const dy = this.corner.y - this.at.y;
    const pull = Math.hypot(dx, dy);
    if (pull < 0.75) return null;
    const n = { x: dx / pull, y: dy / pull };
    // A small lift is a tight curl; a long pull relaxes into a loose roll.
    const r = Math.min(this.maxRadius, 10 + pull * 0.17);
    // Solve u - travelled(u) = pull. It only ever increases, so bisect.
    let lo = 0;
    let hi = pull + r * 4;
    for (let i = 0; i < 34; i++) {
      const mid = (lo + hi) / 2;
      if (mid - travelled(mid, r) < pull) lo = mid;
      else hi = mid;
    }
    const u = (lo + hi) / 2;
    return { n, r, f: { x: this.corner.x - n.x * u, y: this.corner.y - n.y * u }, lift: heightAt(u, r) };
  }

  private draw() {
    const { gl, view, rect, palette } = this;
    if (gl.isContextLost()) return;
    const fold = this.fold() ?? {
      n: { x: -0.7071, y: 0.7071 },
      r: 10,
      // Parked well outside the sheet: everything lies flat.
      f: { x: this.corner.x - 9000, y: this.corner.y + 9000 },
      lift: 0,
    };
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const shared = ({ program, at }: Program) => {
      gl.useProgram(program);
      gl.uniform2f(at("u_view"), view.w, view.h);
      gl.uniform2f(at("u_origin"), rect.x, rect.y);
      gl.uniform2f(at("u_size"), rect.w, rect.h);
      gl.uniform2f(at("u_n"), fold.n.x, fold.n.y);
      gl.uniform2f(at("u_f"), fold.f.x, fold.f.y);
      gl.uniform1f(at("u_r"), fold.r);
      gl.uniform1f(at("u_turn"), TURN);
    };

    shared(this.shade);
    gl.uniform3fv(this.shade.at("u_shadow"), palette.shadow);
    gl.uniform1f(this.shade.at("u_depth"), palette.night ? 1.0 : 0.82);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.quadVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    shared(this.sheet);
    gl.uniform1f(this.sheet.at("u_eye"), EYE);
    gl.uniform3fv(this.sheet.at("u_paper"), palette.paper);
    gl.uniform3fv(this.sheet.at("u_carbon"), palette.carbon);
    gl.uniform3fv(this.sheet.at("u_lit"), palette.lit);
    gl.uniform1f(this.sheet.at("u_night"), palette.night ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform1i(this.sheet.at("u_tex"), 0);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.bindVertexArray(this.meshVao);
    gl.drawElements(gl.TRIANGLES, this.meshCount, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
    this.onDraw?.();
  }

  destroy() {
    this.pause();
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

/* ------------------------------------------------------------------ *
 * Printing the face of the sheet
 * ------------------------------------------------------------------ */

/** Reads a CSS colour as 0..1 channels. */
export function readColour(value: string): [number, number, number] {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = value;
  g.fillRect(0, 0, 1, 1);
  const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
  return [r / 255, gr / 255, b / 255];
}

/**
 * Copies the flat HTML sheet onto a canvas, word by word, at exactly the
 * positions the browser laid them out. The page stays the single source of
 * what the sheet says, and switching from one to the other cannot be seen.
 */
export function printSheet(sheet: HTMLElement, dpr: number): HTMLCanvasElement {
  const box = sheet.getBoundingClientRect();
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(box.width * dpr));
  canvas.height = Math.max(1, Math.round(box.height * dpr));
  const g = canvas.getContext("2d")!;
  g.scale(canvas.width / box.width, canvas.height / box.height);
  g.fillStyle = getComputedStyle(sheet).backgroundColor;
  g.fillRect(0, 0, box.width, box.height);
  g.textBaseline = "alphabetic";

  for (const el of sheet.querySelectorAll<HTMLElement>("[data-rule]")) {
    const r = el.getBoundingClientRect();
    g.fillStyle = getComputedStyle(el).backgroundColor;
    g.fillRect(r.left - box.left, r.top - box.top, r.width, r.height);
  }

  const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let owner: Element | null = null;
  let ascent = 0;
  /** Bottom of the block this text is cut off at, if it is cut off. */
  let floor = Infinity;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.nodeValue ?? "";
    if (!text.trim() || !node.parentElement) continue;
    if (node.parentElement !== owner) {
      owner = node.parentElement;
      const cs = getComputedStyle(owner);
      g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      g.fillStyle = cs.color;
      ascent = g.measureText("Hp").fontBoundingBoxAscent;
      floor = owner.closest("[data-clip]")?.getBoundingClientRect().bottom ?? Infinity;
    }
    for (const word of text.matchAll(/\S+/g)) {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const r = range.getClientRects()[0];
      if (!r || r.bottom > floor + 2) continue;
      g.fillText(word[0], r.left - box.left, r.top - box.top + ascent);
    }
  }
  return canvas;
}
