import { human } from "./HologramHuman";
import * as T from "three";
import {
  type Atlas,
  buildSubject,
  sample,
  rgb,
  random,
  coast,
  accents,
  cos,
  sin,
} from "./HologramScenes";
const screen = `varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`;
// Volumetric filaments always run behind the subject. Their directions,
// wavelength and depth change continuously with the scroll position.
const silkVertex = `
uniform float clock,phase,shift,focus;
uniform vec2 cursor;
varying float alpha,grade;
void main(){
 float u=position.x,s=position.y,z=position.z;
 float t=clock*.42+phase*1.53;
 float x=(u-.5)*8.;
 float y=.42*sin(x*1.34-t+s*1.8)+.55*cos(t*.61+x*.68+s*2.)
  +(s-.5)*1.62+sin(t+z)*.26+cursor.y*.24+cursor.x*.14*x;
 float tilt=.38*sin(phase*1.63)+shift*.65;
 vec3 p=vec3(x*cos(tilt)-y*sin(tilt),y*cos(tilt)+x*sin(tilt),
  -2.2+.55*sin(x+t+s*2.6)+z*.22);
 grade=s+.18*sin(t+x*.62);
 float flame=pow(.5+.5*cos(u*14.-clock*1.8+s*2.),12.);
 alpha=(.101+.034*z+.21*flame+.075*focus)*
 (1.-smoothstep(.16,.48,abs(u-.5)))*sin(3.14159*s);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const silkFragment = `
varying float alpha,grade;
uniform vec3 accent;
void main(){
 vec3 flow=mix(vec3(.025,.77,.88),vec3(.43,.12,1.),smoothstep(.2,.8,grade));
 gl_FragColor=vec4(mix(flow,accent,.24),alpha);
}`;
const particleVertex = `
attribute vec3 target;
attribute float seed;
uniform float mixValue,clock,px,phase;
varying float alpha,hot;
void main(){
 float t=smoothstep(seed*.17,.82+seed*.18,mixValue);
 float h=sin(3.14159265*t);
 vec3 p=mix(position,target,t);
 float a=seed*68.+t*5.+p.y*1.92;
 float radius=h*(.68+seed*.74);
 p+=vec3(radius*cos(a),h*(sin(a*1.43)*.82+.34*sin(p.x*3.)),radius*sin(a));
 p.xz=mat2(cos(h*2.),-sin(h*2.),sin(h*2.),cos(h*2.))*p.xz;
 hot=seed;
 alpha=.78*smoothstep(.0,.26,mixValue)*(1.-smoothstep(.74,1.,mixValue));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 gl_PointSize=px*(1.1+seed*2.1);
}`;
const dustVertex = `
uniform float clock,phase,px,shift;
varying float alpha,hot;
void main(){
 float seed=position.x;
 float a=seed*74.+clock*position.z+phase*.41;
 float y=fract(position.y+clock*(.035+position.z*.068)+phase*.27)*5.-2.5;
 float r=(.06+seed*seed*2.45)*(1.-.15*abs(y))+.1*sin(y*2.2+a);
 vec3 p=vec3(cos(a)*r*1.31,y,-2.+sin(a)*r*.26);
 float f=.5+.5*sin(seed*586.+clock*2.25);
 float star=step(.921,fract(seed*157.));
 alpha=(.16+.41*f+.16*shift)*(1.-smoothstep(2.24,2.5,abs(y)));
 hot=fract(seed*14.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 gl_PointSize=px*(1.2+f*2.62+star*(1.+3.*f));
}`;
const sparks = `
uniform vec3 accent;uniform float negative;
varying float alpha,hot;
void main(){
 float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
 vec3 ink=mix(vec3(.04,.48,.95),mix(vec3(.54,.12,.9),accent,smoothstep(.7,1.,hot)),smoothstep(.25,.9,hot));
 gl_FragColor=vec4((ink+.43*exp(-18.*d*d))*(1.-negative*.15),alpha*(exp(-d*d*4.4)+.25*exp(-d*d*33.)));
}`;
const blur = `
varying vec2 q;uniform sampler2D src;uniform vec2 axis;uniform float gate;
vec4 tap(float n){
 vec4 c=texture2D(src,q+axis*n);
 return c*mix(1.,smoothstep(.49,.95,max(c.g,max(c.r,c.b))),gate);
}
void main(){gl_FragColor=tap(0.)*.227027+(tap(1.385)+tap(-1.385))*.316216+(tap(3.231)+tap(-3.231))*.07027;}
`;
const compose = `
varying vec2 q;uniform sampler2D src,glow;uniform float negative;
void main(){
 vec4 a=texture2D(src,q);
 vec3 halo=texture2D(glow,q).rgb*.52*(1.-negative);
 gl_FragColor=vec4(a.rgb+halo,min(1.,a.a+max(halo.g,max(halo.r,halo.b))*.84));
}`;
function release(root: T.Object3D) {
  const materials = new Set<T.Material>();
  root.traverse((o) => {
    if (
      o instanceof T.Mesh ||
      o instanceof T.LineSegments ||
      o instanceof T.Points
    ) {
      o.geometry.dispose();
      materials.add(o.material);
    }
  });
  materials.forEach((mat) => {
    if (mat instanceof T.ShaderMaterial) mat.uniforms.display?.value?.dispose();
    mat.dispose();
  });
}

export function start(
  host: HTMLElement,
  repaint: () => void,
  failure: () => void,
) {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    powerPreference: "high-performance",
  });
  if (!gl) throw new Error("WebGL 2 unavailable");
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    premultipliedAlpha: true,
  });
  renderer.setClearColor(0, 0);
  renderer.autoClear = true;
  renderer.debug.onShaderError = (_gl, _program, v, f) => {
    console.error(_gl.getShaderInfoLog(v), _gl.getShaderInfoLog(f));
    failure();
  };
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38.58, 1, 0.1, 48);
  camera.position.z = 10;
  const small = matchMedia("(max-width: 760px)").matches;
  const clock = { value: 0 },
    negative = { value: 0 },
    phase = { value: 0 },
    shift = { value: 0 },
    accent = { value: rgb(accents[0]) },
    px = { value: 1 },
    mixValue = { value: 0 };
  const focus = { value: 0 },
    cursor = { value: new T.Vector2() };
  const uniforms = {
    focus,
    cursor,
    clock,
    phase,
    shift,
    negative,
    accent,
    px,
    mixValue,
  };
  function field(v: string, f: string, extra: Record<string, T.IUniform> = {}) {
    return new T.ShaderMaterial({
      vertexShader: v,
      fragmentShader: f,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      uniforms: { ...uniforms, ...extra },
    });
  }
  const rig = new T.Group();
  scene.add(rig);
  const guide = human(clock);
  rig.add(guide.root);
  const fibers: number[] = [];
  const strands = small ? 36 : 68;
  for (let j = 0; j < strands; j++) {
    const s = (j + 0.5) / strands,
      z = Math.sin(173 * j);
    for (let k = 0; k < 100; k++)
      fibers.push(k / 100, s, z, (k + 1) / 100, s, z);
  }
  const silk = new T.LineSegments(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(fibers, 3),
    ),
    field(silkVertex, silkFragment),
  );
  silk.frustumCulled = false;
  silk.renderOrder = -4;
  rig.add(silk);
  const rnd = random(14);
  const dust = new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: (small ? 280 : 640) * 3 }, rnd),
      3,
    ),
  );
  const cloud = new T.Points(dust, field(dustVertex, sparks));
  cloud.frustumCulled = false;
  cloud.renderOrder = 5;
  rig.add(cloud);
  const count = small ? 4200 : 9200;
  const particles = new T.BufferGeometry();
  particles.setAttribute(
    "seed",
    new T.Float32BufferAttribute(Array.from({ length: count }, rnd), 1),
  );
  particles.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(count * 3), 3),
  );
  particles.setAttribute(
    "target",
    new T.BufferAttribute(new Float32Array(count * 3), 3),
  );
  const bridge = new T.Points(particles, field(particleVertex, sparks));
  bridge.renderOrder = 6;
  bridge.frustumCulled = false;
  rig.add(bridge);
  const subjects = new T.Group();
  rig.add(subjects);
  const cache = new Map<
    number,
    ReturnType<typeof buildSubject> & { samples: Float32Array }
  >();
  let atlas: Atlas = coast,
    prev = -1,
    disposed = false;
  const abort = new AbortController();
  function subject(i: number) {
    const hit = cache.get(i);
    if (hit) return hit;
    const s = buildSubject(i, atlas, clock, negative, focus);
    s.update(0, 0, 0, 1);
    const samples = sample(s.group, count, i + 96);
    if (portrait(i)) {
      const pos = guide.indexed.getAttribute("position");
      const rng = random(42);
      for (let k = 0; k < count; k++) {
        const point = new T.Vector3().fromBufferAttribute(
          pos,
          Math.floor(pos.count * rng()),
        );
        point
          .applyAxisAngle(new T.Vector3(0, 1, 0), poses[i])
          .toArray(samples, 3 * k);
      }
    }
    subjects.add(s.group);
    s.group.visible = false;
    const item = { ...s, samples };
    cache.set(i, item);
    return item;
  }
  if (location.protocol !== "file:")
    fetch("/hologram-world.json", { signal: abort.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((d: Atlas) => {
        if (disposed || !Array.isArray(d.points) || !Array.isArray(d.rings))
          return;
        atlas = d;
        for (const i of [5, 6, 7]) {
          const old = cache.get(i);
          if (old) {
            subjects.remove(old.group);
            release(old.group);
            cache.delete(i);
          }
        }
        prev = -1;

        repaint();
      })
      .catch(() => {
        /* Destination text and coordinate arcs remain available offline. */
      });
  const source = new T.WebGLRenderTarget(1, 1, {
    samples: renderer.capabilities.maxSamples >= 4 ? 4 : 0,
  });
  const tmp = new T.WebGLRenderTarget(1, 1, { depthBuffer: false }),
    bloom = tmp.clone();
  const post = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  function pass(f: string, u: Record<string, T.IUniform>) {
    return new T.ShaderMaterial({
      uniforms: u,
      vertexShader: screen,
      fragmentShader: f,
      depthTest: false,
      depthWrite: false,
    });
  }
  const axis = { value: new T.Vector2() };
  const blurMat = pass(blur, {
    src: { value: source.texture },
    axis,
    gate: { value: 1 },
  });
  const output = pass(compose, {
    src: { value: source.texture },
    glow: { value: bloom.texture },
    negative,
  });
  const full = new T.Mesh(new T.PlaneGeometry(2, 2), blurMat);
  full.frustumCulled = false;
  post.add(full);
  let width = 0,
    height = 0,
    quality = 1,
    speed = 0,
    seen = 0;
  function resize() {
    width = host.clientWidth;
    height = host.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    rig.scale.setScalar(1);
    px.value =
      Math.min(
        window.devicePixelRatio || 1,
        small ? 2 : 1.75,
        Math.sqrt(1950000 / (width * height)),
      ) * quality;
    const w = Math.ceil(width * px.value),
      h = Math.ceil(height * px.value);
    renderer.setSize(w, h, false);
    source.setSize(w, h);
    tmp.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
    bloom.setSize(tmp.width, tmp.height);
  }
  const colors = accents.map(rgb);
  // Camera azimuth, elevation, distance and composition width for each shot.
  const shots = [
    [0.1, 0.035, 5.32, 2.95],
    [-0.41, 0.062, 5.78, 3.1],
    [0.42, 0.33, 6.72, 5.95],
    [-0.45, 0.47, 6.69, 5.05],
    [0.24, 0.13, 6.25, 5.12],
    [-0.32, 0.24, 6.66, 5.85],
    [0.35, 0.2, 6.64, 4.54],
    [0, 0, 6.4, 4.53],
    [-0.23, 0.14, 6.2, 4.7],
    [0.24, 0.08, 5.65, 3.22],
  ];
  const poses = [-0.95, 0.06, 0.07, 0.04, 0, 0.1, 0, 0, -0.12, -0.22];
  const portrait = (k: number) => k === 0 || k === 1 || k === 9;
  const ease = (x: number) => T.MathUtils.smoothstep(x, 0, 1);
  function draw(
    progress: number,
    time: number,
    light: boolean,
    glass: boolean,
    x: number,
    y: number,
    drag: number,
    zoom: number,
    hover: number,
  ) {
    if (!width || !height || contextLost) return;
    const i = Math.min(8, Math.floor(progress)),
      j = i + 1;
    const f = progress - i,
      move = ease((f - 0.16) / 0.68),
      h = sin(Math.PI * move);
    const k = Math.round(progress),
      local = progress - k;
    const mix = (a: number, b: number) => T.MathUtils.lerp(a, b, move);
    const blend = (l: number) => mix(shots[i][l], shots[j][l]);
    clock.value = time;
    phase.value = progress;
    shift.value = h;
    negative.value = Number(light);
    mixValue.value = move;
    focus.value = zoom + 0.22 * hover;
    cursor.value.set(x, y);
    accent.value.copy(colors[i]).lerp(colors[j], move);
    if (i > 0 && prev !== i && move > 0 && move < 1) {
      const a = subject(i),
        b = subject(j);
      for (const [id, values] of [
        ["position", a.samples],
        ["target", b.samples],
      ] as const) {
        const attr = particles.getAttribute(id) as T.BufferAttribute;
        attr.set(values);
        attr.needsUpdate = true;
      }
      prev = i;
    }
    const isHead = portrait(k);
    const opening = i === 0;
    const spread = opening ? 0 : ease((Math.abs(local) - 0.18) / 0.32);
    const opacity = 1 - ease((spread - 0.27) / 0.73);
    bridge.visible = !opening && move > 0.001 && move < 0.999;
    cache.forEach((s) => (s.group.visible = false));
    guide.update(isHead ? opacity : 0, x, y, focus.value, glass);
    if (isHead) {
      const yaw = opening ? mix(poses[0], poses[1]) : poses[k];
      guide.root.rotation.set(
        -0.04 + 0.046 * sin(time * 0.58) - 0.11 * y,
        yaw +
          0.165 * sin(time * 0.42) +
          0.29 * x +
          drag +
          spread * 0.46 * Math.sign(local),
        0.025 * sin(time * 0.36),
        "YXZ",
      );
      guide.root.position.y = -0.065 + 0.028 * sin(time * 0.82);
      guide.root.scale.setScalar(1 - 0.12 * spread);
    } else {
      const entry = subject(k);
      entry.group.visible = opacity > 0.001;
      entry.group.rotation.set(
        0.086 * sin(time * 0.46) - 0.135 * y + spread * 0.23,
        poses[k] +
          drag +
          0.24 * x +
          0.094 * sin(time * 0.39) +
          local * 0.52 +
          spread * 0.39 * Math.sign(local),
        0,
      );
      entry.group.scale.setScalar(1 - 0.08 * spread);
      entry.update(time, spread, local, opacity * (glass ? 0.82 : 1));
    }
    const yaw =
      blend(0) +
      0.035 * sin(time * 0.29) +
      h * (i % 2 ? 0.19 : -0.23) -
      x * 0.052;
    const pitch = blend(1) + 0.022 * cos(time * 0.43) + 0.06 * h - 0.03 * y;
    const distance =
      Math.max(blend(2), blend(3) / (0.7 * camera.aspect)) *
      (1 - 0.1 * zoom - 0.024 * hover - (opening ? 0.024 : 0.105) * h);
    camera.position.set(
      sin(yaw) * cos(pitch) * distance,
      sin(pitch) * distance,
      cos(yaw) * cos(pitch) * distance,
    );
    camera.lookAt(0, 0, 0);
    camera.rotation.z = 0.027 * sin(move * Math.PI * 2);
    renderer.setRenderTarget(source);
    renderer.render(scene, camera);
    full.material = blurMat;
    blurMat.uniforms.src.value = source.texture;
    blurMat.uniforms.gate.value = 1;
    axis.value.set(1 / tmp.width, 0);
    renderer.setRenderTarget(tmp);
    renderer.render(post, ortho);
    blurMat.uniforms.src.value = tmp.texture;
    blurMat.uniforms.gate.value = 0;
    axis.value.set(0, 1 / tmp.height);
    renderer.setRenderTarget(bloom);
    renderer.render(post, ortho);
    full.material = output;
    renderer.setRenderTarget(null);
    renderer.render(post, ortho);
  }
  function cost(ms: number) {
    if (ms <= 0) return;
    speed += Math.min(ms, 100);
    seen++;
    if (seen < (quality === 1 ? 18 : 50)) return;
    if (speed / seen > 30 && quality > 0.85 && px.value > 1.06) {
      quality *= 0.82;
      resize();
    } else if (speed / seen < 18 && quality < 0.99) {
      quality = Math.min(1, quality * 1.08);
      resize();
    }
    speed = seen = 0;
  }
  let contextLost = false,
    timeout = 0;
  const lost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    timeout = window.setTimeout(() => {
      if (contextLost && !disposed) failure();
    }, 5000);
  };
  const restore = () => {
    window.clearTimeout(timeout);
    contextLost = false;
    resize();
    repaint();
  };
  canvas.addEventListener("webglcontextrestored", restore);
  canvas.addEventListener("webglcontextlost", lost);
  host.appendChild(canvas);
  resize();
  return {
    draw,
    cost,
    resize,
    dispose() {
      disposed = true;
      abort.abort();
      window.clearTimeout(timeout);
      canvas.removeEventListener("webglcontextrestored", restore);
      canvas.removeEventListener("webglcontextlost", lost);
      guide.indexed.dispose();
      release(scene);
      cache.clear();
      full.geometry.dispose();
      blurMat.dispose();
      output.dispose();
      source.dispose();
      tmp.dispose();
      bloom.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
