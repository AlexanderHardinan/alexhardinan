import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Atlas = { points: number[][]; rings: number[][][] };
export const accents = [
  "145bfb",
  "6633f6",
  "ed8748",
  "1760f0",
  "04ae87",
  "5d53ef",
  "1296d9",
  "00afac",
  "6a44f1",
  "1365f2",
];
export const cyan = "1ca8f9",
  ice = "92faff",
  teal = "00cfb8",
  gold = "ffac57",
  lilac = "9663ff",
  blue = "345dfa";
export const rgb = (c: string) => new T.Color("#" + c).convertLinearToSRGB();
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const tau = Math.PI * 2;
export const { sin, cos } = Math;
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const polar = (r: number, a: number, y = 0) => V(r * cos(a), y, r * sin(a));
const path = (n: number, f: (u: number, k: number) => T.Vector3) =>
  Array.from({ length: n + 1 }, (_, k) => f(k / n, k));

// The slice is in world units so separate meshes share one reconstruction front.
const vertex = `
varying vec3 eye, n, wp;
varying vec2 q;
void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 eye=-p.xyz; n=normalMatrix*normal; wp=(modelMatrix*vec4(position,1.)).xyz;
 q=uv; gl_Position=projectionMatrix*p;
}`;
const fragment = `
varying vec3 eye,n,wp;
varying vec2 q;
uniform float clock, weight, mode, grid, cutoff, sideSign, negative;
uniform vec3 ink;
uniform sampler2D display;
void main(){
 float dy=cutoff-sideSign*wp.y;
 if(dy<-.04) discard;
 float scan=exp(-22.*abs(wp.y-2.55*sin(clock*.65)))+.8*exp(-16.*abs(dy));
 float alpha=weight*smoothstep(-.04,.12,dy);
 vec3 C=ink;
 if(mode<.5){
   vec3 normal=normalize(n);
   vec3 v=normalize(eye);
   float rim=pow(1.-abs(dot(normal,v)),2.2);
   vec3 reflection=reflect(-v,normal);
   float light=max(dot(normal,normalize(vec3(-.65,.83,.46))),0.);
   float gleam=pow(max(dot(reflection,normalize(vec3(-.5,.85,.35))),0.),22.);
   vec2 linesUV = q * vec2(grid,grid*.5);
   vec2 dist=abs(fract(linesUV-.5)-.5)/max(fwidth(linesUV),vec2(.0001));
   float cells=(1.-smoothstep(.0,.65,min(dist.x,dist.y)))*step(1.,grid);
   float tint=.5+.5*sin(reflection.y*4.+wp.x*.9+clock*.5);
   vec3 deep=vec3(.024,.044,.18);
   vec3 silk=mix(ink,vec3(.24,.09,.85),.37*tint);
   C=mix(deep,silk,.21+.73*light)+ink*(cells*.14+rim*.62);
   C+=vec3(.65,.92,1.)*(.68*gleam+.37*pow(rim,3.));
   alpha*=.94+.06*rim;
 }else if(mode<1.5){
   float pulse=pow(max(0.,cos(6.283*q.x-clock*2.1)),12.);
   C=ink*(.74+.39*pulse)+vec3(.18*pulse);
 }else if(mode<2.5){
   vec4 px=texture2D(display,q);
   C=px.rgb;alpha*=px.a;
 }else if(mode<3.5){
   C=ink*(.76+.24*pow(max(0.,sin(wp.y*3.+clock)),5.));
 }else{
   vec2 p=gl_PointCoord-.5;float r=length(p)*2.;
   if(r>1.)discard;
   alpha*=1.-smoothstep(.45,1.,r); C=ink*(.95+.14*sin(wp.y*7.+clock));
 }
 C+=scan*vec3(.08,.18,.21);
 C*=mix(vec3(1.),vec3(.64,.74,.91),negative*(mode>=3.?.05:.52));
 if(alpha<.014)discard;
 gl_FragColor=vec4(C,alpha);
}`;

type Motion = (time: number, spread: number, local: number) => void;
const sharedVertex = ["position", "normal", "uv"];
/** Batch rigid parts, keeping animated pivots as independent transform nodes. */
function batch(g: T.Group) {
  const map = new Map<T.Material, T.Mesh[]>();
  for (const o of g.children) {
    if (o instanceof T.Group) batch(o);
    if (!(o instanceof T.Mesh) || o.children.length) continue;
    if (!map.has(o.material)) map.set(o.material, []);
    map.get(o.material)!.push(o);
  }
  for (const [mat, list] of map) {
    if (list.length < 2) continue;
    const pieces = list.map((m) => {
      m.updateMatrix();
      const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
      for (const id in geo.attributes)
        if (!sharedVertex.includes(id)) geo.deleteAttribute(id);
      geo.applyMatrix4(m.matrix);
      return geo;
    });
    const merged = mergeGeometries(pieces);
    list.forEach((m, j) => {
      g.remove(m);
      m.geometry.dispose();
      pieces[j].dispose();
    });
    g.add(new T.Mesh(merged, mat));
  }
}
export function buildSubject(
  chapter: number,
  atlas: Atlas | null,
  clock: { value: number },
  negative: { value: number },
  focus: { value: number },
) {
  const i = [10, 11, 0, 1, 7, 6, 5, 8, 9, 12][chapter];
  const group = new T.Group(),
    motions: Motion[] = [],
    rnd = random(92 + i);
  const weight = { value: 1 },
    cutoff = { value: 3 },
    sideSign = { value: 1 };
  const cache = new Map<string, T.ShaderMaterial>();
  function material(ink: string, mode = 0, grid = 0, display?: T.Texture) {
    const key = ink + ":" + mode + ":" + grid + ":" + (display?.uuid ?? "");
    const found = cache.get(key);
    if (found) return found;
    const result = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: mode < 1 || mode === 2,
      side: T.DoubleSide,
      forceSinglePass: true,
      uniforms: {
        clock,
        negative,
        weight,
        sideSign,
        cutoff,
        ink: { value: rgb(ink) },
        mode: { value: mode },
        grid: { value: grid },
        display: { value: display ?? null },
      },
    });
    cache.set(key, result);
    return result;
  }
  function pivot(parent: T.Object3D, x = 0, y = 0, z = 0) {
    const o = new T.Group();
    parent.add(o);
    o.position.set(x, y, z);
    return o;
  }
  function mesh(
    p: T.Object3D,
    geo: T.BufferGeometry,
    c: string,
    x = 0,
    y = 0,
    z = 0,
    grid = 0,
    mode = 0,
  ) {
    const m = new T.Mesh(geo, material(c, mode, grid));
    m.position.set(x, y, z);
    p.add(m);
    m.renderOrder = mode === 1 ? 3 : 1;
    return m;
  }
  const box = (
    p: T.Object3D,
    c: string,
    w: number,
    h: number,
    d: number,
    x = 0,
    y = 0,
    z = 0,
    mode = 0,
  ) => mesh(p, new T.BoxGeometry(w, h, d), c, x, y, z, 0, mode);
  const orb = (
    p: T.Object3D,
    c: string,
    r: number,
    pt: T.Vector3,
    lit = true,
  ) =>
    mesh(
      p,
      new T.SphereGeometry(r, r > 0.25 ? 52 : 10, r > 0.25 ? 36 : 7),
      c,
      pt.x,
      pt.y,
      pt.z,
      0,
      lit ? 1 : 0,
    );
  function tube(
    p: T.Object3D,
    c: string,
    points: T.Vector3[],
    r = 0.012,
    segments = 36,
  ) {
    const curve = new T.CatmullRomCurve3(points);
    return mesh(p, new T.TubeGeometry(curve, segments, r, 6), c, 0, 0, 0, 0, 1);
  }
  function rim(p: T.Object3D, c: string, r: number, y: number, w = 0.013) {
    const m = mesh(p, new T.TorusGeometry(r, w, 6, 96), c, 0, y, 0, 0, 1);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  function lathe(p: T.Object3D, c: string, profile: number[][], grid = 0) {
    return mesh(
      p,
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        96,
      ),
      c,
      0,
      0,
      0,
      grid,
    );
  }
  function lines(p: T.Object3D, c: string, paths: T.Vector3[][]) {
    const a: T.Vector3[] = [];
    for (const seq of paths)
      for (let b = 1; b < seq.length; b++) a.push(seq[b - 1], seq[b]);
    const o = new T.LineSegments(
      new T.BufferGeometry().setFromPoints(a),
      material(c, 3),
    );
    o.renderOrder = 2;
    p.add(o);
  }
  function dots(p: T.Object3D, c: string, list: T.Vector3[], s: number) {
    const mat = material(c, 4, s);
    mat.vertexShader = vertex.replace(
      "gl_Position=",
      "gl_PointSize=" + s.toFixed(1) + ";gl_Position=",
    );
    const o = new T.Points(new T.BufferGeometry().setFromPoints(list), mat);
    o.renderOrder = 3;
    p.add(o);
  }
  function stream(
    p: T.Object3D,
    c: string,
    a: T.Vector3[],
    r = 0.012,
    s = 0.22,
  ) {
    tube(p, c, a, r, 56);
    const curve = new T.CatmullRomCurve3(a);
    const pulse = pivot(p),
      phase = rnd();
    orb(pulse, ice, r * 2.7, V());
    motions.push((t) => curve.getPointAt((t * s + phase) % 1, pulse.position));
  }
  function shape(
    p: T.Object3D,
    c: string,
    xy: number[][],
    d = 0.04,
    b = 0.012,
  ) {
    const a = new T.Shape(xy.map(([x, y]) => new T.Vector2(x, y)));
    return mesh(
      p,
      new T.ExtrudeGeometry(a, {
        depth: d,
        bevelSize: b,
        bevelThickness: b,
        bevelSegments: 3,
      }),
      c,
    );
  }
  // Only equipment screens use generated label textures. All surrounding geometry is 3D.
  function panel(
    p: T.Object3D,
    w: number,
    h: number,
    title: string,
    entries: string[],
    c: string,
    chart = false,
  ) {
    box(p, "285789", w, h, 0.075);
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = Math.round((640 * h) / w);
    const ctx = canvas.getContext("2d")!,
      H = canvas.height;
    ctx.fillStyle = "#071a32";
    ctx.fillRect(0, 0, 640, H);
    ctx.strokeStyle = "#" + c;
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 632, H - 8);
    ctx.fillStyle = "#" + c;
    ctx.font = "bold 42px monospace";
    ctx.fillText(title, 35, 63);
    ctx.fillStyle = "#193955";
    ctx.fillRect(35, 86, 570, 2);
    if (chart) {
      for (let k = 0; k < 24; k++) {
        const ht =
          (0.18 + 0.8 * Math.abs(sin(k * 0.23 + 1) * cos(k * 0.11))) *
          (H - 117);
        ctx.fillStyle = k % 5 === 0 ? "#eaffff" : "#" + c;
        ctx.fillRect(34 + 24 * k, H - 24 - ht, 12, ht);
      }
    } else
      entries.forEach((a, k) => {
        const y = 110 + ((H - 110) * (k + 0.5)) / entries.length;
        ctx.font =
          "bold " +
          Math.min(42, Math.floor(((H - 100) / entries.length) * 0.6)) +
          "px monospace";
        ctx.fillStyle = "#d4fbff";
        ctx.fillText(a, 35, y);
        ctx.fillStyle = "#" + c;
        ctx.fillRect(36, y + 10, 240 + 300 * rnd(), 5);
      });
    const t = new T.CanvasTexture(canvas);
    const face = new T.Mesh(
      new T.PlaneGeometry(w * 0.975, h * 0.961),
      material(c, 2, 0, t),
    );
    face.position.z = 0.042;
    face.renderOrder = 2;
    p.add(face);
  }
  const earth = (a: number, b: number, r: number) =>
    V(
      r * cos((b * tau) / 360) * sin((a * tau) / 360),
      r * sin((b * tau) / 360),
      r * cos((b * tau) / 360) * cos((a * tau) / 360),
    );
  const stops = [
    [122, 12.88],
    [100.88, 12.93],
    [103.82, 1.35],
    [101.69, 3.14],
    [14, 51],
    [36.565, 28.38],
    [2.21, 46.23],
  ];
  function globe(p: T.Group, r: number) {
    orb(p, "1268ba", r, V(), false);
    lines(
      p,
      "318abf",
      Array.from({ length: 11 }, (_, j) =>
        path(96, (u) => earth(360 * u, j * 15 - 75, r * 1.007)),
      ).concat(
        Array.from({ length: 24 }, (_, j) =>
          path(48, (u) => earth(15 * j, -90 + u * 180, r * 1.007)),
        ),
      ),
    );
    if (atlas) {
      dots(
        p,
        "51ffea",
        atlas.points.map(([lon, lat]) => earth(lon, lat, r * 1.018)),
        3.2,
      );
      lines(
        p,
        ice,
        atlas.rings.map((a) =>
          a.map(([lon, lat]) => earth(lon, lat, r * 1.023)),
        ),
      );
    }
  }
  function implement(p: T.Group, knife: boolean) {
    // Tapered chef's blade and four-tined service fork.
    shape(
      p,
      cyan,
      [
        [-0.079, -1.24],
        [0.079, -1.24],
        [0.057, -0.44],
        [0.065, -0.34],
        [-0.065, -0.34],
        [-0.057, -0.44],
      ],
      0.094,
    );
    for (let j = 0; j < 3; j++)
      orb(p, gold, 0.028, V(0, -1.1 + j * 0.28, 0.12));
    if (knife) {
      shape(
        p,
        ice,
        [
          [-0.064, -0.33],
          [-0.064, 1.36],
          [0.018, 1.26],
          [0.179, 1.01],
          [0.292, 0.66],
          [0.335, 0.12],
          [0.34, -0.33],
        ],
        0.035,
      );
      tube(
        p,
        gold,
        [
          V(-0.06, 1.36, 0.046),
          V(0.18, 1, 0.046),
          V(0.31, 0.5, 0.046),
          V(0.34, -0.33, 0.046),
        ],
        0.013,
      );
    } else {
      shape(p, ice, [
        [-0.048, -0.34],
        [-0.04, 0.38],
        [-0.188, 0.56],
        [-0.19, 0.66],
        [0.19, 0.66],
        [0.188, 0.56],
        [0.04, 0.38],
        [0.048, -0.34],
      ]);
      for (let j = 0; j < 4; j++)
        mesh(
          p,
          new T.CylinderGeometry(0.012, 0.032, 0.62, 10),
          ice,
          j * 0.111 - 0.166,
          0.94,
          0,
        );
    }
  }
  if (i === 0) {
    const hat = pivot(group, 0, -0.55, 0);
    hat.rotation.z = -0.085;
    // One continuous pleated surface with a tucked base and scalloped, overhanging top.
    const spline = new T.CatmullRomCurve3(
      [
        [0.82, 0.0],
        [0.85, 0.17],
        [0.9, 0.57],
        [0.982, 0.68],
        [1.22, 0.86],
        [1.32, 1.23],
        [1.27, 1.58],
        [1.11, 1.82],
        [0.72, 1.98],
        [0.3, 1.95],
        [0.001, 1.94],
      ].map(([x, y]) => V(x, y)),
    );
    const a: number[] = [],
      uv: number[] = [],
      idx: number[] = [],
      M = 216,
      N = 68;
    for (let j = 0; j <= N; j++) {
      const t = j / N,
        v = spline.getPoint(t);
      for (let k = 0; k <= M; k++) {
        const b = (k * tau) / M,
          f =
            Math.min(1, Math.max(0, (t - 0.23) * 5)) * Math.min(1, 5 * (1 - t));
        const fold =
          0.078 * cos(9 * b + t) +
          0.055 * cos(18 * b + 1.2 * t) +
          0.014 * cos(36 * b);
        const R = v.x * (1 + fold * f);
        a.push(
          R * cos(b),
          v.y + f * (0.1 * sin(5 * b) + 0.052 * cos(9 * b)),
          R * sin(b),
        );
        uv.push(k / M, t);
        if (j < N && k < M) {
          const m = j * (M + 1) + k;
          idx.push(m, m + M + 1, m + 1, m + 1, m + M + 1, m + M + 2);
        }
      }
    }
    const hatGeo = new T.BufferGeometry();
    hatGeo.setIndex(idx);
    hatGeo.setAttribute("position", new T.Float32BufferAttribute(a, 3));
    hatGeo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    hatGeo.computeVertexNormals();
    mesh(hat, hatGeo, "5cdfff", 0, 0, 0, 54);
    for (const [h, r] of [
      [0, 0.82],
      [0.05, 0.837],
      [0.51, 0.905],
      [0.58, 0.916],
    ])
      rim(hat, h === 0.51 ? gold : ice, r, h, 0.012);
    const plate = pivot(group, 0, -1.41, 0);
    lathe(
      plate,
      "168bb3",
      [
        [0.001, 0],
        [0.56, 0],
        [0.64, 0.04],
        [1.25, 0.11],
        [1.54, 0.25],
        [1.64, 0.27],
        [1.59, 0.3],
        [1.08, 0.22],
        [0.77, 0.11],
        [0.001, 0.096],
      ],
      48,
    );
    rim(plate, gold, 1.625, 0.283);
    rim(plate, ice, 1.4, 0.27, 0.009);
    rim(plate, cyan, 1.02, 0.2);
    for (const side of [-1, 1]) {
      const p = pivot(group, side * 1.91, -0.02, -0.3);
      p.rotation.z = -side * 0.36;
      implement(p, side === 1);
      motions.push((t, b) => {
        p.rotation.y = side * (sin(t * 0.72) * 0.3 + 0.2 + b * 1.68);
        p.position.y = 0.09 * cos(t + side) + side * b * 0.6;
      });
    }
    for (let k = 0; k < 11; k++) {
      const petal = pivot(plate),
        angle = (tau * k) / 11;
      const o = orb(petal, k % 3 ? teal : gold, 0.185, V(), false);
      o.scale.set(1, 0.42, 1.8);
      motions.push((t, b) => {
        petal.position.copy(
          polar(
            0.59 + b * 0.64,
            angle + t * 0.21,
            0.31 + 0.12 * sin(k * 1.7 + t) + b * (0.5 + k * 0.12),
          ),
        );
        petal.rotation.set(0.42, -angle - t * 0.21, 0.55);
      });
    }
    for (let k = 0; k < 3; k++)
      stream(
        group,
        k === 1 ? gold : cyan,
        path(41, (u) =>
          polar(
            1.59 + 0.2 * sin(u * 3),
            u * 5 + k * 0.1 + 2,
            -1.06 + u * 1.84 + k * 0.056,
          ),
        ),
        0.008,
        0.12,
      );
    motions.push((t, b) => {
      hat.rotation.y = t * 0.24;
      hat.position.y =
        -0.55 + 0.085 * sin(t * 1.2) + b * 0.5 + focus.value * 0.34;
      plate.rotation.y = -t * 0.23;
    });
  }
  if (i === 1) {
    // Exploded application stack with vias, pins, etched PCB traces and a code glyph.
    for (let j = 0; j < 4; j++) {
      const layer = pivot(group),
        c = [blue, lilac, cyan, teal][j];
      box(layer, "215794", 2.68, 0.083, 2.08);
      for (const s of [-1, 1]) {
        box(layer, c, 2.69, 0.023, 0.022, 0, 0.04, s * 1.04, 1);
        box(layer, c, 0.022, 0.023, 2.09, s * 1.34, 0.04, 0, 1);
        for (let k = 0; k < 12; k++) {
          const z = (k - 5.5) * 0.12;
          box(layer, gold, 0.22, 0.06, 0.042, s * 0.66, 0.104, z);
          const pts = [
            V(s * 0.65, 0.077, z),
            V(s * 0.8, 0.077, z),
            V(s * 1.03, 0.077, z * 1.3),
            V(s * 1.26, 0.077, z * 1.3),
          ];
          tube(layer, k % 3 ? c : gold, pts, 0.009, 7);
          orb(layer, c, 0.024, pts[3]);
        }
      }
      box(layer, c, 1.16, 0.14, 1.32, 0, 0.11, 0);
      for (let k = 0; k < 5; k++)
        box(
          layer,
          ice,
          0.8 - 0.13 * k,
          0.01,
          0.037,
          -0.057 * k,
          0.188,
          -0.33 + k * 0.17,
          1,
        );
      motions.push((t, b) => {
        layer.position.y =
          -1.19 +
          (j - 1.5) * (-0.18 * focus.value) +
          j * (0.56 + 0.044 * sin(t)) +
          (j - 1.5) * b * 0.88;
        layer.rotation.y = -0.56 + b * j * 0.58;
      });
    }
    const code = pivot(group, 0, 1.2, 0.09);
    for (const s of [-1, 1]) {
      const c = pivot(code);
      c.scale.x = s;
      shape(c, ice, [
        [0.28, 0.22],
        [0.65, 0],
        [0.28, -0.22],
        [0.28, -0.12],
        [0.5, 0],
        [0.28, 0.12],
      ]);
    }
    box(code, teal, 0.085, 0.68, 0.075, 0, 0, 0, 1).rotation.z = -0.39;
    for (let k = 0; k < 8; k++) {
      const s = k % 2 ? 1 : -1;
      stream(
        group,
        k % 3 ? cyan : lilac,
        [
          V(s * 0.54, -1.18, k * 0.08),
          V(s * 1.86, -0.95, 0.6),
          V(s * 2.1, 0.22, -0.45 + k * 0.15),
          V(s * 0.88, 1.22, -0.01),
        ],
        0.01,
        0.26,
      );
    }
  }
  if (i === 5) {
    const g = pivot(group);
    globe(g, 1.46);
    for (const [lon, lat] of stops.concat([
      [-80, 42],
      [-57, -14],
      [145, -20],
      [28, -26],
      [-8, 22],
    ])) {
      const a = earth(lon, lat, 1.523),
        b = earth(44, 26, 1.523);
      orb(g, gold, 0.043, a);
      stream(
        g,
        gold,
        path(24, (u) =>
          a
            .clone()
            .lerp(b, u)
            .normalize()
            .multiplyScalar(1.52 + 0.41 * sin(u * Math.PI)),
        ),
        0.011,
        0.14,
      );
    }
    motions.push((t, b) => {
      g.rotation.y = -1.19 + t * 0.083 + b * 1.45;
      g.rotation.x = 0.32;
    });
  }
  if (i === 6) {
    const laptop = pivot(group, -0.52, -0.75);
    laptop.rotation.y = 0.19;
    const hinge = pivot(laptop);
    panel(
      pivot(hinge, 0, 0.89),
      2.79,
      1.78,
      "TRACK ME",
      ["INVENTORY", "RECIPE COSTING", "FOOD WASTE", "REPORTING"],
      cyan,
    );
    box(laptop, blue, 2.86, 0.082, 1.64, 0, -0.048, 0.82);
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 13; k++)
        box(
          laptop,
          ice,
          0.157,
          0.015,
          0.105,
          (k - 6) * 0.19,
          0.006,
          0.19 + 0.159 * j,
        );
    box(laptop, cyan, 0.82, 0.012, 0.4, 0, 0, 1.24);
    const phone = pivot(group, 1.42, 0.05, 1.04);
    phone.rotation.set(0.03, -0.29, -0.08);
    panel(phone, 0.93, 1.88, "TRACK ME", [], teal, true);
    box(phone, ice, 0.21, 0.02, 0.012, 0, 0.88, 0.06, 1);
    const small = pivot(group, 1.16, 0.9, -1.2);
    globe(small, 0.58);
    motions.push((t, b) => {
      small.rotation.y = t * 0.32;
      hinge.rotation.x = -0.11 + 1.54 * b;
      phone.position.y = 0.04 + 0.1 * sin(t) + b * 0.84 + focus.value * 0.34;
    });
    for (let j = 0; j < 6; j++)
      stream(
        group,
        j % 2 ? blue : cyan,
        [
          V(-2.3, -1.14, j * 0.07),
          V(-0.15, -1.34, 0.7),
          V(1.53, -1, 0.58),
          V(2.13, 0.84, -0.49),
        ],
        0.008,
      );
  }
  if (i === 7) {
    const mic = pivot(group);
    // Capsule microphone, grille, cradle and stand.
    mesh(mic, new T.CapsuleGeometry(0.5, 0.85, 12, 56), teal, 0, 0.4, 0, 36);
    for (let j = -3; j < 5; j++)
      rim(mic, j % 2 ? cyan : ice, 0.505, j * 0.117 + 0.3, 0.013);
    tube(
      mic,
      teal,
      [
        V(-0.71, 0.43),
        V(-0.71, -0.27),
        V(-0.52, -0.73),
        V(0, -0.92),
        V(0.52, -0.73),
        V(0.71, -0.27),
        V(0.71, 0.43),
      ],
      0.069,
    );
    for (const s of [-1, 1]) orb(mic, gold, 0.129, V(s * 0.69, 0.28));
    box(mic, ice, 0.11, 0.42, 0.11, 0, -1.08);
    rim(mic, teal, 0.52, -1.3, 0.052);
    // Two moving ribbons form a sound field behind the microphone.
    for (let k = 0; k < 12; k++) {
      const strip = pivot(group, 0, 0, -0.93);
      const curve = path(76, (u) =>
        V(
          4.5 * (u - 0.5),
          (0.32 + 0.022 * k) * sin(u * 10 + k * 0.19) + 0.04 * k - 0.2,
          0.24 * cos(u * 9),
        ),
      );
      tube(strip, k % 3 === 0 ? lilac : cyan, curve, 0.005, 70);
      motions.push((t, b) => {
        strip.rotation.x = 0.48 * sin(t * 0.84 + k * 0.17) + b;
        strip.position.y = 0.17 * sin(t + k * 0.2);
      });
    }
    for (let j = -23; j <= 23; j++) {
      const bar = pivot(group, j * 0.099, 0, -0.8);
      box(bar, teal, 0.035, 0.7, 0.04, 0, 0, 0, 1);
      motions.push((t) => {
        bar.scale.y =
          0.17 +
          (0.97 + focus.value * 0.82) *
            Math.abs(sin(t * 1.99 + j * 0.95) * cos(j * 0.24 + t));
      });
    }
  }
  if (i === 8) {
    const region = pivot(group);
    globe(region, 1.65);
    stops.forEach(([lon, lat], k) => {
      const pt = earth(lon, lat, 1.69);
      const mark = pivot(region, pt.x, pt.y, pt.z);
      orb(mark, gold, 0.032, V());
      if (k)
        stream(
          region,
          cyan,
          path(48, (u) =>
            earth(
              stops[k - 1][0] + (lon - stops[k - 1][0]) * u,
              stops[k - 1][1] + (lat - stops[k - 1][1]) * u,
              1.69 + 0.36 * sin(Math.PI * u),
            ),
          ),
          0.009,
        );
      motions.push((t, b, l) =>
        mark.scale.setScalar(
          1 +
            0.25 * sin(t * 3 + k) +
            1.5 *
              Math.max(
                0,
                1 - Math.abs(k - T.MathUtils.clamp(3 + l * 14, 0, 6)),
              ),
        ),
      );
    });
    motions.push((_t, _b, l) => {
      const n = T.MathUtils.clamp(3 + l * 14, 0, 6),
        k = Math.floor(n),
        j = Math.min(6, k + 1);
      region.rotation.order = "XYZ";
      region.rotation.y = -T.MathUtils.degToRad(
        T.MathUtils.lerp(stops[k][0], stops[j][0], n - k),
      );
      region.rotation.x = T.MathUtils.degToRad(
        T.MathUtils.lerp(stops[k][1], stops[j][1], n - k),
      );
    });
  }
  if (i === 9) {
    // Bevelled initials and eight orbital pictograms.
    const mark = pivot(group, 0, 0, 0.23);
    shape(
      mark,
      gold,
      [
        [-1.14, -0.67],
        [-0.65, 0.68],
        [-0.41, 0.68],
        [0.025, -0.67],
        [-0.2, -0.67],
        [-0.55, 0.39],
        [-0.915, -0.67],
      ],
      0.21,
      0.028,
    );
    box(mark, gold, 0.56, 0.12, 0.23, -0.56, -0.26, 0.113, 1);
    for (const x of [0.19, 0.97]) box(mark, ice, 0.2, 1.39, 0.24, x, 0, 0.12);
    box(mark, ice, 0.72, 0.18, 0.24, 0.58, 0.04, 0.12);
    // Extruded signature with a shifting field of cut crystal slivers.
    for (let k = 0; k < 44; k++) {
      const sliver = pivot(group);
      const x = (rnd() - 0.5) * 4.1,
        y = (rnd() - 0.5) * 2.9,
        z = -0.48 - rnd() * 0.9;
      const length = 0.18 + 0.53 * rnd();
      mesh(
        sliver,
        new T.OctahedronGeometry(1),
        [lilac, blue, teal][k % 3],
      ).scale.set(0.043, length, 0.043);
      motions.push((t, b) => {
        sliver.position.set(x * (1 + b), y + 0.21 * sin(t * 0.66 + k), z);
        sliver.rotation.set(0.35 * sin(t + k), t * 0.5 + k, -0.53 + b * 0.45);
      });
    }
    motions.push((t, b) => {
      mark.rotation.y = 0.24 * sin(t * 0.55) - b * 1.54;
    });
  }
  batch(group);
  // Only the nearest shell may shade each pixel. Use the same cut plane
  // during disassembly so the outgoing fragments do not leave a silhouette.
  const depth = new T.ShaderMaterial({
    uniforms: { cutoff, sideSign, weight },
    vertexShader: vertex,
    fragmentShader: `varying vec3 wp;
      uniform float cutoff,sideSign,weight;
      void main(){
        float dy=cutoff-sideSign*wp.y;
        if(weight*smoothstep(-.04,.12,dy)<.014)discard;
        gl_FragColor=vec4(0.);
      }`,
    colorWrite: false,
    side: T.DoubleSide,
  });
  const solids: T.Mesh[] = [];
  group.traverse((node) => {
    if (node instanceof T.Mesh && node.material.uniforms.mode.value <= 2)
      solids.push(node);
  });
  for (const solid of solids) {
    const shell = new T.Mesh(solid.geometry, depth);
    shell.name = "depthOnly";
    shell.renderOrder = -5;
    solid.add(shell);
    if (!Array.isArray(solid.material)) solid.material.depthWrite = false;
  }
  return {
    group,
    update(t: number, spread: number, local: number, alpha: number) {
      weight.value = alpha;
      sideSign.value = local < 0 ? -1 : 1;
      cutoff.value = 3.1 - 5.45 * spread;
      for (const fn of motions) fn(t, spread, local);
    },
  };
}

// Area-weighted deterministic samples keep the outgoing silhouette legible as it unwinds.
export function sample(root: T.Group, count: number, seed: number) {
  root.updateMatrixWorld(true);
  const rnd = random(seed),
    out = new Float32Array(count * 3);
  const triangles: { a: T.Vector3; b: T.Vector3; c: T.Vector3; end: number }[] =
    [];
  let area = 0;
  const edges: T.Vector3[] = [];
  const ab = V(),
    ac = V();
  root.traverse((o) => {
    if (o instanceof T.Points || o instanceof T.LineSegments) {
      const pos = o.geometry.getAttribute("position");
      for (let i = 0; i < pos.count; i += 2)
        edges.push(V().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld));
    }
    if (!(o instanceof T.Mesh) || o.name === "depthOnly") return;
    const geo = o.geometry as T.BufferGeometry,
      v = geo.getAttribute("position");
    const read = (i: number) =>
      V()
        .fromBufferAttribute(v, geo.index ? geo.index.getX(i) : i)
        .applyMatrix4(o.matrixWorld);
    const n = geo.index?.count ?? v.count;
    for (let j = 0; j < n; j += 3) {
      const a = read(j),
        b = read(j + 1),
        c = read(j + 2);
      area += ab.subVectors(b, a).cross(ac.subVectors(c, a)).length();
      triangles.push({ a, b, c, end: area });
    }
  });
  if (!edges.length && !triangles.length) return out;
  const point = V();
  let index = 0;
  for (let j = 0; j < count; j++) {
    const dst = ((j + rnd()) * area) / count;
    while (index + 1 < triangles.length && triangles[index].end < dst) index++;
    if (edges.length && (!area || j % 4 === 0)) {
      edges[Math.floor(rnd() * edges.length)].toArray(out, j * 3);
      continue;
    }
    const { a, b, c } = triangles[index];
    const r = Math.sqrt(rnd()),
      s = rnd();
    point
      .copy(a)
      .multiplyScalar(1 - r)
      .addScaledVector(b, r * (1 - s))
      .addScaledVector(c, s * r)
      .toArray(out, j * 3);
  }
  return out;
}

// Offline coastline and sampled land from Natural Earth 1:110m (via world-atlas).
export const coast: Atlas = JSON.parse(
  '{"points":[[-71.4,-54.9],[-68.8,-54.9],[-67,-54.9],[-74.1,-53.4],[-72.8,-53.4],[-70.5,-53.4],[-75.2,-51.8],[-72.8,-51.8],[-70.3,-51.8],[-61.2,-51.8],[-59.8,-51.8],[-75.5,-50.3],[-73.2,-50.3],[-70.8,-50.3],[-75.6,-48.7],[-73.3,-48.7],[-71.1,-48.7],[-68.8,-48.7],[68.9,-48.7],[-74.4,-47.2],[-72.2,-47.2],[-70,-47.2],[-67.8,-47.2],[-74.7,-45.6],[-72.5,-45.6],[-70.4,-45.6],[-68.2,-45.6],[166.7,-45.6],[168.8,-45.6],[-73.1,-44.1],[-71,-44.1],[-68.9,-44.1],[-66.8,-44.1],[168.4,-44.1],[170.5,-44.1],[-74.2,-42.5],[-72.7,-42.5],[-70.7,-42.5],[-68.7,-42.5],[-66.6,-42.5],[-64.6,-42.5],[145.4,-42.5],[147.4,-42.5],[171.1,-42.5],[173.1,-42.5],[-73.9,-41],[-71.9,-41],[-69.9,-41],[-67.9,-41],[-65.9,-41],[-64.4,-41],[144.7,-41],[147.1,-41],[172.2,-41],[173.9,-41],[174.9,-41],[-73.3,-39.4],[-71.3,-39.4],[-69.4,-39.4],[-67.5,-39.4],[-65.5,-39.4],[-63.6,-39.4],[173.8,-39.4],[175.8,-39.4],[-73.5,-37.9],[-71.6,-37.9],[-69.7,-37.9],[-67.8,-37.9],[-65.9,-37.9],[-64,-37.9],[-62.1,-37.9],[-60.2,-37.9],[-58.3,-37.9],[140.5,-37.9],[142.3,-37.9],[144.2,-37.9],[146.1,-37.9],[148,-37.9],[174.7,-37.9],[176.6,-37.9],[177.6,-37.9],[-72.9,-36.3],[-71,-36.3],[-69.2,-36.3],[-67.3,-36.3],[-65.5,-36.3],[-63.6,-36.3],[-61.7,-36.3],[-59.9,-36.3],[-58,-36.3],[139.7,-36.3],[141.5,-36.3],[143.4,-36.3],[145.3,-36.3],[147.1,-36.3],[149,-36.3],[174.1,-36.3],[-72.3,-34.8],[-70.4,-34.8],[-68.6,-34.8],[-66.8,-34.8],[-65,-34.8],[-63.1,-34.8],[-61.3,-34.8],[-59.5,-34.8],[-56.5,-34.8],[-54.6,-34.8],[19.5,-34.8],[116.2,-34.8],[118,-34.8],[135.7,-34.8],[137.3,-34.8],[138.3,-34.8],[140.1,-34.8],[142,-34.8],[143.8,-34.8],[145.6,-34.8],[147.4,-34.8],[149.3,-34.8],[172.8,-34.8],[-71.7,-33.2],[-69.9,-33.2],[-68.1,-33.2],[-66.3,-33.2],[-64.5,-33.2],[-62.7,-33.2],[-60.9,-33.2],[-59.1,-33.2],[-57.3,-33.2],[-55.5,-33.2],[-53.7,-33.2],[18.2,-33.2],[20,-33.2],[21.8,-33.2],[23.6,-33.2],[25.4,-33.2],[27.2,-33.2],[115.7,-33.2],[117.5,-33.2],[119.3,-33.2],[121.1,-33.2],[122.9,-33.2],[134.6,-33.2],[136.4,-33.2],[137.8,-33.2],[139.6,-33.2],[141.4,-33.2],[143.2,-33.2],[145,-33.2],[146.8,-33.2],[148.6,-33.2],[150.4,-33.2],[-71.5,-31.7],[-69.8,-31.7],[-68,-31.7],[-66.3,-31.7],[-64.5,-31.7],[-62.7,-31.7],[-61,-31.7],[-59.2,-31.7],[-57.5,-31.7],[-55.7,-31.7],[-53.9,-31.7],[-52.2,-31.7],[18.2,-31.7],[19.9,-31.7],[21.7,-31.7],[23.5,-31.7],[25.2,-31.7],[27,-31.7],[28.7,-31.7],[115.7,-31.7],[117.5,-31.7],[119.2,-31.7],[121,-31.7],[122.8,-31.7],[124.5,-31.7],[126.3,-31.7],[128,-31.7],[131.6,-31.7],[133.4,-31.7],[135.1,-31.7],[136.9,-31.7],[138.6,-31.7],[140.4,-31.7],[142.2,-31.7],[143.9,-31.7],[145.7,-31.7],[147.5,-31.7],[149.2,-31.7],[151,-31.7],[152.7,-31.7],[-71.4,-30.1],[-69.7,-30.1],[-67.9,-30.1],[-66.2,-30.1],[-64.5,-30.1],[-62.7,-30.1],[-61,-30.1],[-59.3,-30.1],[-57.5,-30.1],[-55.8,-30.1],[-54.1,-30.1],[-52.3,-30.1],[-50.6,-30.1],[17.2,-30.1],[19,-30.1],[20.7,-30.1],[22.4,-30.1],[24.2,-30.1],[25.9,-30.1],[27.6,-30.1],[29.4,-30.1],[115,-30.1],[116.8,-30.1],[118.5,-30.1],[120.2,-30.1],[122,-30.1],[123.7,-30.1],[125.4,-30.1],[127.2,-30.1],[128.9,-30.1],[130.6,-30.1],[132.4,-30.1],[134.1,-30.1],[135.8,-30.1],[137.6,-30.1],[139.3,-30.1],[141,-30.1],[142.8,-30.1],[144.5,-30.1],[146.2,-30.1],[148,-30.1],[149.7,-30.1],[151.4,-30.1],[-71.3,-28.6],[-69.6,-28.6],[-67.9,-28.6],[-66.2,-28.6],[-64.5,-28.6],[-62.8,-28.6],[-61.1,-28.6],[-59.4,-28.6],[-57.7,-28.6],[-56,-28.6],[-54.3,-28.6],[-52.6,-28.6],[-50.8,-28.6],[-49.1,-28.6],[16.3,-28.6],[18,-28.6],[19.7,-28.6],[21.4,-28.6],[23.1,-28.6],[24.8,-28.6],[26.5,-28.6],[28.2,-28.6],[29.9,-28.6],[31.6,-28.6],[114.6,-28.6],[116.3,-28.6],[118,-28.6],[119.7,-28.6],[121.4,-28.6],[123.1,-28.6],[124.8,-28.6],[126.6,-28.6],[128.3,-28.6],[130,-28.6],[131.7,-28.6],[133.4,-28.6],[135.1,-28.6],[136.8,-28.6],[138.5,-28.6],[140.2,-28.6],[141.9,-28.6],[143.6,-28.6],[145.3,-28.6],[147,-28.6],[148.8,-28.6],[150.5,-28.6],[152.2,-28.6],[-70.8,-27],[-69.2,-27],[-67.5,-27],[-65.8,-27],[-64.1,-27],[-62.4,-27],[-60.7,-27],[-59.1,-27],[-57.4,-27],[-55.7,-27],[-54,-27],[-52.3,-27],[-50.6,-27],[-49,-27],[15.2,-27],[16.9,-27],[18.5,-27],[20.2,-27],[21.9,-27],[23.6,-27],[25.3,-27],[27,-27],[28.6,-27],[30.3,-27],[32,-27],[113.8,-27],[115.5,-27],[117.2,-27],[118.9,-27],[120.5,-27],[122.2,-27],[123.9,-27],[125.6,-27],[127.3,-27],[129,-27],[130.6,-27],[132.3,-27],[134,-27],[135.7,-27],[137.4,-27],[139.1,-27],[140.7,-27],[142.4,-27],[144.1,-27],[145.8,-27],[147.5,-27],[149.2,-27],[150.8,-27],[152.5,-27],[-70.7,-25.5],[-69,-25.5],[-67.3,-25.5],[-65.7,-25.5],[-64,-25.5],[-62.4,-25.5],[-60.7,-25.5],[-59,-25.5],[-57.4,-25.5],[-55.7,-25.5],[-54.1,-25.5],[-52.4,-25.5],[-50.7,-25.5],[-49.1,-25.5],[14.7,-25.5],[16.4,-25.5],[18,-25.5],[19.7,-25.5],[21.4,-25.5],[23,-25.5],[24.7,-25.5],[26.3,-25.5],[28,-25.5],[29.7,-25.5],[31.3,-25.5],[45.1,-25.5],[114,-25.5],[115.6,-25.5],[117.3,-25.5],[119,-25.5],[120.6,-25.5],[122.3,-25.5],[123.9,-25.5],[125.6,-25.5],[127.3,-25.5],[128.9,-25.5],[130.6,-25.5],[132.3,-25.5],[133.9,-25.5],[135.6,-25.5],[137.2,-25.5],[138.9,-25.5],[140.6,-25.5],[142.2,-25.5],[143.9,-25.5],[145.5,-25.5],[147.2,-25.5],[148.9,-25.5],[150.5,-25.5],[152.2,-25.5],[-70.4,-23.9],[-68.8,-23.9],[-67.2,-23.9],[-65.5,-23.9],[-63.9,-23.9],[-62.2,-23.9],[-60.6,-23.9],[-59,-23.9],[-57.3,-23.9],[-55.7,-23.9],[-54,-23.9],[-52.4,-23.9],[-50.8,-23.9],[-49.1,-23.9],[-47.5,-23.9],[-45.8,-23.9],[14.4,-23.9],[16,-23.9],[17.7,-23.9],[19.3,-23.9],[21,-23.9],[22.6,-23.9],[24.2,-23.9],[25.9,-23.9],[27.5,-23.9],[29.2,-23.9],[30.8,-23.9],[32.4,-23.9],[34.1,-23.9],[43.7,-23.9],[45.4,-23.9],[47,-23.9],[113.5,-23.9],[115.1,-23.9],[116.8,-23.9],[118.4,-23.9],[120,-23.9],[121.7,-23.9],[123.3,-23.9],[125,-23.9],[126.6,-23.9],[128.2,-23.9],[129.9,-23.9],[131.5,-23.9],[133.2,-23.9],[134.8,-23.9],[136.5,-23.9],[138.1,-23.9],[139.7,-23.9],[141.4,-23.9],[143,-23.9],[144.7,-23.9],[146.3,-23.9],[147.9,-23.9],[149.6,-23.9],[151.2,-23.9],[-70.2,-22.4],[-68.6,-22.4],[-67,-22.4],[-65.4,-22.4],[-63.7,-22.4],[-62.1,-22.4],[-60.5,-22.4],[-58.9,-22.4],[-57.3,-22.4],[-55.6,-22.4],[-54,-22.4],[-52.4,-22.4],[-50.8,-22.4],[-49.1,-22.4],[-47.5,-22.4],[-45.9,-22.4],[-44.3,-22.4],[-42.7,-22.4],[14.3,-22.4],[16,-22.4],[17.6,-22.4],[19.2,-22.4],[20.8,-22.4],[22.5,-22.4],[24.1,-22.4],[25.7,-22.4],[27.3,-22.4],[28.9,-22.4],[30.6,-22.4],[32.2,-22.4],[33.8,-22.4],[35.4,-22.4],[43.3,-22.4],[44.9,-22.4],[46.5,-22.4],[113.8,-22.4],[114.3,-22.4],[115.9,-22.4],[117.5,-22.4],[119.2,-22.4],[120.8,-22.4],[122.4,-22.4],[124,-22.4],[125.6,-22.4],[127.3,-22.4],[128.9,-22.4],[130.5,-22.4],[132.1,-22.4],[133.7,-22.4],[135.4,-22.4],[137,-22.4],[138.6,-22.4],[140.2,-22.4],[141.9,-22.4],[143.5,-22.4],[145.1,-22.4],[146.7,-22.4],[148.3,-22.4],[150,-22.4],[166.6,-22.4],[-70.1,-20.8],[-68.5,-20.8],[-66.9,-20.8],[-65.3,-20.8],[-63.7,-20.8],[-62.1,-20.8],[-60.5,-20.8],[-58.9,-20.8],[-57.3,-20.8],[-55.7,-20.8],[-54.1,-20.8],[-52.5,-20.8],[-50.9,-20.8],[-49.3,-20.8],[-47.7,-20.8],[-46.1,-20.8],[-44.5,-20.8],[-42.9,-20.8],[-41.3,-20.8],[13.4,-20.8],[15,-20.8],[16.6,-20.8],[18.2,-20.8],[19.8,-20.8],[21.4,-20.8],[23,-20.8],[24.6,-20.8],[26.2,-20.8],[27.8,-20.8],[29.4,-20.8],[31,-20.8],[32.6,-20.8],[34.2,-20.8],[43.9,-20.8],[45.5,-20.8],[47.1,-20.8],[116.5,-20.8],[118.1,-20.8],[119.7,-20.8],[121.3,-20.8],[122.9,-20.8],[124.5,-20.8],[126.1,-20.8],[127.7,-20.8],[129.3,-20.8],[130.9,-20.8],[132.5,-20.8],[134.2,-20.8],[135.8,-20.8],[137.4,-20.8],[139,-20.8],[140.6,-20.8],[142.2,-20.8],[143.8,-20.8],[145.4,-20.8],[147,-20.8],[148.6,-20.8],[164.5,-20.8],[-70.3,-19.3],[-68.7,-19.3],[-67.1,-19.3],[-65.5,-19.3],[-63.9,-19.3],[-62.3,-19.3],[-60.7,-19.3],[-59.2,-19.3],[-57.6,-19.3],[-56,-19.3],[-54.4,-19.3],[-52.8,-19.3],[-51.2,-19.3],[-49.6,-19.3],[-48,-19.3],[-46.4,-19.3],[-44.9,-19.3],[-43.3,-19.3],[-41.7,-19.3],[-40.1,-19.3],[12.7,-19.3],[14.3,-19.3],[15.8,-19.3],[17.4,-19.3],[19,-19.3],[20.6,-19.3],[22.2,-19.3],[23.8,-19.3],[25.4,-19.3],[27,-19.3],[28.6,-19.3],[30.1,-19.3],[31.7,-19.3],[33.3,-19.3],[34.9,-19.3],[44.4,-19.3],[46,-19.3],[47.6,-19.3],[121.3,-19.3],[122.9,-19.3],[124.5,-19.3],[126.1,-19.3],[127.7,-19.3],[129.3,-19.3],[130.9,-19.3],[132.5,-19.3],[134.1,-19.3],[135.6,-19.3],[137.2,-19.3],[138.8,-19.3],[140.4,-19.3],[142,-19.3],[143.6,-19.3],[145.2,-19.3],[146.8,-19.3],[-71.4,-17.7],[-69.9,-17.7],[-68.3,-17.7],[-66.7,-17.7],[-65.1,-17.7],[-63.6,-17.7],[-62,-17.7],[-60.4,-17.7],[-58.8,-17.7],[-57.3,-17.7],[-55.7,-17.7],[-54.1,-17.7],[-52.5,-17.7],[-51,-17.7],[-49.4,-17.7],[-47.8,-17.7],[-46.2,-17.7],[-44.7,-17.7],[-43.1,-17.7],[-41.5,-17.7],[-39.9,-17.7],[11.8,-17.7],[13.3,-17.7],[14.9,-17.7],[16.5,-17.7],[18,-17.7],[19.6,-17.7],[21.2,-17.7],[22.8,-17.7],[24.3,-17.7],[25.9,-17.7],[27.5,-17.7],[29.1,-17.7],[30.6,-17.7],[32.2,-17.7],[33.8,-17.7],[35.4,-17.7],[36.9,-17.7],[44,-17.7],[45.6,-17.7],[47.1,-17.7],[48.7,-17.7],[122.3,-17.7],[123.9,-17.7],[125.4,-17.7],[127,-17.7],[128.6,-17.7],[130.2,-17.7],[131.7,-17.7],[133.3,-17.7],[134.9,-17.7],[136.5,-17.7],[138,-17.7],[139.6,-17.7],[141.2,-17.7],[142.8,-17.7],[144.3,-17.7],[145.9,-17.7],[177.3,-17.7],[-179.8,-16.2],[-178.3,-16.2],[-176.7,-16.2],[-175.1,-16.2],[-173.6,-16.2],[-172,-16.2],[-170.5,-16.2],[-168.9,-16.2],[-167.3,-16.2],[-165.8,-16.2],[-164.2,-16.2],[-162.7,-16.2],[-161.1,-16.2],[-159.5,-16.2],[-158,-16.2],[-156.4,-16.2],[-154.8,-16.2],[-153.3,-16.2],[-151.7,-16.2],[-150.2,-16.2],[-148.6,-16.2],[-147,-16.2],[-145.5,-16.2],[-143.9,-16.2],[-142.4,-16.2],[-140.8,-16.2],[-139.2,-16.2],[-137.7,-16.2],[-136.1,-16.2],[-134.5,-16.2],[-133,-16.2],[-131.4,-16.2],[-129.9,-16.2],[-128.3,-16.2],[-126.7,-16.2],[-125.2,-16.2],[-123.6,-16.2],[-122,-16.2],[-120.5,-16.2],[-73.8,-16.2],[-72.2,-16.2],[-70.7,-16.2],[-69.1,-16.2],[-67.6,-16.2],[-66,-16.2],[-64.4,-16.2],[-62.9,-16.2],[-61.3,-16.2],[-59.8,-16.2],[-58.2,-16.2],[-56.6,-16.2],[-55.1,-16.2],[-53.5,-16.2],[-51.9,-16.2],[-50.4,-16.2],[-48.8,-16.2],[-47.3,-16.2],[-45.7,-16.2],[-44.1,-16.2],[-42.6,-16.2],[-41,-16.2],[-39.5,-16.2],[11.7,-16.2],[13.3,-16.2],[14.8,-16.2],[16.4,-16.2],[18,-16.2],[19.5,-16.2],[21.1,-16.2],[22.7,-16.2],[24.2,-16.2],[25.8,-16.2],[27.3,-16.2],[28.9,-16.2],[30.5,-16.2],[32,-16.2],[33.6,-16.2],[35.1,-16.2],[36.7,-16.2],[38.3,-16.2],[39.8,-16.2],[45,-16.2],[46.6,-16.2],[48.2,-16.2],[49.7,-16.2],[123.8,-16.2],[124.3,-16.2],[125.9,-16.2],[127.4,-16.2],[129,-16.2],[130.6,-16.2],[132.1,-16.2],[133.7,-16.2],[135.3,-16.2],[136.8,-16.2],[141.3,-16.2],[142.9,-16.2],[144.5,-16.2],[167.2,-16.2],[-76,-14.6],[-74.4,-14.6],[-72.9,-14.6],[-71.3,-14.6],[-69.8,-14.6],[-68.2,-14.6],[-66.7,-14.6],[-65.1,-14.6],[-63.6,-14.6],[-62,-14.6],[-60.5,-14.6],[-58.9,-14.6],[-57.4,-14.6],[-55.8,-14.6],[-54.3,-14.6],[-52.7,-14.6],[-51.2,-14.6],[-49.6,-14.6],[-48.1,-14.6],[-46.5,-14.6],[-45,-14.6],[-43.4,-14.6],[-41.9,-14.6],[-40.3,-14.6],[12.2,-14.6],[13.7,-14.6],[15.3,-14.6],[16.8,-14.6],[18.4,-14.6],[19.9,-14.6],[21.5,-14.6],[23,-14.6],[24.6,-14.6],[26.1,-14.6],[27.7,-14.6],[29.2,-14.6],[30.8,-14.6],[32.3,-14.6],[33.9,-14.6],[35.4,-14.6],[37,-14.6],[38.5,-14.6],[40.1,-14.6],[47.7,-14.6],[49.3,-14.6],[125.4,-14.6],[127,-14.6],[129.5,-14.6],[131,-14.6],[132.6,-14.6],[134.1,-14.6],[141.6,-14.6],[143.2,-14.6],[144.7,-14.6],[166.6,-14.6],[-76.6,-13.1],[-75,-13.1],[-73.5,-13.1],[-72,-13.1],[-70.4,-13.1],[-68.9,-13.1],[-67.3,-13.1],[-65.8,-13.1],[-64.3,-13.1],[-62.7,-13.1],[-61.2,-13.1],[-59.6,-13.1],[-58.1,-13.1],[-56.6,-13.1],[-55,-13.1],[-53.5,-13.1],[-51.9,-13.1],[-50.4,-13.1],[-48.9,-13.1],[-47.3,-13.1],[-45.8,-13.1],[-44.2,-13.1],[-42.7,-13.1],[-41.2,-13.1],[-39.6,-13.1],[12.7,-13.1],[14.3,-13.1],[15.8,-13.1],[17.4,-13.1],[18.9,-13.1],[20.4,-13.1],[22,-13.1],[23.5,-13.1],[25.1,-13.1],[26.6,-13.1],[28.1,-13.1],[29.7,-13.1],[31.2,-13.1],[32.8,-13.1],[34.3,-13.1],[35.8,-13.1],[37.4,-13.1],[38.9,-13.1],[40.5,-13.1],[48.8,-13.1],[130.2,-13.1],[131.8,-13.1],[133.3,-13.1],[134.9,-13.1],[136.4,-13.1],[141.7,-13.1],[143.2,-13.1],[-77.5,-11.5],[-76,-11.5],[-74.4,-11.5],[-72.9,-11.5],[-71.4,-11.5],[-69.8,-11.5],[-68.3,-11.5],[-66.8,-11.5],[-65.2,-11.5],[-63.7,-11.5],[-62.2,-11.5],[-60.7,-11.5],[-59.1,-11.5],[-57.6,-11.5],[-56.1,-11.5],[-54.5,-11.5],[-53,-11.5],[-51.5,-11.5],[-49.9,-11.5],[-48.4,-11.5],[-46.9,-11.5],[-45.3,-11.5],[-43.8,-11.5],[-42.3,-11.5],[-40.8,-11.5],[-39.2,-11.5],[-37.7,-11.5],[13.7,-11.5],[15.2,-11.5],[16.7,-11.5],[18.3,-11.5],[19.8,-11.5],[21.3,-11.5],[22.9,-11.5],[24.4,-11.5],[25.9,-11.5],[27.4,-11.5],[29,-11.5],[30.5,-11.5],[32,-11.5],[33.6,-11.5],[35.1,-11.5],[36.6,-11.5],[38.2,-11.5],[39.7,-11.5],[132.3,-11.5],[142,-11.5],[-78.3,-10],[-76.8,-10],[-75.3,-10],[-73.7,-10],[-72.2,-10],[-70.7,-10],[-69.2,-10],[-67.6,-10],[-66.1,-10],[-64.6,-10],[-63.1,-10],[-61.6,-10],[-60,-10],[-58.5,-10],[-57,-10],[-55.5,-10],[-53.9,-10],[-52.4,-10],[-50.9,-10],[-49.4,-10],[-47.8,-10],[-46.3,-10],[-44.8,-10],[-43.3,-10],[-41.8,-10],[-40.2,-10],[-38.7,-10],[-37.2,-10],[13.2,-10],[14.7,-10],[16.2,-10],[17.7,-10],[19.3,-10],[20.8,-10],[22.3,-10],[23.8,-10],[25.4,-10],[26.9,-10],[28.4,-10],[29.9,-10],[31.4,-10],[33,-10],[34.5,-10],[36,-10],[37.5,-10],[39.1,-10],[119.7,-10],[123.6,-10],[147.7,-10],[149.2,-10],[-79,-8.4],[-77.5,-8.4],[-76,-8.4],[-74.5,-8.4],[-72.9,-8.4],[-71.4,-8.4],[-69.9,-8.4],[-68.4,-8.4],[-66.9,-8.4],[-65.4,-8.4],[-63.8,-8.4],[-62.3,-8.4],[-60.8,-8.4],[-59.3,-8.4],[-57.8,-8.4],[-56.3,-8.4],[-54.7,-8.4],[-53.2,-8.4],[-51.7,-8.4],[-50.2,-8.4],[-48.7,-8.4],[-47.2,-8.4],[-45.6,-8.4],[-44.1,-8.4],[-42.6,-8.4],[-41.1,-8.4],[-39.6,-8.4],[-38.1,-8.4],[-36.5,-8.4],[-35,-8.4],[13.1,-8.4],[14.7,-8.4],[16.2,-8.4],[17.7,-8.4],[19.2,-8.4],[20.7,-8.4],[22.2,-8.4],[23.8,-8.4],[25.3,-8.4],[26.8,-8.4],[28.3,-8.4],[29.8,-8.4],[31.3,-8.4],[32.9,-8.4],[34.4,-8.4],[35.9,-8.4],[37.4,-8.4],[38.9,-8.4],[113.7,-8.4],[115.2,-8.4],[117.6,-8.4],[119.9,-8.4],[122.2,-8.4],[125.9,-8.4],[140.2,-8.4],[141.7,-8.4],[143.2,-8.4],[146.2,-8.4],[147.7,-8.4],[159.7,-8.4],[160.6,-8.4],[-80.1,-6.9],[-78.6,-6.9],[-77.1,-6.9],[-75.6,-6.9],[-74.1,-6.9],[-72.6,-6.9],[-71.1,-6.9],[-69.6,-6.9],[-68.1,-6.9],[-66.6,-6.9],[-65,-6.9],[-63.5,-6.9],[-62,-6.9],[-60.5,-6.9],[-59,-6.9],[-57.5,-6.9],[-56,-6.9],[-54.5,-6.9],[-53,-6.9],[-51.4,-6.9],[-49.9,-6.9],[-48.4,-6.9],[-46.9,-6.9],[-45.4,-6.9],[-43.9,-6.9],[-42.4,-6.9],[-40.9,-6.9],[-39.4,-6.9],[-37.8,-6.9],[-36.3,-6.9],[12.7,-6.9],[14.2,-6.9],[15.7,-6.9],[17.2,-6.9],[18.7,-6.9],[20.2,-6.9],[21.7,-6.9],[23.2,-6.9],[24.7,-6.9],[26.3,-6.9],[27.8,-6.9],[29.3,-6.9],[30.8,-6.9],[32.3,-6.9],[33.8,-6.9],[35.3,-6.9],[36.8,-6.9],[38.3,-6.9],[105.4,-6.9],[106.9,-6.9],[108.5,-6.9],[110.5,-6.9],[112,-6.9],[134.2,-6.9],[138.6,-6.9],[140.1,-6.9],[141.6,-6.9],[143.1,-6.9],[144.6,-6.9],[146.1,-6.9],[155.6,-6.9],[156.6,-6.9],[-81.1,-5.3],[-79.6,-5.3],[-78.1,-5.3],[-76.6,-5.3],[-75.1,-5.3],[-73.6,-5.3],[-72.1,-5.3],[-70.6,-5.3],[-69,-5.3],[-67.5,-5.3],[-66,-5.3],[-64.5,-5.3],[-63,-5.3],[-61.5,-5.3],[-60,-5.3],[-58.5,-5.3],[-57,-5.3],[-55.5,-5.3],[-54,-5.3],[-52.5,-5.3],[-51,-5.3],[-49.5,-5.3],[-48,-5.3],[-46.5,-5.3],[-44.9,-5.3],[-43.4,-5.3],[-41.9,-5.3],[-40.4,-5.3],[-38.9,-5.3],[-37.4,-5.3],[-35.9,-5.3],[12,-5.3],[13.5,-5.3],[15,-5.3],[16.5,-5.3],[18,-5.3],[19.5,-5.3],[21.1,-5.3],[22.6,-5.3],[24.1,-5.3],[25.6,-5.3],[27.1,-5.3],[28.6,-5.3],[30.1,-5.3],[31.6,-5.3],[33.1,-5.3],[34.6,-5.3],[36.1,-5.3],[37.6,-5.3],[104.2,-5.3],[105.7,-5.3],[119.4,-5.3],[122.2,-5.3],[137.7,-5.3],[139.2,-5.3],[140.7,-5.3],[142.2,-5.3],[143.7,-5.3],[145.2,-5.3],[149.9,-5.3],[150.9,-5.3],[154.6,-5.3],[-80.8,-3.8],[-79.3,-3.8],[-77.8,-3.8],[-76.3,-3.8],[-74.8,-3.8],[-73.3,-3.8],[-71.7,-3.8],[-70.2,-3.8],[-68.7,-3.8],[-67.2,-3.8],[-65.7,-3.8],[-64.2,-3.8],[-62.7,-3.8],[-61.2,-3.8],[-59.7,-3.8],[-58.2,-3.8],[-56.7,-3.8],[-55.2,-3.8],[-53.7,-3.8],[-52.2,-3.8],[-50.7,-3.8],[-49.2,-3.8],[-47.7,-3.8],[-46.2,-3.8],[-44.7,-3.8],[-43.2,-3.8],[-41.7,-3.8],[-40.2,-3.8],[-38.7,-3.8],[10.9,-3.8],[12.4,-3.8],[13.9,-3.8],[15.4,-3.8],[16.9,-3.8],[18.4,-3.8],[19.9,-3.8],[21.4,-3.8],[22.9,-3.8],[24.4,-3.8],[25.9,-3.8],[27.4,-3.8],[28.9,-3.8],[30.4,-3.8],[31.9,-3.8],[33.4,-3.8],[34.9,-3.8],[36.4,-3.8],[37.9,-3.8],[39.4,-3.8],[102.3,-3.8],[103.8,-3.8],[105.3,-3.8],[114.7,-3.8],[116,-3.8],[119.6,-3.8],[121.1,-3.8],[126.7,-3.8],[130.6,-3.8],[132.8,-3.8],[134.1,-3.8],[135.6,-3.8],[137.1,-3.8],[138.6,-3.8],[140.1,-3.8],[141.6,-3.8],[143.1,-3.8],[152.3,-3.8],[-81,-2.2],[-80,-2.2],[-78.5,-2.2],[-77,-2.2],[-75.5,-2.2],[-74,-2.2],[-72.5,-2.2],[-71,-2.2],[-69.5,-2.2],[-68,-2.2],[-66.5,-2.2],[-65,-2.2],[-63.5,-2.2],[-62,-2.2],[-60.5,-2.2],[-59,-2.2],[-57.5,-2.2],[-56,-2.2],[-54.5,-2.2],[-53,-2.2],[-51.5,-2.2],[-50,-2.2],[-48.5,-2.2],[-47,-2.2],[-45.5,-2.2],[9.5,-2.2],[11,-2.2],[12.5,-2.2],[14,-2.2],[15.5,-2.2],[17,-2.2],[18.5,-2.2],[20,-2.2],[21.5,-2.2],[23,-2.2],[24.5,-2.2],[26,-2.2],[27.5,-2.2],[29,-2.2],[30.5,-2.2],[32,-2.2],[33.5,-2.2],[35,-2.2],[36.5,-2.2],[38,-2.2],[39.5,-2.2],[101,-2.2],[102.5,-2.2],[104,-2.2],[110.1,-2.2],[111.6,-2.2],[113.1,-2.2],[114.6,-2.2],[116.2,-2.2],[119.1,-2.2],[120.6,-2.2],[133.7,-2.2],[136.5,-2.2],[138,-2.2],[-80.5,-0.7],[-79,-0.7],[-77.5,-0.7],[-76,-0.7],[-74.5,-0.7],[-73,-0.7],[-71.5,-0.7],[-70,-0.7],[-68.5,-0.7],[-67,-0.7],[-65.5,-0.7],[-64,-0.7],[-62.5,-0.7],[-61,-0.7],[-59.5,-0.7],[-58,-0.7],[-56.5,-0.7],[-55,-0.7],[-53.5,-0.7],[-52,-0.7],[-50.5,-0.7],[-49,-0.7],[-47.9,-0.7],[8.9,-0.7],[10.4,-0.7],[11.9,-0.7],[13.4,-0.7],[14.9,-0.7],[16.4,-0.7],[17.9,-0.7],[19.4,-0.7],[20.9,-0.7],[22.4,-0.7],[23.9,-0.7],[25.4,-0.7],[26.9,-0.7],[28.4,-0.7],[29.9,-0.7],[31.4,-0.7],[32.9,-0.7],[34.4,-0.7],[35.9,-0.7],[37.4,-0.7],[38.9,-0.7],[40.4,-0.7],[41.9,-0.7],[100.1,-0.7],[101.6,-0.7],[103.1,-0.7],[109.2,-0.7],[110.7,-0.7],[112.2,-0.7],[113.7,-0.7],[115.2,-0.7],[116.7,-0.7],[119.5,-0.7],[123.1,-0.7],[127.9,-0.7],[132,-0.7],[-79.8,0.9],[-78.3,0.9],[-76.8,0.9],[-75.3,0.9],[-73.8,0.9],[-72.3,0.9],[-70.8,0.9],[-69.3,0.9],[-67.8,0.9],[-66.3,0.9],[-64.8,0.9],[-63.3,0.9],[-61.8,0.9],[-60.3,0.9],[-58.8,0.9],[-57.3,0.9],[-55.8,0.9],[-54.3,0.9],[-52.8,0.9],[-51.3,0.9],[9.5,0.9],[11,0.9],[12.5,0.9],[14,0.9],[15.5,0.9],[17,0.9],[18.5,0.9],[20,0.9],[21.5,0.9],[23,0.9],[24.5,0.9],[26,0.9],[27.5,0.9],[29,0.9],[30.5,0.9],[32,0.9],[33.5,0.9],[35,0.9],[36.5,0.9],[38,0.9],[39.5,0.9],[41,0.9],[42.5,0.9],[99,0.9],[100.5,0.9],[102,0.9],[109.1,0.9],[110.6,0.9],[112.1,0.9],[113.6,0.9],[115.1,0.9],[116.6,0.9],[118.1,0.9],[120.4,0.9],[121.9,0.9],[123.4,0.9],[127.4,0.9],[-78.6,2.4],[-77,2.4],[-75.5,2.4],[-74,2.4],[-72.5,2.4],[-71,2.4],[-69.5,2.4],[-68,2.4],[-66.5,2.4],[-65,2.4],[-63.5,2.4],[-62,2.4],[-60.5,2.4],[-59,2.4],[-57.5,2.4],[-56,2.4],[-54.5,2.4],[-53,2.4],[-51.5,2.4],[9.6,2.4],[11.1,2.4],[12.6,2.4],[14.1,2.4],[15.6,2.4],[17.1,2.4],[18.6,2.4],[20.1,2.4],[21.6,2.4],[23.1,2.4],[24.7,2.4],[26.2,2.4],[27.7,2.4],[29.2,2.4],[30.7,2.4],[32.2,2.4],[33.7,2.4],[35.2,2.4],[36.7,2.4],[38.2,2.4],[39.7,2.4],[41.2,2.4],[42.7,2.4],[44.2,2.4],[45.7,2.4],[97.8,2.4],[99.3,2.4],[101.9,2.4],[103.4,2.4],[111.3,2.4],[112.8,2.4],[114.3,2.4],[115.8,2.4],[117.3,2.4],[-77.4,4],[-75.9,4],[-74.4,4],[-72.9,4],[-71.4,4],[-69.8,4],[-68.3,4],[-66.8,4],[-65.3,4],[-63.8,4],[-62.3,4],[-60.8,4],[-59.3,4],[-57.8,4],[-56.3,4],[-54.8,4],[-53.3,4],[-51.8,4],[8.9,4],[10.4,4],[11.9,4],[13.4,4],[14.9,4],[16.4,4],[17.9,4],[19.4,4],[20.9,4],[22.4,4],[23.9,4],[25.4,4],[26.9,4],[28.4,4],[29.9,4],[31.4,4],[32.9,4],[34.4,4],[35.9,4],[37.4,4],[38.9,4],[40.4,4],[41.9,4],[43.4,4],[44.9,4],[46.5,4],[96.3,4],[97.8,4],[100.7,4],[102.2,4],[113.8,4],[115.3,4],[116.8,4],[-77.5,5.5],[-76,5.5],[-74.5,5.5],[-73,5.5],[-71.5,5.5],[-70,5.5],[-68.4,5.5],[-66.9,5.5],[-65.4,5.5],[-63.9,5.5],[-62.4,5.5],[-60.9,5.5],[-59.4,5.5],[-57.9,5.5],[-56.4,5.5],[-54.9,5.5],[-9.8,5.5],[-8.3,5.5],[-6.8,5.5],[-5.3,5.5],[-3.8,5.5],[-2.3,5.5],[-0.8,5.5],[5,5.5],[6.5,5.5],[8,5.5],[9.5,5.5],[11.1,5.5],[12.6,5.5],[14.1,5.5],[15.6,5.5],[17.1,5.5],[18.6,5.5],[20.1,5.5],[21.6,5.5],[23.1,5.5],[24.6,5.5],[26.1,5.5],[27.6,5.5],[29.1,5.5],[30.6,5.5],[32.2,5.5],[33.7,5.5],[35.2,5.5],[36.7,5.5],[38.2,5.5],[39.7,5.5],[41.2,5.5],[42.7,5.5],[44.2,5.5],[45.7,5.5],[47.2,5.5],[48.7,5.5],[100.2,5.5],[101.7,5.5],[115.6,5.5],[117.2,5.5],[118.7,5.5],[-77.8,7.1],[-76.3,7.1],[-74.8,7.1],[-73.3,7.1],[-71.8,7.1],[-70.3,7.1],[-68.8,7.1],[-67.2,7.1],[-65.7,7.1],[-64.2,7.1],[-62.7,7.1],[-61.2,7.1],[-59.7,7.1],[-12,7.1],[-10.5,7.1],[-9,7.1],[-7.5,7.1],[-6,7.1],[-4.5,7.1],[-3,7.1],[-1.5,7.1],[0,7.1],[1.6,7.1],[3.1,7.1],[4.6,7.1],[6.1,7.1],[7.6,7.1],[9.1,7.1],[10.6,7.1],[12.1,7.1],[13.6,7.1],[15.2,7.1],[16.7,7.1],[18.2,7.1],[19.7,7.1],[21.2,7.1],[22.7,7.1],[24.2,7.1],[25.7,7.1],[27.3,7.1],[28.8,7.1],[30.3,7.1],[31.8,7.1],[33.3,7.1],[34.8,7.1],[36.3,7.1],[37.8,7.1],[39.3,7.1],[40.9,7.1],[42.4,7.1],[43.9,7.1],[45.4,7.1],[46.9,7.1],[48.4,7.1],[79.9,7.1],[81.4,7.1],[99.6,7.1],[122,7.1],[124,7.1],[125.5,7.1],[125.9,7.1],[-83.7,8.6],[-82.1,8.6],[-80.6,8.6],[-78.6,8.6],[-76.8,8.6],[-75.2,8.6],[-73.7,8.6],[-72.2,8.6],[-70.7,8.6],[-69.2,8.6],[-67.6,8.6],[-66.1,8.6],[-64.6,8.6],[-63.1,8.6],[-61.6,8.6],[-13.2,8.6],[-11.6,8.6],[-10.1,8.6],[-8.6,8.6],[-7.1,8.6],[-5.6,8.6],[-4.1,8.6],[-2.5,8.6],[-1,8.6],[0.5,8.6],[2,8.6],[3.5,8.6],[5,8.6],[6.6,8.6],[8.1,8.6],[9.6,8.6],[11.1,8.6],[12.6,8.6],[14.1,8.6],[15.7,8.6],[17.2,8.6],[18.7,8.6],[20.2,8.6],[21.7,8.6],[23.2,8.6],[24.8,8.6],[26.3,8.6],[27.8,8.6],[29.3,8.6],[30.8,8.6],[32.4,8.6],[33.9,8.6],[35.4,8.6],[36.9,8.6],[38.4,8.6],[39.9,8.6],[41.5,8.6],[43,8.6],[44.5,8.6],[46,8.6],[47.5,8.6],[49,8.6],[76.9,8.6],[79.8,8.6],[98.2,8.6],[99.7,8.6],[105.2,8.6],[117.4,8.6],[123.4,8.6],[124.7,8.6],[126.2,8.6],[-85.8,10.2],[-84.3,10.2],[-75.6,10.2],[-74.1,10.2],[-72.6,10.2],[-71.4,10.2],[-69.9,10.2],[-68.4,10.2],[-66.8,10.2],[-64.7,10.2],[-63.2,10.2],[-61.9,10.2],[-14.6,10.2],[-13.1,10.2],[-11.6,10.2],[-10,10.2],[-8.5,10.2],[-7,10.2],[-5.5,10.2],[-3.9,10.2],[-2.4,10.2],[-0.9,10.2],[0.6,10.2],[2.2,10.2],[3.7,10.2],[5.2,10.2],[6.7,10.2],[8.3,10.2],[9.8,10.2],[11.3,10.2],[12.8,10.2],[14.4,10.2],[15.9,10.2],[17.4,10.2],[18.9,10.2],[20.5,10.2],[22,10.2],[23.5,10.2],[25,10.2],[26.6,10.2],[28.1,10.2],[29.6,10.2],[31.1,10.2],[32.6,10.2],[34.2,10.2],[35.7,10.2],[37.2,10.2],[38.7,10.2],[40.3,10.2],[41.8,10.2],[43.3,10.2],[44.8,10.2],[46.4,10.2],[47.9,10.2],[49.4,10.2],[76.1,10.2],[77.7,10.2],[79.2,10.2],[98.6,10.2],[104.7,10.2],[106.2,10.2],[118.8,10.2],[122.7,10.2],[124.8,10.2],[-86.4,11.7],[-84.9,11.7],[-72.5,11.7],[-70.3,11.7],[-16.3,11.7],[-14.7,11.7],[-13.2,11.7],[-11.7,11.7],[-10.1,11.7],[-8.6,11.7],[-7.1,11.7],[-5.5,11.7],[-4,11.7],[-2.5,11.7],[-0.9,11.7],[0.6,11.7],[2.1,11.7],[3.7,11.7],[5.2,11.7],[6.7,11.7],[8.2,11.7],[9.8,11.7],[11.3,11.7],[12.8,11.7],[14.4,11.7],[15.9,11.7],[17.4,11.7],[19,11.7],[20.5,11.7],[22,11.7],[23.6,11.7],[25.1,11.7],[26.6,11.7],[28.2,11.7],[29.7,11.7],[31.2,11.7],[32.8,11.7],[34.3,11.7],[35.8,11.7],[37.4,11.7],[38.9,11.7],[40.4,11.7],[42,11.7],[50.4,11.7],[75.4,11.7],[77,11.7],[78.5,11.7],[98.6,11.7],[102.8,11.7],[104.4,11.7],[105.9,11.7],[107.4,11.7],[109,11.7],[121.9,11.7],[124.9,11.7],[-88.8,13.3],[-87.5,13.3],[-86,13.3],[-84.4,13.3],[-16.8,13.3],[-15.2,13.3],[-13.7,13.3],[-12.2,13.3],[-10.6,13.3],[-9.1,13.3],[-7.5,13.3],[-6,13.3],[-4.4,13.3],[-2.9,13.3],[-1.4,13.3],[0.2,13.3],[1.7,13.3],[3.3,13.3],[4.8,13.3],[6.3,13.3],[7.9,13.3],[9.4,13.3],[11,13.3],[12.5,13.3],[14.1,13.3],[15.6,13.3],[17.1,13.3],[18.7,13.3],[20.2,13.3],[21.8,13.3],[23.3,13.3],[24.8,13.3],[26.4,13.3],[27.9,13.3],[29.5,13.3],[31,13.3],[32.5,13.3],[34.1,13.3],[35.6,13.3],[37.2,13.3],[38.7,13.3],[40.3,13.3],[41.8,13.3],[43.2,13.3],[44.8,13.3],[74.8,13.3],[76.3,13.3],[77.8,13.3],[79.4,13.3],[98.3,13.3],[99.9,13.3],[101,13.3],[102.5,13.3],[104.1,13.3],[105.6,13.3],[107.1,13.3],[108.7,13.3],[120.4,13.3],[122.6,13.3],[123.1,13.3],[-92.6,14.8],[-91,14.8],[-89.5,14.8],[-87.9,14.8],[-86.4,14.8],[-84.8,14.8],[-83.3,14.8],[-17.3,14.8],[-15.7,14.8],[-14.2,14.8],[-12.6,14.8],[-11.1,14.8],[-9.5,14.8],[-8,14.8],[-6.4,14.8],[-4.9,14.8],[-3.3,14.8],[-1.8,14.8],[-0.2,14.8],[1.3,14.8],[2.9,14.8],[4.4,14.8],[6,14.8],[7.5,14.8],[9.1,14.8],[10.6,14.8],[12.2,14.8],[13.7,14.8],[15.3,14.8],[16.8,14.8],[18.4,14.8],[19.9,14.8],[21.5,14.8],[23,14.8],[24.6,14.8],[26.2,14.8],[27.7,14.8],[29.3,14.8],[30.8,14.8],[32.4,14.8],[33.9,14.8],[35.5,14.8],[37,14.8],[38.6,14.8],[40.1,14.8],[42.9,14.8],[44.4,14.8],[46,14.8],[47.5,14.8],[49.1,14.8],[74.2,14.8],[75.8,14.8],[77.3,14.8],[78.9,14.8],[97.8,14.8],[99.3,14.8],[100.9,14.8],[102.4,14.8],[104,14.8],[105.6,14.8],[107.1,14.8],[108.7,14.8],[120.2,14.8],[-98.5,16.4],[-97,16.4],[-95.4,16.4],[-93.8,16.4],[-92.3,16.4],[-90.7,16.4],[-89.2,16.4],[-16.5,16.4],[-15,16.4],[-13.4,16.4],[-11.9,16.4],[-10.3,16.4],[-8.7,16.4],[-7.2,16.4],[-5.6,16.4],[-4,16.4],[-2.5,16.4],[-0.9,16.4],[0.6,16.4],[2.2,16.4],[3.8,16.4],[5.3,16.4],[6.9,16.4],[8.5,16.4],[10,16.4],[11.6,16.4],[13.2,16.4],[14.7,16.4],[16.3,16.4],[17.8,16.4],[19.4,16.4],[21,16.4],[22.5,16.4],[24.1,16.4],[25.7,16.4],[27.2,16.4],[28.8,16.4],[30.4,16.4],[31.9,16.4],[33.5,16.4],[35,16.4],[36.6,16.4],[38.2,16.4],[42.8,16.4],[44.3,16.4],[45.9,16.4],[47.5,16.4],[49,16.4],[50.6,16.4],[52.2,16.4],[73.4,16.4],[75,16.4],[76.5,16.4],[78.1,16.4],[79.7,16.4],[81.2,16.4],[94.3,16.4],[95.9,16.4],[97.5,16.4],[99,16.4],[100.6,16.4],[102.1,16.4],[103.7,16.4],[105.3,16.4],[106.8,16.4],[119.9,16.4],[120.3,16.4],[121.9,16.4],[-102.2,17.9],[-100.6,17.9],[-99,17.9],[-97.5,17.9],[-95.9,17.9],[-94.3,17.9],[-92.7,17.9],[-91.2,17.9],[-89.6,17.9],[-77.9,17.9],[-76.3,17.9],[-71.7,17.9],[-67.2,17.9],[-16.1,17.9],[-14.6,17.9],[-13,17.9],[-11.4,17.9],[-9.8,17.9],[-8.2,17.9],[-6.7,17.9],[-5.1,17.9],[-3.5,17.9],[-1.9,17.9],[-0.4,17.9],[1.2,17.9],[2.8,17.9],[4.4,17.9],[5.9,17.9],[7.5,17.9],[9.1,17.9],[10.7,17.9],[12.2,17.9],[13.8,17.9],[15.4,17.9],[17,17.9],[18.6,17.9],[20.1,17.9],[21.7,17.9],[23.3,17.9],[24.9,17.9],[26.4,17.9],[28,17.9],[29.6,17.9],[31.2,17.9],[32.7,17.9],[34.3,17.9],[35.9,17.9],[37.5,17.9],[41.7,17.9],[43.3,17.9],[44.9,17.9],[46.4,17.9],[48,17.9],[49.6,17.9],[51.2,17.9],[52.7,17.9],[54.3,17.9],[55.9,17.9],[73.1,17.9],[74.7,17.9],[76.2,17.9],[77.8,17.9],[79.4,17.9],[81,17.9],[82.5,17.9],[94.4,17.9],[95.9,17.9],[97.5,17.9],[99.1,17.9],[100.7,17.9],[102.2,17.9],[103.8,17.9],[105.4,17.9],[120.5,17.9],[122.1,17.9],[-156,19.5],[-105.2,19.5],[-103.6,19.5],[-102,19.5],[-100.4,19.5],[-98.8,19.5],[-97.2,19.5],[-90.7,19.5],[-89.1,19.5],[-87.5,19.5],[-72.8,19.5],[-71.2,19.5],[-16.4,19.5],[-14.8,19.5],[-13.2,19.5],[-11.6,19.5],[-10,19.5],[-8.4,19.5],[-6.8,19.5],[-5.2,19.5],[-3.6,19.5],[-2.1,19.5],[-0.5,19.5],[1.1,19.5],[2.7,19.5],[4.3,19.5],[5.9,19.5],[7.5,19.5],[9.1,19.5],[10.7,19.5],[12.3,19.5],[13.9,19.5],[15.4,19.5],[17,19.5],[18.6,19.5],[20.2,19.5],[21.8,19.5],[23.4,19.5],[25,19.5],[26.6,19.5],[28.2,19.5],[29.8,19.5],[31.4,19.5],[32.9,19.5],[34.5,19.5],[36.1,19.5],[40.9,19.5],[42.5,19.5],[44.1,19.5],[45.7,19.5],[47.3,19.5],[48.9,19.5],[50.4,19.5],[52,19.5],[53.6,19.5],[55.2,19.5],[56.8,19.5],[72.8,19.5],[74.4,19.5],[76,19.5],[77.6,19.5],[79.2,19.5],[80.8,19.5],[82.3,19.5],[83.9,19.5],[93.6,19.5],[95.2,19.5],[96.7,19.5],[98.3,19.5],[99.9,19.5],[101.5,19.5],[103.1,19.5],[104.7,19.5],[108.7,19.5],[110.3,19.5],[-105.3,21],[-103.7,21],[-102.1,21],[-100.5,21],[-98.9,21],[-90.2,21],[-88.6,21],[-87,21],[-78.5,21],[-76.9,21],[-17.1,21],[-15.5,21],[-13.9,21],[-12.3,21],[-10.7,21],[-9.1,21],[-7.4,21],[-5.8,21],[-4.2,21],[-2.6,21],[-1,21],[0.6,21],[2.2,21],[3.8,21],[5.4,21],[7,21],[8.6,21],[10.2,21],[11.8,21],[13.5,21],[15.1,21],[16.7,21],[18.3,21],[19.9,21],[21.5,21],[23.1,21],[24.7,21],[26.3,21],[27.9,21],[29.5,21],[31.1,21],[32.7,21],[34.3,21],[36,21],[39.3,21],[40.9,21],[42.5,21],[44.1,21],[45.7,21],[47.3,21],[48.9,21],[50.5,21],[52.1,21],[53.7,21],[55.3,21],[57,21],[58.6,21],[70.3,21],[72.7,21],[74.3,21],[75.9,21],[77.5,21],[79.1,21],[80.7,21],[82.3,21],[83.9,21],[85.5,21],[92.2,21],[93.8,21],[95.4,21],[97,21],[98.6,21],[100.2,21],[101.8,21],[103.4,21],[105,21],[106.7,21],[109.6,21],[-105.9,22.6],[-104.3,22.6],[-102.6,22.6],[-101,22.6],[-99.4,22.6],[-84.2,22.6],[-81.8,22.6],[-80.2,22.6],[-16.4,22.6],[-14.7,22.6],[-13.1,22.6],[-11.5,22.6],[-9.9,22.6],[-8.2,22.6],[-6.6,22.6],[-5,22.6],[-3.4,22.6],[-1.7,22.6],[-0.1,22.6],[1.5,22.6],[3.1,22.6],[4.8,22.6],[6.4,22.6],[8,22.6],[9.6,22.6],[11.3,22.6],[12.9,22.6],[14.5,22.6],[16.1,22.6],[17.8,22.6],[19.4,22.6],[21,22.6],[22.6,22.6],[24.3,22.6],[25.9,22.6],[27.5,22.6],[29.1,22.6],[30.8,22.6],[32.4,22.6],[34,22.6],[35.6,22.6],[39.1,22.6],[40.7,22.6],[42.3,22.6],[44,22.6],[45.6,22.6],[47.2,22.6],[48.8,22.6],[50.5,22.6],[52.1,22.6],[53.7,22.6],[55.3,22.6],[57,22.6],[58.6,22.6],[69.5,22.6],[71.1,22.6],[72.7,22.6],[74.4,22.6],[76,22.6],[77.6,22.6],[79.2,22.6],[80.9,22.6],[82.5,22.6],[84.1,22.6],[85.7,22.6],[87.4,22.6],[89,22.6],[91.5,22.6],[93.2,22.6],[94.8,22.6],[96.4,22.6],[98,22.6],[99.7,22.6],[101.3,22.6],[102.9,22.6],[104.5,22.6],[106.2,22.6],[107.8,22.6],[109.4,22.6],[111,22.6],[112.7,22.6],[114.3,22.6],[120.3,22.6],[-111.2,24.1],[-107.4,24.1],[-105.8,24.1],[-104.1,24.1],[-102.5,24.1],[-100.8,24.1],[-99.2,24.1],[-77.9,24.1],[-15.6,24.1],[-14,24.1],[-12.3,24.1],[-10.7,24.1],[-9,24.1],[-7.4,24.1],[-5.8,24.1],[-4.1,24.1],[-2.5,24.1],[-0.8,24.1],[0.8,24.1],[2.5,24.1],[4.1,24.1],[5.8,24.1],[7.4,24.1],[9,24.1],[10.7,24.1],[12.3,24.1],[14,24.1],[15.6,24.1],[17.3,24.1],[18.9,24.1],[20.6,24.1],[22.2,24.1],[23.8,24.1],[25.5,24.1],[27.1,24.1],[28.8,24.1],[30.4,24.1],[32.1,24.1],[33.7,24.1],[35.3,24.1],[37.9,24.1],[39.5,24.1],[41.2,24.1],[42.8,24.1],[44.5,24.1],[46.1,24.1],[47.7,24.1],[49.4,24.1],[51,24.1],[52.4,24.1],[54,24.1],[55.7,24.1],[67.3,24.1],[69,24.1],[70.6,24.1],[72.2,24.1],[73.9,24.1],[75.5,24.1],[77.2,24.1],[78.8,24.1],[80.5,24.1],[82.1,24.1],[83.7,24.1],[85.4,24.1],[87,24.1],[88.7,24.1],[90.3,24.1],[92,24.1],[93.6,24.1],[95.3,24.1],[96.9,24.1],[98.5,24.1],[100.2,24.1],[101.8,24.1],[103.5,24.1],[105.1,24.1],[106.8,24.1],[108.4,24.1],[110,24.1],[111.7,24.1],[113.3,24.1],[115,24.1],[116.6,24.1],[120.5,24.1],[-112.2,25.7],[-109.3,25.7],[-107.7,25.7],[-106,25.7],[-104.4,25.7],[-102.7,25.7],[-101,25.7],[-99.4,25.7],[-97.7,25.7],[-81.4,25.7],[-14.7,25.7],[-13.1,25.7],[-11.4,25.7],[-9.7,25.7],[-8.1,25.7],[-6.4,25.7],[-4.8,25.7],[-3.1,25.7],[-1.4,25.7],[0.2,25.7],[1.9,25.7],[3.6,25.7],[5.2,25.7],[6.9,25.7],[8.6,25.7],[10.2,25.7],[11.9,25.7],[13.6,25.7],[15.2,25.7],[16.9,25.7],[18.6,25.7],[20.2,25.7],[21.9,25.7],[23.5,25.7],[25.2,25.7],[26.9,25.7],[28.5,25.7],[30.2,25.7],[31.9,25.7],[33.5,25.7],[36.8,25.7],[38.4,25.7],[40.1,25.7],[41.7,25.7],[43.4,25.7],[45.1,25.7],[46.7,25.7],[48.4,25.7],[50.1,25.7],[50.8,25.7],[55.7,25.7],[57.4,25.7],[59.1,25.7],[60.7,25.7],[62.4,25.7],[64.1,25.7],[65.7,25.7],[67.4,25.7],[69.1,25.7],[70.7,25.7],[72.4,25.7],[74,25.7],[75.7,25.7],[77.4,25.7],[79,25.7],[80.7,25.7],[82.4,25.7],[84,25.7],[85.7,25.7],[87.4,25.7],[89,25.7],[90.7,25.7],[92.4,25.7],[94,25.7],[95.7,25.7],[97.4,25.7],[99,25.7],[100.7,25.7],[102.3,25.7],[104,25.7],[105.7,25.7],[107.3,25.7],[109,25.7],[110.7,25.7],[112.3,25.7],[114,25.7],[115.7,25.7],[117.3,25.7],[119,25.7],[-114.6,27.2],[-113,27.2],[-110.4,27.2],[-108.7,27.2],[-107,27.2],[-105.4,27.2],[-103.7,27.2],[-102,27.2],[-100.3,27.2],[-98.6,27.2],[-82.5,27.2],[-80.9,27.2],[-13.3,27.2],[-11.7,27.2],[-10,27.2],[-8.3,27.2],[-6.6,27.2],[-4.9,27.2],[-3.2,27.2],[-1.5,27.2],[0.2,27.2],[1.8,27.2],[3.5,27.2],[5.2,27.2],[6.9,27.2],[8.6,27.2],[10.3,27.2],[12,27.2],[13.7,27.2],[15.3,27.2],[17,27.2],[18.7,27.2],[20.4,27.2],[22.1,27.2],[23.8,27.2],[25.5,27.2],[27.1,27.2],[28.8,27.2],[30.5,27.2],[32.2,27.2],[35.7,27.2],[37.4,27.2],[39.1,27.2],[40.8,27.2],[42.5,27.2],[44.2,27.2],[45.9,27.2],[47.5,27.2],[49.2,27.2],[52.9,27.2],[54.6,27.2],[56.3,27.2],[58,27.2],[59.7,27.2],[61.4,27.2],[63.1,27.2],[64.7,27.2],[66.4,27.2],[68.1,27.2],[69.8,27.2],[71.5,27.2],[73.2,27.2],[74.9,27.2],[76.6,27.2],[78.2,27.2],[79.9,27.2],[81.6,27.2],[83.3,27.2],[85,27.2],[86.7,27.2],[88.4,27.2],[90.1,27.2],[91.7,27.2],[93.4,27.2],[95.1,27.2],[96.8,27.2],[98.5,27.2],[100.2,27.2],[101.9,27.2],[103.6,27.2],[105.2,27.2],[106.9,27.2],[108.6,27.2],[110.3,27.2],[112,27.2],[113.7,27.2],[115.4,27.2],[117.1,27.2],[118.7,27.2],[120.4,27.2],[-114.4,28.8],[-112,28.8],[-110.3,28.8],[-108.6,28.8],[-106.9,28.8],[-105.2,28.8],[-103.5,28.8],[-101.8,28.8],[-100.1,28.8],[-98.3,28.8],[-96.6,28.8],[-82.8,28.8],[-81.1,28.8],[-10.9,28.8],[-9.2,28.8],[-7.5,28.8],[-5.8,28.8],[-4.1,28.8],[-2.3,28.8],[-0.6,28.8],[1.1,28.8],[2.8,28.8],[4.5,28.8],[6.2,28.8],[7.9,28.8],[9.6,28.8],[11.4,28.8],[13.1,28.8],[14.8,28.8],[16.5,28.8],[18.2,28.8],[19.9,28.8],[21.6,28.8],[23.3,28.8],[25,28.8],[26.8,28.8],[28.5,28.8],[30.2,28.8],[31.9,28.8],[32.9,28.8],[34.8,28.8],[36.5,28.8],[38.2,28.8],[39.9,28.8],[41.6,28.8],[43.4,28.8],[45.1,28.8],[46.8,28.8],[50.9,28.8],[52.6,28.8],[54.3,28.8],[56,28.8],[57.7,28.8],[59.5,28.8],[61.2,28.8],[62.9,28.8],[64.6,28.8],[66.3,28.8],[68,28.8],[69.7,28.8],[71.4,28.8],[73.2,28.8],[74.9,28.8],[76.6,28.8],[78.3,28.8],[80,28.8],[81.7,28.8],[83.4,28.8],[85.1,28.8],[86.8,28.8],[88.6,28.8],[90.3,28.8],[92,28.8],[93.7,28.8],[95.4,28.8],[97.1,28.8],[98.8,28.8],[100.5,28.8],[102.3,28.8],[104,28.8],[105.7,28.8],[107.4,28.8],[109.1,28.8],[110.8,28.8],[112.5,28.8],[114.2,28.8],[115.9,28.8],[117.7,28.8],[119.4,28.8],[121.1,28.8],[-116,30.3],[-113,30.3],[-111.2,30.3],[-109.5,30.3],[-107.8,30.3],[-106,30.3],[-104.3,30.3],[-102.5,30.3],[-100.8,30.3],[-99.1,30.3],[-97.3,30.3],[-95.6,30.3],[-93.9,30.3],[-92.1,30.3],[-90.4,30.3],[-87.9,30.3],[-86.2,30.3],[-84.5,30.3],[-82.8,30.3],[-9.7,30.3],[-7.9,30.3],[-6.2,30.3],[-4.5,30.3],[-2.7,30.3],[-1,30.3],[0.8,30.3],[2.5,30.3],[4.2,30.3],[6,30.3],[7.7,30.3],[9.5,30.3],[11.2,30.3],[12.9,30.3],[14.7,30.3],[16.4,30.3],[18.1,30.3],[19.2,30.3],[21,30.3],[22.7,30.3],[24.4,30.3],[26.2,30.3],[27.9,30.3],[29.7,30.3],[31.4,30.3],[33.1,30.3],[34.9,30.3],[36.6,30.3],[38.3,30.3],[40.1,30.3],[41.8,30.3],[43.6,30.3],[45.3,30.3],[47,30.3],[48.8,30.3],[50.5,30.3],[52.3,30.3],[54,30.3],[55.7,30.3],[57.5,30.3],[59.2,30.3],[60.9,30.3],[62.7,30.3],[64.4,30.3],[66.2,30.3],[67.9,30.3],[69.6,30.3],[71.4,30.3],[73.1,30.3],[74.8,30.3],[76.6,30.3],[78.3,30.3],[80.1,30.3],[81.8,30.3],[83.5,30.3],[85.3,30.3],[87,30.3],[88.8,30.3],[90.5,30.3],[92.2,30.3],[94,30.3],[95.7,30.3],[97.4,30.3],[99.2,30.3],[100.9,30.3],[102.7,30.3],[104.4,30.3],[106.1,30.3],[107.9,30.3],[109.6,30.3],[111.4,30.3],[113.1,30.3],[114.8,30.3],[116.6,30.3],[118.3,30.3],[120,30.3],[-116.8,31.9],[-115.1,31.9],[-113.3,31.9],[-111.5,31.9],[-109.8,31.9],[-108,31.9],[-106.2,31.9],[-104.5,31.9],[-102.7,31.9],[-100.9,31.9],[-99.2,31.9],[-97.4,31.9],[-95.6,31.9],[-93.9,31.9],[-92.1,31.9],[-90.3,31.9],[-88.6,31.9],[-86.8,31.9],[-85,31.9],[-83.3,31.9],[-81.5,31.9],[-9.5,31.9],[-7.7,31.9],[-5.9,31.9],[-4.1,31.9],[-2.4,31.9],[-0.6,31.9],[1.2,31.9],[2.9,31.9],[4.7,31.9],[6.5,31.9],[8.2,31.9],[10,31.9],[11.8,31.9],[13.5,31.9],[15.3,31.9],[19.9,31.9],[21.6,31.9],[23.4,31.9],[34.7,31.9],[36.4,31.9],[38.2,31.9],[40,31.9],[41.7,31.9],[43.5,31.9],[45.3,31.9],[47,31.9],[48.8,31.9],[50.6,31.9],[52.3,31.9],[54.1,31.9],[55.9,31.9],[57.6,31.9],[59.4,31.9],[61.2,31.9],[62.9,31.9],[64.7,31.9],[66.5,31.9],[68.3,31.9],[70,31.9],[71.8,31.9],[73.6,31.9],[75.3,31.9],[77.1,31.9],[78.9,31.9],[80.6,31.9],[82.4,31.9],[84.2,31.9],[85.9,31.9],[87.7,31.9],[89.5,31.9],[91.2,31.9],[93,31.9],[94.8,31.9],[96.5,31.9],[98.3,31.9],[100.1,31.9],[101.8,31.9],[103.6,31.9],[105.4,31.9],[107.1,31.9],[108.9,31.9],[110.7,31.9],[112.4,31.9],[114.2,31.9],[116,31.9],[117.7,31.9],[119.5,31.9],[121.3,31.9],[130.3,31.9],[-117.7,33.4],[-116,33.4],[-114.2,33.4],[-112.4,33.4],[-110.6,33.4],[-108.8,33.4],[-107,33.4],[-105.2,33.4],[-103.4,33.4],[-101.6,33.4],[-99.8,33.4],[-98,33.4],[-96.2,33.4],[-94.4,33.4],[-92.6,33.4],[-90.8,33.4],[-89,33.4],[-87.2,33.4],[-85.4,33.4],[-83.6,33.4],[-81.8,33.4],[-80,33.4],[-8.2,33.4],[-6.4,33.4],[-4.6,33.4],[-2.8,33.4],[-1,33.4],[0.8,33.4],[2.6,33.4],[4.4,33.4],[6.2,33.4],[8,33.4],[9.8,33.4],[35.3,33.4],[37.1,33.4],[38.9,33.4],[40.7,33.4],[42.5,33.4],[44.3,33.4],[46.1,33.4],[47.9,33.4],[49.7,33.4],[51.5,33.4],[53.3,33.4],[55.1,33.4],[56.8,33.4],[58.6,33.4],[60.4,33.4],[62.2,33.4],[64,33.4],[65.8,33.4],[67.6,33.4],[69.4,33.4],[71.2,33.4],[73,33.4],[74.8,33.4],[76.6,33.4],[78.4,33.4],[80.2,33.4],[82,33.4],[83.8,33.4],[85.6,33.4],[87.4,33.4],[89.2,33.4],[91,33.4],[92.8,33.4],[94.6,33.4],[96.4,33.4],[98.2,33.4],[100,33.4],[101.8,33.4],[103.6,33.4],[105.4,33.4],[107.2,33.4],[109,33.4],[110.8,33.4],[112.6,33.4],[114.4,33.4],[116.2,33.4],[118,33.4],[119.8,33.4],[129.9,33.4],[132.4,33.4],[133.9,33.4],[-120.7,35],[-118.8,35],[-117,35],[-115.2,35],[-113.3,35],[-111.5,35],[-109.7,35],[-107.8,35],[-106,35],[-104.2,35],[-102.4,35],[-100.5,35],[-98.7,35],[-96.9,35],[-95,35],[-93.2,35],[-91.4,35],[-89.5,35],[-87.7,35],[-85.9,35],[-84,35],[-82.2,35],[-80.4,35],[-78.5,35],[-76.7,35],[-6.3,35],[-4.4,35],[-2.6,35],[-0.8,35],[1.1,35],[2.9,35],[4.7,35],[6.5,35],[8.4,35],[10.2,35],[24.7,35],[32.4,35],[36,35],[37.8,35],[39.6,35],[41.4,35],[43.3,35],[45.1,35],[46.9,35],[48.8,35],[50.6,35],[52.4,35],[54.3,35],[56.1,35],[57.9,35],[59.8,35],[61.6,35],[63.4,35],[65.2,35],[67.1,35],[68.9,35],[70.7,35],[72.6,35],[74.4,35],[76.2,35],[78.1,35],[79.9,35],[81.7,35],[83.6,35],[85.4,35],[87.2,35],[89.1,35],[90.9,35],[92.7,35],[94.5,35],[96.4,35],[98.2,35],[100,35],[101.9,35],[103.7,35],[105.5,35],[107.4,35],[109.2,35],[111,35],[112.9,35],[114.7,35],[116.5,35],[118.4,35],[126.4,35],[128.3,35],[132.1,35],[134,35],[135.8,35],[137.6,35],[139.5,35],[-121.9,36.5],[-120,36.5],[-118.2,36.5],[-116.3,36.5],[-114.4,36.5],[-112.6,36.5],[-110.7,36.5],[-108.8,36.5],[-107,36.5],[-105.1,36.5],[-103.2,36.5],[-101.4,36.5],[-99.5,36.5],[-97.6,36.5],[-95.8,36.5],[-93.9,36.5],[-92,36.5],[-90.2,36.5],[-88.3,36.5],[-86.4,36.5],[-84.6,36.5],[-82.7,36.5],[-80.8,36.5],[-79,36.5],[-77.1,36.5],[-6.3,36.5],[1.3,36.5],[3.2,36.5],[5.1,36.5],[6.9,36.5],[8.8,36.5],[10.7,36.5],[22.2,36.5],[29,36.5],[31.8,36.5],[33.6,36.5],[36,36.5],[37.9,36.5],[39.8,36.5],[41.7,36.5],[43.5,36.5],[45.4,36.5],[47.3,36.5],[49.1,36.5],[51,36.5],[52.9,36.5],[54.7,36.5],[56.6,36.5],[58.5,36.5],[60.3,36.5],[62.2,36.5],[64.1,36.5],[65.9,36.5],[67.8,36.5],[69.7,36.5],[71.5,36.5],[73.4,36.5],[75.3,36.5],[77.1,36.5],[79,36.5],[80.9,36.5],[82.7,36.5],[84.6,36.5],[86.5,36.5],[88.3,36.5],[90.2,36.5],[92.1,36.5],[93.9,36.5],[95.8,36.5],[97.7,36.5],[99.5,36.5],[101.4,36.5],[103.3,36.5],[105.1,36.5],[107,36.5],[108.9,36.5],[110.7,36.5],[112.6,36.5],[114.5,36.5],[116.3,36.5],[118.2,36.5],[120.1,36.5],[126.2,36.5],[128,36.5],[136.3,36.5],[138.2,36.5],[140,36.5],[-123,38.1],[-121.1,38.1],[-119.2,38.1],[-117.3,38.1],[-115.4,38.1],[-113.5,38.1],[-111.6,38.1],[-109.7,38.1],[-107.8,38.1],[-105.8,38.1],[-103.9,38.1],[-102,38.1],[-100.1,38.1],[-98.2,38.1],[-96.3,38.1],[-94.4,38.1],[-92.5,38.1],[-90.6,38.1],[-88.7,38.1],[-86.8,38.1],[-84.9,38.1],[-83,38.1],[-81.1,38.1],[-79.2,38.1],[-77.3,38.1],[-75.9,38.1],[-8.8,38.1],[-6.9,38.1],[-5,38.1],[-3,38.1],[-1.1,38.1],[12.6,38.1],[14.8,38.1],[15.7,38.1],[21.2,38.1],[23.1,38.1],[26.4,38.1],[28.3,38.1],[30.3,38.1],[32.2,38.1],[34.1,38.1],[36,38.1],[37.9,38.1],[39.8,38.1],[41.7,38.1],[43.6,38.1],[45.5,38.1],[47.4,38.1],[53.7,38.1],[55.6,38.1],[57.5,38.1],[59.5,38.1],[61.4,38.1],[63.3,38.1],[65.2,38.1],[67.1,38.1],[69,38.1],[70.9,38.1],[72.8,38.1],[74.7,38.1],[76.6,38.1],[78.5,38.1],[80.4,38.1],[82.3,38.1],[84.2,38.1],[86.1,38.1],[88,38.1],[90,38.1],[91.9,38.1],[93.8,38.1],[95.7,38.1],[97.6,38.1],[99.5,38.1],[101.4,38.1],[103.3,38.1],[105.2,38.1],[107.1,38.1],[109,38.1],[110.9,38.1],[112.8,38.1],[114.7,38.1],[116.6,38.1],[124.7,38.1],[126.6,38.1],[128.5,38.1],[139.3,38.1],[-123.9,39.6],[-121.9,39.6],[-120,39.6],[-118,39.6],[-116.1,39.6],[-114.1,39.6],[-112.2,39.6],[-110.2,39.6],[-108.3,39.6],[-106.3,39.6],[-104.4,39.6],[-102.4,39.6],[-100.5,39.6],[-98.5,39.6],[-96.6,39.6],[-94.6,39.6],[-92.7,39.6],[-90.7,39.6],[-88.8,39.6],[-86.8,39.6],[-84.9,39.6],[-83,39.6],[-81,39.6],[-79.1,39.6],[-77.1,39.6],[-75.2,39.6],[-9.2,39.6],[-7.2,39.6],[-5.3,39.6],[-3.3,39.6],[-1.4,39.6],[8.4,39.6],[15.6,39.6],[20.1,39.6],[22,39.6],[26.4,39.6],[28.3,39.6],[30.3,39.6],[32.2,39.6],[34.2,39.6],[36.1,39.6],[38.1,39.6],[40,39.6],[42,39.6],[43.9,39.6],[45.9,39.6],[47.8,39.6],[53.2,39.6],[55.2,39.6],[57.1,39.6],[59.1,39.6],[61,39.6],[63,39.6],[64.9,39.6],[66.9,39.6],[68.8,39.6],[70.8,39.6],[72.7,39.6],[74.7,39.6],[76.6,39.6],[78.6,39.6],[80.5,39.6],[82.5,39.6],[84.4,39.6],[86.4,39.6],[88.3,39.6],[90.3,39.6],[92.2,39.6],[94.2,39.6],[96.1,39.6],[98.1,39.6],[100,39.6],[102,39.6],[103.9,39.6],[105.9,39.6],[107.8,39.6],[109.7,39.6],[111.7,39.6],[113.6,39.6],[115.6,39.6],[117.5,39.6],[121.5,39.6],[125,39.6],[126.9,39.6],[140.1,39.6],[-124.2,41.2],[-122.2,41.2],[-120.2,41.2],[-118.2,41.2],[-116.2,41.2],[-114.2,41.2],[-112.2,41.2],[-110.2,41.2],[-108.3,41.2],[-106.3,41.2],[-104.3,41.2],[-102.3,41.2],[-100.3,41.2],[-98.3,41.2],[-96.3,41.2],[-94.3,41.2],[-92.3,41.2],[-90.3,41.2],[-88.3,41.2],[-86.3,41.2],[-84.3,41.2],[-82.3,41.2],[-80.3,41.2],[-78.3,41.2],[-76.4,41.2],[-74.4,41.2],[-8.8,41.2],[-6.8,41.2],[-4.8,41.2],[-2.8,41.2],[-0.8,41.2],[1.2,41.2],[9.2,41.2],[13.6,41.2],[15.6,41.2],[19.4,41.2],[21.4,41.2],[23.4,41.2],[25.4,41.2],[27.3,41.2],[29.2,41.2],[31.3,41.2],[33.3,41.2],[35.3,41.2],[40.9,41.2],[42.9,41.2],[44.9,41.2],[46.9,41.2],[48.9,41.2],[52.8,41.2],[54.5,41.2],[56.5,41.2],[58.5,41.2],[60.4,41.2],[62.4,41.2],[64.4,41.2],[66.4,41.2],[68.4,41.2],[70.4,41.2],[72.4,41.2],[74.4,41.2],[76.4,41.2],[78.4,41.2],[80.4,41.2],[82.4,41.2],[84.4,41.2],[86.4,41.2],[88.4,41.2],[90.4,41.2],[92.3,41.2],[94.3,41.2],[96.3,41.2],[98.3,41.2],[100.3,41.2],[102.3,41.2],[104.3,41.2],[106.3,41.2],[108.3,41.2],[110.3,41.2],[112.3,41.2],[114.3,41.2],[116.3,41.2],[118.3,41.2],[120.3,41.2],[122.2,41.2],[124.2,41.2],[126.2,41.2],[128.2,41.2],[140.3,41.2],[-124.5,42.7],[-122.4,42.7],[-120.4,42.7],[-118.4,42.7],[-116.3,42.7],[-114.3,42.7],[-112.2,42.7],[-110.2,42.7],[-108.1,42.7],[-106.1,42.7],[-104.1,42.7],[-102,42.7],[-100,42.7],[-97.9,42.7],[-95.9,42.7],[-93.8,42.7],[-91.8,42.7],[-89.8,42.7],[-87.7,42.7],[-85.7,42.7],[-83.6,42.7],[-81.6,42.7],[-79.5,42.7],[-77.5,42.7],[-75.5,42.7],[-73.4,42.7],[-71.4,42.7],[-9.1,42.7],[-7.1,42.7],[-5.1,42.7],[-3,42.7],[-1,42.7],[1.1,42.7],[9,42.7],[10.7,42.7],[12.8,42.7],[17.7,42.7],[19.7,42.7],[21.7,42.7],[23.8,42.7],[25.8,42.7],[41.3,42.7],[43.3,42.7],[45.4,42.7],[47.4,42.7],[52.5,42.7],[54.6,42.7],[56.6,42.7],[58.7,42.7],[60.7,42.7],[62.7,42.7],[64.8,42.7],[66.8,42.7],[68.9,42.7],[70.9,42.7],[73,42.7],[75,42.7],[77,42.7],[79.1,42.7],[81.1,42.7],[83.2,42.7],[85.2,42.7],[87.3,42.7],[89.3,42.7],[91.3,42.7],[93.4,42.7],[95.4,42.7],[97.5,42.7],[99.5,42.7],[101.5,42.7],[103.6,42.7],[105.6,42.7],[107.7,42.7],[109.7,42.7],[111.8,42.7],[113.8,42.7],[115.8,42.7],[117.9,42.7],[119.9,42.7],[122,42.7],[124,42.7],[126.1,42.7],[128.1,42.7],[130.1,42.7],[139.9,42.7],[141.9,42.7],[-124,44.3],[-121.9,44.3],[-119.8,44.3],[-117.7,44.3],[-115.6,44.3],[-113.6,44.3],[-111.5,44.3],[-109.4,44.3],[-107.3,44.3],[-105.2,44.3],[-103.1,44.3],[-101,44.3],[-98.9,44.3],[-96.8,44.3],[-94.7,44.3],[-92.6,44.3],[-90.5,44.3],[-88.4,44.3],[-86.3,44.3],[-84.2,44.3],[-82.1,44.3],[-80,44.3],[-77.9,44.3],[-75.8,44.3],[-73.7,44.3],[-71.6,44.3],[-69.5,44.3],[-66.2,44.3],[-1.4,44.3],[0.7,44.3],[2.8,44.3],[4.9,44.3],[7,44.3],[9.1,44.3],[11.2,44.3],[15.4,44.3],[17.5,44.3],[19.6,44.3],[21.7,44.3],[23.8,44.3],[25.9,44.3],[28,44.3],[38.7,44.3],[40.8,44.3],[42.9,44.3],[45,44.3],[50.3,44.3],[52.4,44.3],[54.5,44.3],[56.6,44.3],[58.7,44.3],[60.8,44.3],[62.9,44.3],[65,44.3],[67.1,44.3],[69.2,44.3],[71.3,44.3],[73.4,44.3],[75.5,44.3],[77.5,44.3],[79.6,44.3],[81.7,44.3],[83.8,44.3],[85.9,44.3],[88,44.3],[90.1,44.3],[92.2,44.3],[94.3,44.3],[96.4,44.3],[98.5,44.3],[100.6,44.3],[102.7,44.3],[104.8,44.3],[106.9,44.3],[109,44.3],[111.1,44.3],[113.2,44.3],[115.3,44.3],[117.4,44.3],[119.5,44.3],[121.6,44.3],[123.7,44.3],[125.8,44.3],[127.8,44.3],[129.9,44.3],[132,44.3],[134.1,44.3],[141.6,44.3],[145.1,44.3],[-124,45.8],[-121.8,45.8],[-119.6,45.8],[-117.5,45.8],[-115.3,45.8],[-113.2,45.8],[-111,45.8],[-108.9,45.8],[-106.7,45.8],[-104.6,45.8],[-102.4,45.8],[-100.3,45.8],[-98.1,45.8],[-96,45.8],[-93.8,45.8],[-91.6,45.8],[-89.5,45.8],[-87.3,45.8],[-85.2,45.8],[-83,45.8],[-80.9,45.8],[-78.7,45.8],[-76.6,45.8],[-74.4,45.8],[-72.3,45.8],[-70.1,45.8],[-68,45.8],[-65.8,45.8],[-63.7,45.8],[-61.9,45.8],[-1.2,45.8],[0.9,45.8],[3.1,45.8],[5.2,45.8],[7.4,45.8],[9.6,45.8],[11.7,45.8],[13.9,45.8],[16,45.8],[18.2,45.8],[20.3,45.8],[22.5,45.8],[24.6,45.8],[26.8,45.8],[28.9,45.8],[33.5,45.8],[37.8,45.8],[40,45.8],[42.2,45.8],[44.3,45.8],[46.5,45.8],[48.6,45.8],[53.1,45.8],[55.3,45.8],[57.4,45.8],[59.6,45.8],[61.7,45.8],[63.9,45.8],[66,45.8],[68.2,45.8],[70.4,45.8],[72.5,45.8],[74.7,45.8],[76.8,45.8],[79,45.8],[81.1,45.8],[83.3,45.8],[85.4,45.8],[87.6,45.8],[89.7,45.8],[91.9,45.8],[94,45.8],[96.2,45.8],[98.3,45.8],[100.5,45.8],[102.7,45.8],[104.8,45.8],[107,45.8],[109.1,45.8],[111.3,45.8],[113.4,45.8],[115.6,45.8],[117.7,45.8],[119.9,45.8],[122,45.8],[124.2,45.8],[126.3,45.8],[128.5,45.8],[130.6,45.8],[132.8,45.8],[135,45.8],[137.1,45.8],[-124.3,47.4],[-122.3,47.4],[-120.1,47.4],[-117.9,47.4],[-115.7,47.4],[-113.4,47.4],[-111.2,47.4],[-109,47.4],[-106.8,47.4],[-104.6,47.4],[-102.4,47.4],[-100.1,47.4],[-97.9,47.4],[-95.7,47.4],[-93.5,47.4],[-91.3,47.4],[-89.1,47.4],[-86.8,47.4],[-84.6,47.4],[-82.4,47.4],[-80.2,47.4],[-78,47.4],[-75.8,47.4],[-73.5,47.4],[-71.3,47.4],[-69.8,47.4],[-67.6,47.4],[-65.4,47.4],[-55.3,47.4],[-54.1,47.4],[-2.7,47.4],[-0.5,47.4],[1.8,47.4],[4,47.4],[6.2,47.4],[8.4,47.4],[10.6,47.4],[12.8,47.4],[15,47.4],[17.3,47.4],[19.5,47.4],[21.7,47.4],[23.9,47.4],[26.1,47.4],[28.3,47.4],[30.6,47.4],[32.8,47.4],[35,47.4],[37.2,47.4],[39.4,47.4],[41.6,47.4],[43.9,47.4],[46.1,47.4],[48.3,47.4],[50.5,47.4],[52.7,47.4],[54.9,47.4],[57.2,47.4],[59.4,47.4],[61.6,47.4],[63.8,47.4],[66,47.4],[68.2,47.4],[70.5,47.4],[72.7,47.4],[74.9,47.4],[77.1,47.4],[79.3,47.4],[81.5,47.4],[83.7,47.4],[86,47.4],[88.2,47.4],[90.4,47.4],[92.6,47.4],[94.8,47.4],[97,47.4],[99.3,47.4],[101.5,47.4],[103.7,47.4],[105.9,47.4],[108.1,47.4],[110.3,47.4],[112.6,47.4],[114.8,47.4],[117,47.4],[119.2,47.4],[121.4,47.4],[123.6,47.4],[125.9,47.4],[128.1,47.4],[130.3,47.4],[132.5,47.4],[134.7,47.4],[136.9,47.4],[142,47.4],[-125.8,48.9],[-122.8,48.9],[-120.5,48.9],[-118.2,48.9],[-115.9,48.9],[-113.6,48.9],[-111.4,48.9],[-109.1,48.9],[-106.8,48.9],[-104.5,48.9],[-102.2,48.9],[-99.9,48.9],[-97.7,48.9],[-95.4,48.9],[-93.1,48.9],[-90.8,48.9],[-88.5,48.9],[-86.2,48.9],[-84,48.9],[-81.7,48.9],[-79.4,48.9],[-77.1,48.9],[-74.8,48.9],[-72.5,48.9],[-70.2,48.9],[-67,48.9],[-64.7,48.9],[-58.6,48.9],[-56.3,48.9],[-54,48.9],[-1.7,48.9],[0.6,48.9],[2.9,48.9],[5.2,48.9],[7.4,48.9],[9.7,48.9],[12,48.9],[14.3,48.9],[16.6,48.9],[18.9,48.9],[21.2,48.9],[23.4,48.9],[25.7,48.9],[28,48.9],[30.3,48.9],[32.6,48.9],[34.9,48.9],[37.1,48.9],[39.4,48.9],[41.7,48.9],[44,48.9],[46.3,48.9],[48.6,48.9],[50.8,48.9],[53.1,48.9],[55.4,48.9],[57.7,48.9],[60,48.9],[62.3,48.9],[64.6,48.9],[66.8,48.9],[69.1,48.9],[71.4,48.9],[73.7,48.9],[76,48.9],[78.3,48.9],[80.5,48.9],[82.8,48.9],[85.1,48.9],[87.4,48.9],[89.7,48.9],[92,48.9],[94.2,48.9],[96.5,48.9],[98.8,48.9],[101.1,48.9],[103.4,48.9],[105.7,48.9],[107.9,48.9],[110.2,48.9],[112.5,48.9],[114.8,48.9],[117.1,48.9],[119.4,48.9],[121.7,48.9],[123.9,48.9],[126.2,48.9],[128.5,48.9],[130.8,48.9],[133.1,48.9],[135.4,48.9],[137.6,48.9],[139.9,48.9],[141.9,48.9],[-128.4,50.5],[-126,50.5],[-123.7,50.5],[-121.3,50.5],[-119,50.5],[-116.6,50.5],[-114.3,50.5],[-111.9,50.5],[-109.5,50.5],[-107.2,50.5],[-104.8,50.5],[-102.5,50.5],[-100.1,50.5],[-97.8,50.5],[-95.4,50.5],[-93,50.5],[-90.7,50.5],[-88.3,50.5],[-86,50.5],[-83.6,50.5],[-81.2,50.5],[-78.9,50.5],[-76.5,50.5],[-74.2,50.5],[-71.8,50.5],[-69.5,50.5],[-67.1,50.5],[-64.7,50.5],[-62.4,50.5],[-60,50.5],[-57.5,50.5],[-5.4,50.5],[1.4,50.5],[3.8,50.5],[6.2,50.5],[8.5,50.5],[10.9,50.5],[13.2,50.5],[15.6,50.5],[18,50.5],[20.3,50.5],[22.7,50.5],[25,50.5],[27.4,50.5],[29.7,50.5],[32.1,50.5],[34.5,50.5],[36.8,50.5],[39.2,50.5],[41.5,50.5],[43.9,50.5],[46.3,50.5],[48.6,50.5],[51,50.5],[53.3,50.5],[55.7,50.5],[58,50.5],[60.4,50.5],[62.8,50.5],[65.1,50.5],[67.5,50.5],[69.8,50.5],[72.2,50.5],[74.6,50.5],[76.9,50.5],[79.3,50.5],[81.6,50.5],[84,50.5],[86.3,50.5],[88.7,50.5],[91.1,50.5],[93.4,50.5],[95.8,50.5],[98.1,50.5],[100.5,50.5],[102.9,50.5],[105.2,50.5],[107.6,50.5],[109.9,50.5],[112.3,50.5],[114.6,50.5],[117,50.5],[119.4,50.5],[121.7,50.5],[124.1,50.5],[126.4,50.5],[128.8,50.5],[131.2,50.5],[133.5,50.5],[135.9,50.5],[138.2,50.5],[142.2,50.5],[-127.9,52],[-125.4,52],[-123,52],[-120.6,52],[-118.1,52],[-115.7,52],[-113.2,52],[-110.8,52],[-108.4,52],[-105.9,52],[-103.5,52],[-101.1,52],[-98.6,52],[-96.2,52],[-93.7,52],[-91.3,52],[-88.9,52],[-86.4,52],[-84,52],[-81.5,52],[-78.9,52],[-76.4,52],[-74,52],[-71.5,52],[-69.1,52],[-66.7,52],[-64.2,52],[-61.8,52],[-59.3,52],[-56.9,52],[-9.8,52],[-5.1,52],[-2.7,52],[-0.2,52],[4.1,52],[6.5,52],[8.9,52],[11.4,52],[13.8,52],[16.3,52],[18.7,52],[21.1,52],[23.6,52],[26,52],[28.5,52],[30.9,52],[33.3,52],[35.8,52],[38.2,52],[40.7,52],[43.1,52],[45.5,52],[48,52],[50.4,52],[52.9,52],[55.3,52],[57.7,52],[60.2,52],[62.6,52],[65,52],[67.5,52],[69.9,52],[72.4,52],[74.8,52],[77.2,52],[79.7,52],[82.1,52],[84.6,52],[87,52],[89.4,52],[91.9,52],[94.3,52],[96.8,52],[99.2,52],[101.6,52],[104.1,52],[106.5,52],[109,52],[111.4,52],[113.8,52],[116.3,52],[118.7,52],[121.1,52],[123.6,52],[126,52],[128.5,52],[130.9,52],[133.3,52],[135.8,52],[138.2,52],[140.7,52],[141.6,52],[156.3,52],[-133.1,53.6],[-129.3,53.6],[-126.8,53.6],[-124.2,53.6],[-121.7,53.6],[-119.2,53.6],[-116.7,53.6],[-114.1,53.6],[-111.6,53.6],[-109.1,53.6],[-106.6,53.6],[-104,53.6],[-101.5,53.6],[-99,53.6],[-96.4,53.6],[-93.9,53.6],[-91.4,53.6],[-88.9,53.6],[-86.3,53.6],[-83.8,53.6],[-78.9,53.6],[-76.4,53.6],[-73.9,53.6],[-71.4,53.6],[-68.8,53.6],[-66.3,53.6],[-63.8,53.6],[-61.2,53.6],[-58.7,53.6],[-9.5,53.6],[-7,53.6],[-3,53.6],[-0.5,53.6],[7,53.6],[8.2,53.6],[10.8,53.6],[13.3,53.6],[15.8,53.6],[18.4,53.6],[20.9,53.6],[23.4,53.6],[25.9,53.6],[28.5,53.6],[31,53.6],[33.5,53.6],[36,53.6],[38.6,53.6],[41.1,53.6],[43.6,53.6],[46.2,53.6],[48.7,53.6],[51.2,53.6],[53.7,53.6],[56.3,53.6],[58.8,53.6],[61.3,53.6],[63.8,53.6],[66.4,53.6],[68.9,53.6],[71.4,53.6],[74,53.6],[76.5,53.6],[79,53.6],[81.5,53.6],[84.1,53.6],[86.6,53.6],[89.1,53.6],[91.7,53.6],[94.2,53.6],[96.7,53.6],[99.2,53.6],[101.8,53.6],[104.3,53.6],[106.8,53.6],[109.3,53.6],[111.9,53.6],[114.4,53.6],[116.9,53.6],[119.5,53.6],[122,53.6],[124.5,53.6],[127,53.6],[129.6,53.6],[132.1,53.6],[134.6,53.6],[137.2,53.6],[139.7,53.6],[142.2,53.6],[155.9,53.6],[158.4,53.6],[-163.4,55.1],[-131,55.1],[-128.4,55.1],[-125.8,55.1],[-123.2,55.1],[-120.5,55.1],[-117.9,55.1],[-115.3,55.1],[-112.7,55.1],[-110,55.1],[-107.4,55.1],[-104.8,55.1],[-102.2,55.1],[-99.5,55.1],[-96.9,55.1],[-94.3,55.1],[-91.7,55.1],[-89,55.1],[-86.4,55.1],[-83.8,55.1],[-78.1,55.1],[-75.5,55.1],[-72.9,55.1],[-70.2,55.1],[-67.6,55.1],[-65,55.1],[-62.4,55.1],[-59.7,55.1],[-7.2,55.1],[-5.1,55.1],[-2.4,55.1],[8.4,55.1],[11.5,55.1],[21.1,55.1],[23.7,55.1],[26.3,55.1],[28.9,55.1],[31.6,55.1],[34.2,55.1],[36.8,55.1],[39.4,55.1],[42.1,55.1],[44.7,55.1],[47.3,55.1],[49.9,55.1],[52.6,55.1],[55.2,55.1],[57.8,55.1],[60.4,55.1],[63.1,55.1],[65.7,55.1],[68.3,55.1],[70.9,55.1],[73.6,55.1],[76.2,55.1],[78.8,55.1],[81.4,55.1],[84.1,55.1],[86.7,55.1],[89.3,55.1],[91.9,55.1],[94.6,55.1],[97.2,55.1],[99.8,55.1],[102.4,55.1],[105.1,55.1],[107.7,55.1],[110.3,55.1],[112.9,55.1],[115.6,55.1],[118.2,55.1],[120.8,55.1],[123.4,55.1],[126.1,55.1],[128.7,55.1],[131.3,55.1],[133.9,55.1],[155.5,55.1],[158.1,55.1],[160.7,55.1],[-159.4,56.7],[-132.7,56.7],[-130,56.7],[-127.2,56.7],[-124.5,56.7],[-121.8,56.7],[-119,56.7],[-116.3,56.7],[-113.6,56.7],[-110.8,56.7],[-108.1,56.7],[-105.4,56.7],[-102.6,56.7],[-99.9,56.7],[-97.2,56.7],[-94.4,56.7],[-91.7,56.7],[-89,56.7],[-76.5,56.7],[-73.8,56.7],[-71.1,56.7],[-68.3,56.7],[-65.6,56.7],[-62.9,56.7],[-6.1,56.7],[-3.3,56.7],[8.2,56.7],[12.3,56.7],[15,56.7],[21.1,56.7],[23.8,56.7],[26.6,56.7],[29.3,56.7],[32,56.7],[34.8,56.7],[37.5,56.7],[40.2,56.7],[43,56.7],[45.7,56.7],[48.4,56.7],[51.2,56.7],[53.9,56.7],[56.6,56.7],[59.3,56.7],[62.1,56.7],[64.8,56.7],[67.5,56.7],[70.3,56.7],[73,56.7],[75.7,56.7],[78.5,56.7],[81.2,56.7],[83.9,56.7],[86.7,56.7],[89.4,56.7],[92.1,56.7],[94.9,56.7],[97.6,56.7],[100.3,56.7],[103.1,56.7],[105.8,56.7],[108.5,56.7],[111.3,56.7],[114,56.7],[116.7,56.7],[119.5,56.7],[122.2,56.7],[124.9,56.7],[127.7,56.7],[130.4,56.7],[133.1,56.7],[135.8,56.7],[155.9,56.7],[158.6,56.7],[161.3,56.7],[-157.6,58.2],[-154.8,58.2],[-136.8,58.2],[-133.9,58.2],[-131.1,58.2],[-128.2,58.2],[-125.4,58.2],[-122.5,58.2],[-119.7,58.2],[-116.8,58.2],[-114,58.2],[-111.1,58.2],[-108.3,58.2],[-105.4,58.2],[-102.6,58.2],[-99.7,58.2],[-96.9,58.2],[-94,58.2],[-77.6,58.2],[-74.7,58.2],[-71.9,58.2],[-69,58.2],[-67.6,58.2],[-64.7,58.2],[-5.4,58.2],[6.7,58.2],[11.3,58.2],[14.2,58.2],[24.4,58.2],[27.2,58.2],[30.1,58.2],[32.9,58.2],[35.8,58.2],[38.6,58.2],[41.5,58.2],[44.3,58.2],[47.2,58.2],[50,58.2],[52.9,58.2],[55.7,58.2],[58.6,58.2],[61.4,58.2],[64.3,58.2],[67.1,58.2],[70,58.2],[72.8,58.2],[75.7,58.2],[78.5,58.2],[81.4,58.2],[84.2,58.2],[87.1,58.2],[89.9,58.2],[92.8,58.2],[95.6,58.2],[98.5,58.2],[101.3,58.2],[104.2,58.2],[107,58.2],[109.9,58.2],[112.7,58.2],[115.6,58.2],[118.4,58.2],[121.3,58.2],[124.1,58.2],[127,58.2],[129.8,58.2],[132.7,58.2],[135.5,58.2],[138.4,58.2],[158.6,58.2],[161.5,58.2],[-162.2,59.8],[-159.2,59.8],[-156.2,59.8],[-153.3,59.8],[-151.9,59.8],[-141.2,59.8],[-138.3,59.8],[-135.3,59.8],[-132.3,59.8],[-129.3,59.8],[-126.3,59.8],[-123.4,59.8],[-120.4,59.8],[-117.4,59.8],[-114.4,59.8],[-111.4,59.8],[-108.4,59.8],[-105.5,59.8],[-102.5,59.8],[-99.5,59.8],[-96.5,59.8],[-77.4,59.8],[-74.4,59.8],[-71.4,59.8],[-65.3,59.8],[5.3,59.8],[8.3,59.8],[11.3,59.8],[14.2,59.8],[17.2,59.8],[28.7,59.8],[31.6,59.8],[34.6,59.8],[37.6,59.8],[40.6,59.8],[43.6,59.8],[46.6,59.8],[49.5,59.8],[52.5,59.8],[55.5,59.8],[58.5,59.8],[61.5,59.8],[64.4,59.8],[67.4,59.8],[70.4,59.8],[73.4,59.8],[76.4,59.8],[79.4,59.8],[82.3,59.8],[85.3,59.8],[88.3,59.8],[91.3,59.8],[94.3,59.8],[97.2,59.8],[100.2,59.8],[103.2,59.8],[106.2,59.8],[109.2,59.8],[112.2,59.8],[115.1,59.8],[118.1,59.8],[121.1,59.8],[124.1,59.8],[127.1,59.8],[130,59.8],[133,59.8],[136,59.8],[139,59.8],[142,59.8],[145,59.8],[147.9,59.8],[150.9,59.8],[153.9,59.8],[161,59.8],[164.2,59.8],[-165.8,61.3],[-162.7,61.3],[-159.6,61.3],[-156.5,61.3],[-153.3,61.3],[-150.2,61.3],[-147.1,61.3],[-143.9,61.3],[-140.8,61.3],[-137.7,61.3],[-134.6,61.3],[-131.4,61.3],[-128.3,61.3],[-125.2,61.3],[-122,61.3],[-118.9,61.3],[-115.8,61.3],[-112.7,61.3],[-109.5,61.3],[-106.4,61.3],[-103.3,61.3],[-100.1,61.3],[-97,61.3],[-93.9,61.3],[-77.9,61.3],[-74.8,61.3],[-71.7,61.3],[-49.1,61.3],[-46,61.3],[-42.9,61.3],[5.1,61.3],[8.2,61.3],[11.3,61.3],[14.5,61.3],[21.4,61.3],[24.6,61.3],[27.7,61.3],[30.8,61.3],[33.9,61.3],[37.1,61.3],[40.2,61.3],[43.3,61.3],[46.5,61.3],[49.6,61.3],[52.7,61.3],[55.8,61.3],[59,61.3],[62.1,61.3],[65.2,61.3],[68.4,61.3],[71.5,61.3],[74.6,61.3],[77.7,61.3],[80.9,61.3],[84,61.3],[87.1,61.3],[90.3,61.3],[93.4,61.3],[96.5,61.3],[99.6,61.3],[102.8,61.3],[105.9,61.3],[109,61.3],[112.2,61.3],[115.3,61.3],[118.4,61.3],[121.5,61.3],[124.7,61.3],[127.8,61.3],[130.9,61.3],[134.1,61.3],[137.2,61.3],[140.3,61.3],[143.4,61.3],[146.6,61.3],[149.7,61.3],[152.8,61.3],[156,61.3],[159.6,61.3],[163.8,61.3],[167,61.3],[170.1,61.3],[-164.7,62.9],[-161.4,62.9],[-158.1,62.9],[-154.8,62.9],[-151.5,62.9],[-148.3,62.9],[-145,62.9],[-141.7,62.9],[-138.4,62.9],[-135.1,62.9],[-131.8,62.9],[-128.5,62.9],[-125.2,62.9],[-121.9,62.9],[-118.6,62.9],[-115.3,62.9],[-112,62.9],[-108.7,62.9],[-105.5,62.9],[-102.2,62.9],[-98.9,62.9],[-95.6,62.9],[-92.3,62.9],[-83.2,62.9],[-71,62.9],[-67.7,62.9],[-66.3,62.9],[-50.6,62.9],[-47.3,62.9],[-44,62.9],[6.8,62.9],[10.1,62.9],[13.4,62.9],[16.7,62.9],[21.3,62.9],[24.6,62.9],[27.9,62.9],[31.2,62.9],[34.5,62.9],[37.8,62.9],[41.1,62.9],[44.3,62.9],[47.6,62.9],[50.9,62.9],[54.2,62.9],[57.5,62.9],[60.8,62.9],[64.1,62.9],[67.4,62.9],[70.7,62.9],[74,62.9],[77.3,62.9],[80.6,62.9],[83.9,62.9],[87.2,62.9],[90.4,62.9],[93.7,62.9],[97,62.9],[100.3,62.9],[103.6,62.9],[106.9,62.9],[110.2,62.9],[113.5,62.9],[116.8,62.9],[120.1,62.9],[123.4,62.9],[126.7,62.9],[130,62.9],[133.3,62.9],[136.5,62.9],[139.8,62.9],[143.1,62.9],[146.4,62.9],[149.7,62.9],[153,62.9],[156.3,62.9],[159.6,62.9],[162.9,62.9],[166.2,62.9],[169.5,62.9],[172.8,62.9],[176.1,62.9],[179.4,62.9],[-174.3,64.4],[-165.2,64.4],[-163.1,64.4],[-161.4,64.4],[-157.9,64.4],[-154.5,64.4],[-151,64.4],[-147.5,64.4],[-144,64.4],[-140.5,64.4],[-137.1,64.4],[-133.6,64.4],[-130.1,64.4],[-126.6,64.4],[-123.2,64.4],[-119.7,64.4],[-116.2,64.4],[-112.7,64.4],[-109.2,64.4],[-105.8,64.4],[-102.3,64.4],[-98.8,64.4],[-95.3,64.4],[-91.9,64.4],[-88.4,64.4],[-86.3,64.4],[-82.8,64.4],[-78.3,64.4],[-74.1,64.4],[-70.6,64.4],[-67.1,64.4],[-52.1,64.4],[-48.7,64.4],[-45.2,64.4],[-41.7,64.4],[-22,64.4],[-18.5,64.4],[-15.1,64.4],[10.4,64.4],[13.9,64.4],[17.4,64.4],[20.8,64.4],[23.8,64.4],[27.2,64.4],[30.7,64.4],[34.2,64.4],[36.9,64.4],[40.4,64.4],[43.9,64.4],[47.4,64.4],[50.8,64.4],[54.3,64.4],[57.8,64.4],[61.3,64.4],[64.7,64.4],[68.2,64.4],[71.7,64.4],[75.2,64.4],[78.7,64.4],[82.1,64.4],[85.6,64.4],[89.1,64.4],[92.6,64.4],[96,64.4],[99.5,64.4],[103,64.4],[106.5,64.4],[110,64.4],[113.4,64.4],[116.9,64.4],[120.4,64.4],[123.9,64.4],[127.3,64.4],[130.8,64.4],[134.3,64.4],[137.8,64.4],[141.3,64.4],[144.7,64.4],[148.2,64.4],[151.7,64.4],[155.2,64.4],[158.6,64.4],[162.1,64.4],[165.6,64.4],[169.1,64.4],[172.6,64.4],[176,64.4],[-179.3,66],[-169.9,66],[-86.2,66],[-82.5,66],[-78.8,66],[-75.1,66],[-68.1,66],[-62.5,66],[-58.8,66],[-55.1,66],[-36.4,66],[-32.7,66],[-29,66],[-25.3,66],[-21.2,66],[-14.6,66],[-11,66],[-7.3,66],[-3.6,66],[0.1,66],[3.8,66],[7.5,66],[11.2,66],[23.9,66],[34.6,66],[38.3,66],[-175.8,67.5],[-171.9,67.5],[-168,67.5],[-109.1,67.5],[-96.1,67.5],[-87.8,67.5],[-81.3,67.5],[-77.4,67.5],[-75.1,67.5],[-64.5,67.5],[-60.6,67.5],[-56.6,67.5],[-33,67.5],[-29.1,67.5],[-25.2,67.5],[-21.2,67.5],[-17.3,67.5],[-13.4,67.5],[-9.4,67.5],[-5.5,67.5],[-1.6,67.5],[2.3,67.5],[6.3,67.5],[10.2,67.5],[14.1,67.5],[41,67.5],[45.6,67.5],[73,67.5],[-163.9,69.1],[-159.7,69.1],[-155.5,69.1],[-151.3,69.1],[-147.1,69.1],[-142.9,69.1],[-138.7,69.1],[-136.1,69.1],[-131.8,69.1],[-127.6,69.1],[-123.4,69.1],[-119.2,69.1],[-114.3,69.1],[-110.1,69.1],[-105.4,69.1],[-98.7,69.1],[-97.6,69.1],[-94.2,69.1],[-90.4,69.1],[-88.9,69.1],[-81.3,69.1],[-77.1,69.1],[-67.4,69.1],[-63.2,69.1],[-59,69.1],[-54.7,69.1],[-25.7,69.1],[-21.5,69.1],[-17.3,69.1],[-13.1,69.1],[-8.9,69.1],[-4.7,69.1],[-0.4,69.1],[3.8,69.1],[8,69.1],[12.2,69.1],[16.4,69.1],[36.5,69.1],[40.7,69.1],[44.9,69.1],[49.1,69.1],[53.3,69.1],[57.5,69.1],[65.2,69.1],[72.6,69.1],[168.8,69.1],[-160,70.6],[-155.4,70.6],[-118.1,70.6],[-113.6,70.6],[-109,70.6],[-104.5,70.6],[-96.5,70.6],[-89.2,70.6],[-84.7,70.6],[-80.1,70.6],[-75.6,70.6],[-71.1,70.6],[-54.5,70.6],[-51.5,70.6],[-47,70.6],[-42.5,70.6],[-38,70.6],[-33.4,70.6],[-28.9,70.6],[-23.8,70.6],[23.8,70.6],[28.4,70.6],[56.1,70.6],[66.7,70.6],[71.3,70.6],[74.3,70.6],[78.8,70.6],[83.4,70.6],[87.9,70.6],[92.4,70.6],[97,70.6],[101.5,70.6],[106,70.6],[110.5,70.6],[115.1,70.6],[119.6,70.6],[124.1,70.6],[128.6,70.6],[133.2,70.6],[137.7,70.6],[142.2,70.6],[146.8,70.6],[151.3,70.6],[155.8,70.6],[-125.6,72.2],[-120.7,72.2],[-118.7,72.2],[-113.8,72.2],[-108.9,72.2],[-107.8,72.2],[-101.6,72.2],[-96.7,72.2],[-95.5,72.2],[-90.2,72.2],[-85.3,72.2],[-80.1,72.2],[-55.2,72.2],[-50.3,72.2],[-45.4,72.2],[-40.5,72.2],[-35.6,72.2],[-30.7,72.2],[-25.7,72.2],[52.5,72.2],[68.7,72.2],[74.9,72.2],[77.2,72.2],[81,72.2],[85.9,72.2],[90.8,72.2],[95.7,72.2],[100.6,72.2],[105.5,72.2],[110.4,72.2],[115.3,72.2],[120.3,72.2],[125.2,72.2],[139.3,72.2],[144.2,72.2],[149.1,72.2],[-124,73.7],[-118.6,73.7],[-100.5,73.7],[-97.9,73.7],[-95.7,73.7],[-86.2,73.7],[-82.6,73.7],[-80.6,73.7],[-56.2,73.7],[-50.8,73.7],[-45.4,73.7],[-40.1,73.7],[-34.7,73.7],[-29.4,73.7],[-24,73.7],[53.7,73.7],[81.4,73.7],[86.8,73.7],[92.1,73.7],[97.5,73.7],[102.8,73.7],[108.2,73.7],[115.2,73.7],[140.7,73.7],[-117.6,75.3],[-111.6,75.3],[-100.9,75.3],[-96.4,75.3],[-92.7,75.3],[-86.8,75.3],[-80.9,75.3],[-58.6,75.3],[-52.7,75.3],[-46.8,75.3],[-40.9,75.3],[-35,75.3],[-29,75.3],[-23.1,75.3],[56.5,75.3],[89.1,75.3],[95,75.3],[100.9,75.3],[106.8,75.3],[112.7,75.3],[137,75.3],[142.9,75.3],[146.2,75.3],[-121.3,76.8],[-97.1,76.8],[-89.6,76.8],[-83,76.8],[-71,76.8],[-64.4,76.8],[-57.8,76.8],[-51.2,76.8],[-44.6,76.8],[-38,76.8],[-31.4,76.8],[-24.8,76.8],[15.7,76.8],[67.2,76.8],[101,76.8],[-105.2,78.4],[-98.5,78.4],[-93.1,78.4],[-88,78.4],[-80.5,78.4],[-73.2,78.4],[-65.7,78.4],[-58.3,78.4],[-50.8,78.4],[-43.4,78.4],[-35.9,78.4],[-28.4,78.4],[-21,78.4],[12.3,78.4],[21.8,78.4],[100.1,78.4],[-96.4,79.9],[-87.8,79.9],[-86.7,79.9],[-78.1,79.9],[-66.6,79.9],[-58.1,79.9],[-49.5,79.9],[-40.9,79.9],[-32.3,79.9],[-23.7,79.9],[12.7,79.9],[15.4,79.9],[18.4,79.9],[27,79.9],[92.7,79.9],[-91,81.5],[-80.9,81.5],[-70.7,81.5],[-62.4,81.5],[-52.2,81.5],[-42.1,81.5],[-31.9,81.5],[-20.6,81.5]],"rings":[[[-59.6,-80],[-59.9,-80.5],[-60.2,-81],[-62.3,-80.9],[-64.5,-80.9],[-65.7,-80.6],[-65.7,-80.5],[-66.3,-80.3],[-64,-80.3],[-61.9,-80.4],[-61.1,-80],[-60.6,-79.6],[-59.6,-80]],[[-159.2,-79.5],[-161.1,-79.6],[-162.4,-79.3],[-163,-78.9],[-163.1,-78.9],[-163.7,-78.6],[-163.1,-78.2],[-161.2,-78.4],[-160.2,-78.7],[-159.5,-79],[-159.2,-79.5]],[[-45.2,-78],[-43.9,-78.5],[-43.5,-79.1],[-43.4,-79.5],[-43.3,-80],[-44.9,-80.3],[-46.5,-80.6],[-48.4,-80.8],[-50.5,-81],[-52.9,-81],[-54.2,-80.6],[-54,-80.2],[-51.9,-79.9],[-51,-79.6],[-50.4,-79.2],[-49.9,-78.8],[-49.3,-78.5],[-48.7,-78],[-48.2,-78],[-46.7,-77.8],[-45.2,-78]],[[-121.2,-73.5],[-119.9,-73.7],[-118.7,-73.5],[-119.3,-73.8],[-120.2,-74.1],[-121.6,-74],[-122.6,-73.7],[-122.4,-73.3],[-121.2,-73.5]],[[-125.6,-73.5],[-124,-73.9],[-124.6,-73.8],[-125.9,-73.7],[-127.3,-73.5],[-126.6,-73.2],[-125.6,-73.5]],[[-99,-71.9],[-97.9,-72.1],[-96.8,-72],[-96.2,-72.5],[-97,-72.4],[-98.2,-72.5],[-99.4,-72.4],[-100.8,-72.5],[-101.8,-72.3],[-102.3,-71.9],[-101.7,-71.7],[-100.4,-71.9],[-99,-71.9]],[[-68.5,-71],[-68.3,-71.4],[-68.5,-71.8],[-68.8,-72.2],[-70,-72.3],[-71.1,-72.5],[-72.4,-72.5],[-71.9,-72.1],[-73.1,-72.2],[-74.2,-72.4],[-75,-72.1],[-75,-71.7],[-73.9,-71.3],[-73.2,-71.2],[-72.1,-71.2],[-71.8,-70.7],[-71.7,-70.3],[-71.7,-69.5],[-71.2,-69],[-70.3,-68.9],[-69.7,-69.3],[-69.5,-69.6],[-69.1,-70.1],[-68.7,-70.5],[-68.5,-71]],[[-180,-84.7],[-179.9,-84.7],[-179.1,-84.1],[-177.3,-84.5],[-177.1,-84.4],[-176.9,-84.3],[-176.5,-84.2],[-176.2,-84.1],[-176.1,-84.1],[-175.9,-84.1],[-175.8,-84.1],[-174.4,-84.5],[-173.1,-84.1],[-172.9,-84.1],[-170,-83.9],[-169,-84.1],[-168.5,-84.2],[-167,-84.6],[-164.2,-84.8],[-161.9,-85.1],[-158.1,-85.4],[-155.2,-85.1],[-150.9,-85.3],[-148.5,-85.6],[-145.9,-85.3],[-143.1,-85],[-142.9,-84.6],[-146.8,-84.5],[-150.1,-84.3],[-150.9,-83.9],[-153.6,-83.7],[-153.4,-83.2],[-153,-82.8],[-152.7,-82.5],[-152.9,-82],[-154.5,-81.8],[-155.3,-81.4],[-156.8,-81.1],[-154.4,-81.2],[-152.1,-81],[-150.6,-81.3],[-148.9,-81],[-147.2,-80.7],[-146.4,-80.3],[-146.8,-79.9],[-148.1,-79.7],[-149.5,-79.4],[-151.6,-79.3],[-153.4,-79.2],[-155.3,-79.1],[-156,-78.7],[-157.3,-78.4],[-158.1,-78],[-158.4,-76.9],[-157.9,-77],[-157,-77.3],[-155.3,-77.2],[-153.7,-77.1],[-152.9,-77.5],[-151.3,-77.4],[-150,-77.2],[-148.7,-76.9],[-147.6,-76.6],[-146.1,-76.5],[-146.1,-76.1],[-146.5,-75.7],[-146.2,-75.4],[-144.9,-75.2],[-144.3,-75.5],[-142.8,-75.3],[-141.6,-75.1],[-140.2,-75.1],[-138.9,-75],[-137.5,-74.7],[-136.4,-74.5],[-135.2,-74.3],[-134.4,-74.4],[-133.7,-74.4],[-132.3,-74.3],[-130.9,-74.5],[-129.6,-74.5],[-128.2,-74.3],[-126.9,-74.4],[-125.4,-74.5],[-124,-74.5],[-122.6,-74.5],[-121.1,-74.5],[-119.7,-74.5],[-118.7,-74.2],[-117.5,-74],[-116.2,-74.2],[-115,-74.1],[-113.9,-73.7],[-113.3,-74],[-112.9,-74.4],[-112.3,-74.7],[-111.3,-74.4],[-110.1,-74.8],[-108.7,-74.9],[-107.6,-75.2],[-106.1,-75.1],[-104.9,-74.9],[-103.4,-75],[-102,-75.1],[-100.6,-75.3],[-100.1,-74.9],[-100.8,-74.5],[-101.3,-74.2],[-102.5,-74.1],[-103.1,-73.7],[-103.3,-73.4],[-103.7,-72.6],[-102.9,-72.8],[-101.6,-72.8],[-100.3,-72.8],[-99.1,-72.9],[-98.1,-73.2],[-97.7,-73.6],[-96.3,-73.6],[-95,-73.5],[-93.7,-73.3],[-92.4,-73.2],[-91.4,-73.4],[-90.1,-73.3],[-89.2,-72.6],[-88.4,-73],[-87.3,-73.2],[-86,-73.1],[-85.2,-73.5],[-83.9,-73.5],[-82.7,-73.6],[-81.5,-73.9],[-80.7,-73.5],[-80.3,-73.1],[-79.3,-73.5],[-77.9,-73.4],[-76.9,-73.6],[-76.2,-74],[-74.9,-73.9],[-73.9,-73.7],[-72.8,-73.4],[-71.6,-73.3],[-70.2,-73.1],[-68.9,-73],[-68,-72.8],[-67.4,-72.5],[-67.1,-72],[-67.3,-71.6],[-67.6,-71.2],[-67.9,-70.9],[-68.2,-70.5],[-68.5,-70.1],[-68.5,-69.7],[-68.4,-69.3],[-68,-69],[-67.6,-68.5],[-67.4,-68.2],[-67.6,-67.7],[-67.7,-67.3],[-67.3,-66.9],[-66.7,-66.6],[-66.1,-66.2],[-65.4,-65.9],[-64.6,-65.6],[-64.2,-65.2],[-63.6,-64.9],[-63,-64.6],[-62,-64.6],[-61.4,-64.3],[-60.7,-64.1],[-59.9,-64],[-59.2,-63.7],[-58.6,-63.4],[-57.8,-63.3],[-57.2,-63.5],[-57.6,-63.9],[-58.6,-64.2],[-59,-64.4],[-59.8,-64.2],[-60.6,-64.3],[-61.3,-64.5],[-62,-64.8],[-62.5,-65.1],[-62.6,-65.5],[-62.6,-65.9],[-62.1,-66.2],[-62.8,-66.4],[-63.7,-66.5],[-64.3,-66.8],[-64.9,-67.1],[-65.5,-67.6],[-65.7,-68],[-65.3,-68.4],[-64.8,-68.7],[-64,-68.9],[-63.2,-69.2],[-62.8,-69.6],[-62.6,-70],[-62.3,-70.4],[-61.8,-70.7],[-61.5,-71.1],[-61.4,-72],[-61.1,-72.4],[-61,-72.8],[-60.7,-73.2],[-60.8,-73.7],[-61.4,-74.1],[-62,-74.4],[-63.3,-74.6],[-63.7,-74.9],[-64.4,-75.3],[-65.9,-75.6],[-67.2,-75.8],[-68.4,-76],[-69.8,-76.2],[-70.6,-76.6],[-72.2,-76.7],[-74,-76.6],[-75.6,-76.7],[-77.2,-76.7],[-76.9,-77.1],[-75.4,-77.3],[-74.3,-77.6],[-73.7,-77.9],[-74.8,-78.2],[-76.5,-78.1],[-77.9,-78.4],[-78,-78.8],[-78,-79.2],[-76.8,-79.5],[-76.6,-79.9],[-75.4,-80.3],[-73.2,-80.4],[-71.4,-80.7],[-70,-81],[-68.2,-81.3],[-65.7,-81.5],[-63.3,-81.7],[-61.6,-82],[-59.7,-82.4],[-58.7,-82.8],[-58.2,-83.2],[-57,-82.9],[-55.4,-82.6],[-53.6,-82.3],[-51.5,-82],[-49.8,-81.7],[-47.3,-81.7],[-44.8,-81.8],[-42.8,-82.1],[-42.2,-81.7],[-40.8,-81.4],[-38.2,-81.3],[-36.3,-81.1],[-34.4,-80.9],[-32.3,-80.8],[-30.1,-80.6],[-28.6,-80.3],[-29.3,-80],[-29.7,-79.6],[-29.7,-79.3],[-31.6,-79.3],[-33.7,-79.5],[-35.6,-79.5],[-35.9,-79.1],[-35.8,-78.3],[-35.3,-78.1],[-33.9,-77.9],[-32.2,-77.7],[-31,-77.4],[-29.8,-77.1],[-28.9,-76.7],[-27.5,-76.5],[-26.2,-76.4],[-25.5,-76.3],[-23.9,-76.2],[-22.5,-76.1],[-21.2,-75.9],[-20,-75.7],[-18.9,-75.4],[-17.5,-75.1],[-16.6,-74.8],[-15.7,-74.5],[-15.4,-74.1],[-16.5,-73.9],[-16.1,-73.5],[-15.4,-73.1],[-14.4,-73],[-13.3,-72.7],[-12.3,-72.4],[-11.5,-72],[-11,-71.5],[-10.3,-71.3],[-9.1,-71.3],[-8.6,-71.7],[-7.4,-71.7],[-7.4,-71.3],[-6.9,-70.9],[-5.8,-71],[-5.5,-71.4],[-4.3,-71.5],[-3,-71.3],[-1.8,-71.2],[-0.7,-71.2],[-0.2,-71.6],[0.9,-71.3],[1.9,-71.1],[3,-71],[4.1,-70.9],[5.2,-70.6],[6.3,-70.5],[7.1,-70.2],[7.7,-69.9],[8.5,-70.1],[9.5,-70],[10.3,-70.5],[10.8,-70.8],[12,-70.6],[12.4,-70.2],[13.4,-70],[14.7,-70],[15.1,-70.4],[15.9,-70],[17,-69.9],[18.2,-69.9],[19.3,-69.9],[20.4,-70],[21.5,-70.1],[21.9,-70.4],[22.6,-70.7],[23.7,-70.5],[24.8,-70.5],[26,-70.5],[27.1,-70.5],[28.1,-70.3],[29.2,-70.2],[30,-69.9],[31,-69.8],[32,-69.7],[32.8,-69.4],[33.3,-68.8],[33.9,-68.5],[34.9,-68.7],[35.3,-69],[36.2,-69.2],[37.2,-69.2],[37.9,-69.5],[38.6,-69.8],[39.7,-69.5],[40,-69.1],[40.9,-68.9],[42,-68.6],[42.9,-68.5],[44.1,-68.3],[44.9,-68.1],[45.7,-67.8],[46.5,-67.6],[47.4,-67.7],[48.3,-67.4],[49,-67.1],[49.9,-67.1],[50.8,-66.9],[50.9,-66.5],[51.8,-66.2],[52.6,-66.1],[53.6,-65.9],[54.5,-65.8],[55.4,-65.9],[56.4,-66],[57.2,-66.2],[57.3,-66.7],[58.1,-67],[58.7,-67.3],[59.9,-67.4],[60.6,-67.7],[61.4,-68],[62.4,-68],[63.2,-67.8],[64.1,-67.4],[65,-67.6],[66,-67.7],[66.9,-67.9],[67.9,-67.9],[68.9,-67.9],[69.7,-69],[69.7,-69.2],[69.6,-69.7],[68.6,-69.9],[67.8,-70.3],[67.9,-70.7],[69.1,-70.7],[68.9,-71.1],[68.4,-71.4],[67.9,-71.9],[68.7,-72.2],[69.9,-72.3],[71,-72.1],[71.6,-71.7],[71.9,-71.3],[72.5,-71],[73.1,-70.7],[73.3,-70.4],[73.9,-69.9],[74.5,-69.8],[75.6,-69.7],[76.6,-69.6],[77.6,-69.5],[78.1,-69.1],[78.4,-68.7],[79.1,-68.3],[80.1,-68.1],[80.9,-67.9],[81.5,-67.5],[82.1,-67.4],[82.8,-67.2],[83.8,-67.3],[84.7,-67.2],[85.7,-67.1],[86.8,-67.1],[87.5,-66.9],[88,-66.2],[88.4,-66.5],[88.8,-67],[89.7,-67.1],[90.6,-67.2],[91.6,-67.1],[92.6,-67.2],[93.5,-67.2],[94.2,-67.1],[95,-67.2],[95.8,-67.4],[96.7,-67.2],[97.8,-67.2],[98.7,-67.1],[99.7,-67.2],[100.4,-66.9],[100.9,-66.6],[101.6,-66.3],[102.8,-65.6],[103.5,-65.7],[104.2,-66],[104.9,-66.3],[106.2,-66.9],[107.2,-67],[108.1,-67],[109.2,-66.8],[110.2,-66.7],[111.1,-66.4],[111.7,-66.1],[112.9,-66.1],[113.6,-65.9],[114.4,-66.1],[114.9,-66.4],[115.6,-66.7],[116.7,-66.7],[117.4,-66.9],[118.6,-67.2],[119.8,-67.3],[120.9,-67.2],[121.7,-66.9],[122.3,-66.6],[123.2,-66.5],[124.1,-66.6],[125.2,-66.7],[126.1,-66.6],[127,-66.6],[127.9,-66.7],[128.8,-66.8],[129.7,-66.6],[130.8,-66.4],[131.8,-66.4],[132.9,-66.4],[133.9,-66.3],[134.8,-66.2],[135,-65.7],[135.1,-65.3],[135.7,-65.6],[135.9,-66],[136.2,-66.4],[136.6,-66.8],[137.5,-67],[138.6,-66.9],[139.9,-66.9],[140.8,-66.8],[142.1,-66.8],[143.1,-66.8],[144.4,-66.8],[145.5,-66.9],[146.2,-67.2],[146,-67.6],[146.6,-67.9],[147.7,-68.1],[148.8,-68.4],[150.1,-68.6],[151.5,-68.7],[152.5,-68.9],[153.6,-68.9],[154.3,-68.6],[155.2,-68.8],[155.9,-69.1],[156.8,-69.4],[158,-69.5],[159.2,-69.6],[159.7,-70],[160.8,-70.2],[161.6,-70.6],[162.7,-70.7],[163.8,-70.7],[164.9,-70.8],[166.1,-70.8],[167.3,-70.8],[168.4,-71],[169.5,-71.2],[170.5,-71.4],[171.2,-71.7],[171.1,-72.1],[170.6,-72.4],[170.1,-72.9],[169.8,-73.2],[169.3,-73.7],[168,-73.8],[167.4,-74.2],[166.1,-74.4],[165.6,-74.8],[165,-75.1],[164.2,-75.5],[163.8,-75.9],[163.6,-76.2],[163.5,-76.7],[163.5,-77.1],[164.1,-77.5],[164.3,-77.8],[164.7,-78.2],[166.6,-78.3],[167,-78.8],[165.2,-78.9],[163.7,-79.1],[161.8,-79.2],[160.9,-79.7],[160.7,-80.2],[160.3,-80.6],[159.8,-80.9],[161.1,-81.3],[161.6,-81.7],[162.5,-82.1],[163.7,-82.4],[165.1,-82.7],[166.6,-83],[168.9,-83.3],[169.4,-83.8],[172.3,-84],[172.5,-84.1],[173.2,-84.4],[176,-84.2],[178.3,-84.5],[-180,-84.7]],[[-67.8,-53.8],[-66.5,-54.5],[-65.1,-54.7],[-65.5,-55.2],[-66.5,-55.2],[-67,-54.9],[-67.3,-55.3],[-68.1,-55.6],[-69.2,-55.5],[-70,-55.2],[-71,-55.1],[-72.3,-54.5],[-73.3,-54],[-74.7,-52.8],[-73.8,-53],[-72.4,-53.7],[-71.1,-54.1],[-70.6,-53.6],[-70.3,-52.9],[-69.3,-52.5],[-68.6,-52.6],[-68.3,-53.1],[-67.8,-53.8]],[[-58.5,-51.1],[-57.7,-51.5],[-58,-51.9],[-59.4,-52.2],[-59.8,-51.8],[-60.7,-52.3],[-61.2,-51.8],[-60,-51.3],[-59.2,-51.5],[-58.5,-51.1]],[[70.3,-49.7],[68.7,-49.8],[68.7,-49.2],[68.9,-48.8],[68.9,-48.6],[69.6,-48.9],[70.5,-49.1],[70.6,-49.3],[70.3,-49.7]],[[145.4,-40.8],[146.4,-41.1],[146.9,-41],[147.7,-40.8],[148.3,-40.9],[148.4,-42.1],[148,-42.4],[147.9,-43.2],[147.6,-42.9],[146.9,-43.6],[146.7,-43.6],[146,-43.5],[145.4,-42.7],[145.3,-42],[144.7,-41.2],[144.7,-40.7],[145.4,-40.8]],[[173,-40.9],[173.2,-41.3],[174,-40.9],[174.2,-41.3],[174.2,-41.8],[173.9,-42.2],[173.2,-43],[172.7,-43.4],[173.1,-43.9],[172.3,-43.9],[171.5,-44.2],[171.2,-44.9],[170.6,-45.9],[169.8,-46.4],[169.3,-46.6],[168.4,-46.6],[167.8,-46.3],[166.7,-46.2],[166.5,-45.9],[167,-45.1],[168.3,-44.1],[168.9,-43.9],[169.7,-43.6],[170.5,-43],[171.1,-42.5],[171.6,-41.8],[172,-41.5],[172.1,-41],[172.8,-40.5],[173,-40.9]],[[174.6,-36.2],[175.3,-37.2],[175.4,-36.5],[175.8,-36.8],[176,-37.6],[176.8,-37.9],[177.4,-38],[178,-37.6],[178.5,-37.7],[178.3,-38.6],[178,-39.2],[177.2,-39.1],[176.9,-39.4],[177,-39.9],[176.9,-40.1],[176.5,-40.6],[176,-41.3],[175.2,-41.7],[175.1,-41.4],[174.7,-41.3],[175.2,-40.5],[174.9,-39.9],[173.8,-39.5],[173.9,-39.1],[174.6,-38.8],[174.7,-38],[174.7,-37.4],[174.3,-36.7],[174.3,-36.5],[173.8,-36.1],[173.1,-35.2],[172.6,-34.5],[173,-34.5],[173.6,-35],[174.3,-35.3],[174.6,-36.2]],[[167.1,-22.2],[166.7,-22.4],[166.2,-22.1],[165.5,-21.7],[164.8,-21.1],[164.2,-20.4],[164,-20.1],[164.5,-20.1],[165,-20.5],[165.5,-20.8],[165.8,-21.1],[166.6,-21.7],[167.1,-22.2]],[[178.4,-17.3],[178.7,-17.6],[178.6,-18.2],[177.9,-18.3],[177.4,-18.2],[177.3,-17.7],[177.7,-17.4],[178.1,-17.5],[178.4,-17.3]],[[-180,-16.6],[179.4,-16.8],[178.7,-17],[178.6,-16.6],[179.1,-16.4],[179.4,-16.4],[-180,-16.1],[-179.8,-16],[-179.9,-16.5],[-180,-16.6]],[[167.8,-16.5],[167.5,-16.6],[167.2,-16.2],[167.2,-15.9],[167.8,-16.5]],[[167.1,-14.9],[167.3,-15.7],[167,-15.6],[166.8,-15.7],[166.7,-15.4],[166.6,-14.6],[167.1,-14.9]],[[50.1,-13.6],[50.2,-14.8],[50.5,-15.2],[50.4,-15.7],[50.2,-16],[49.9,-15.4],[49.7,-15.7],[49.9,-16.5],[49.8,-16.9],[49.5,-17.1],[49.4,-18],[49,-19.1],[48.5,-20.5],[47.9,-22.4],[47.5,-23.8],[47.1,-24.9],[46.3,-25.2],[45.4,-25.6],[44.8,-25.3],[44,-25],[43.8,-24.5],[43.7,-23.6],[43.3,-22.8],[43.3,-22.1],[43.4,-21.3],[43.9,-21.2],[43.9,-20.8],[44.4,-20.1],[44.5,-19.4],[44.2,-19],[44,-18.3],[44,-17.4],[44.3,-16.9],[44.4,-16.2],[44.9,-16.2],[45.5,-16],[45.9,-15.8],[46.3,-15.8],[46.9,-15.2],[47.7,-14.6],[48,-14.1],[47.9,-13.7],[48.3,-13.8],[48.8,-13.1],[48.9,-12.5],[49.2,-12],[49.5,-12.5],[49.8,-12.9],[50.1,-13.6]],[[143.6,-13.8],[143.9,-14.5],[144.6,-14.2],[144.9,-14.6],[145.4,-15],[145.3,-15.4],[145.5,-16.3],[145.6,-16.8],[145.9,-16.9],[146.2,-17.8],[146.1,-18.3],[146.4,-19],[147.5,-19.5],[148.2,-20],[148.8,-20.4],[148.7,-20.6],[149.3,-21.3],[149.7,-22.3],[150.1,-22.1],[150.5,-22.6],[150.7,-22.4],[150.9,-23.5],[151.6,-24.1],[152.1,-24.5],[152.9,-25.3],[153.1,-26.1],[153.2,-26.6],[153.1,-27.3],[153.6,-28.1],[153.5,-29],[153.3,-29.5],[153.1,-30.4],[153.1,-30.9],[152.9,-31.6],[152.4,-32.6],[151.7,-33],[151.3,-33.8],[151,-34.3],[150.7,-35.2],[150.3,-35.7],[150.1,-36.4],[149.9,-37.1],[150,-37.4],[149.4,-37.8],[148.3,-37.8],[147.4,-38.2],[146.9,-38.6],[146.3,-39],[145.5,-38.6],[144.9,-38.4],[145,-37.9],[144.5,-38.1],[143.6,-38.8],[142.7,-38.5],[142.2,-38.4],[141.6,-38.3],[140.6,-38],[140,-37.4],[139.8,-36.6],[139.6,-36.1],[139.1,-35.7],[138.1,-35.6],[138.4,-35.1],[138.2,-34.4],[137.7,-35.1],[136.8,-35.3],[137.4,-34.7],[137.5,-34.1],[137.9,-33.6],[137.8,-32.9],[137,-33.8],[136.4,-34.1],[136,-34.9],[135.2,-34.5],[135.2,-33.9],[134.6,-33.2],[134.1,-32.8],[134.3,-32.6],[133,-32],[132.3,-32],[131.3,-31.5],[129.5,-31.6],[128.2,-31.9],[127.1,-32.3],[126.1,-32.2],[125.1,-32.7],[124.2,-33],[124,-33.5],[123.7,-33.9],[122.8,-33.9],[122.2,-34],[121.3,-33.8],[120.6,-33.9],[119.9,-34],[119.3,-34.5],[119,-34.5],[118.5,-34.7],[118,-35.1],[117.3,-35],[116.6,-35],[115.6,-34.4],[115,-34.2],[115,-33.6],[115.5,-33.5],[115.7,-33.3],[115.7,-32.9],[115.8,-32.2],[115.7,-31.6],[115.2,-30.6],[115,-30],[115,-29.5],[114.6,-28.8],[114.6,-28.5],[114.2,-28.1],[114,-27.3],[113.5,-26.5],[113.3,-26.1],[113.8,-26.5],[113.4,-25.6],[113.9,-25.9],[114.2,-26.3],[114.2,-25.8],[113.7,-25],[113.6,-24.7],[113.4,-24.4],[113.5,-23.8],[113.7,-23.6],[113.8,-23.1],[113.7,-22.5],[114.1,-21.8],[114.2,-22.5],[114.6,-21.8],[115.5,-21.5],[115.9,-21.1],[116.7,-20.7],[117.2,-20.6],[117.4,-20.7],[118.2,-20.4],[118.8,-20.3],[119,-20],[119.3,-20],[119.8,-20],[120.9,-19.7],[121.4,-19.2],[121.7,-18.7],[122.2,-18.2],[122.3,-17.8],[122.3,-17.3],[123,-16.4],[123.4,-17.3],[123.9,-17.1],[123.5,-16.6],[123.8,-16.1],[124.3,-16.3],[124.4,-15.6],[124.9,-15.1],[125.2,-14.7],[125.7,-14.5],[125.7,-14.2],[126.1,-14.3],[126.1,-14.1],[126.6,-14],[127.1,-13.8],[127.8,-14.3],[128.4,-14.9],[129,-14.9],[129.6,-15],[129.4,-14.4],[129.9,-13.6],[130.3,-13.4],[130.2,-13.1],[130.6,-12.5],[131.2,-12.2],[131.7,-12.3],[132.6,-12.1],[132.6,-11.6],[131.8,-11.3],[132.4,-11.1],[133,-11.4],[133.6,-11.8],[134.4,-12],[134.7,-11.9],[135.3,-12.2],[135.9,-12],[136.3,-12],[136.5,-11.9],[137,-12.4],[136.7,-12.9],[136.3,-13.3],[136,-13.3],[136.1,-13.7],[135.8,-14.2],[135.4,-14.7],[135.5,-15],[136.3,-15.6],[137.1,-15.9],[137.6,-16.2],[138.3,-16.8],[138.6,-16.8],[139.1,-17.1],[139.3,-17.4],[140.2,-17.7],[140.9,-17.4],[141.1,-16.8],[141.3,-16.4],[141.4,-15.8],[141.7,-15],[141.6,-14.6],[141.6,-14.3],[141.5,-13.7],[141.7,-12.9],[141.8,-12.7],[141.7,-12.4],[141.9,-11.9],[142.1,-11.3],[142.1,-11],[142.5,-10.7],[142.8,-11.2],[142.9,-11.8],[143.1,-11.9],[143.2,-12.3],[143.5,-12.8],[143.6,-13.4],[143.6,-13.8]],[[162.1,-10.5],[162.4,-10.8],[161.7,-10.8],[161.3,-10.2],[161.9,-10.4],[162.1,-10.5]],[[120.7,-10.2],[120.3,-10.3],[119,-9.6],[119.9,-9.4],[120.4,-9.7],[120.8,-10],[120.7,-10.2]],[[160.9,-9.9],[160.5,-9.9],[159.9,-9.8],[159.6,-9.6],[159.7,-9.2],[160.4,-9.4],[160.7,-9.6],[160.9,-9.9]],[[161.7,-9.6],[161.5,-9.8],[160.8,-8.9],[160.6,-8.3],[160.9,-8.3],[161.3,-9.1],[161.7,-9.6]],[[124.4,-10.1],[123.6,-10.4],[123.5,-10.2],[123.6,-9.9],[124,-9.3],[125,-8.9],[125.1,-8.7],[125.9,-8.4],[126.6,-8.4],[127,-8.3],[127.3,-8.4],[127,-8.7],[125.9,-9.1],[125.1,-9.4],[124.4,-10.1]],[[117.9,-8.1],[118.3,-8.4],[118.9,-8.3],[119.1,-8.7],[118,-8.9],[117.3,-9],[116.7,-9],[117.1,-8.5],[117.6,-8.4],[117.9,-8.1]],[[122.9,-8.1],[122.8,-8.7],[121.3,-8.9],[119.9,-8.8],[119.9,-8.4],[120.7,-8.2],[121.3,-8.5],[122,-8.5],[122.9,-8.1]],[[159.9,-8.3],[159.9,-8.5],[159.1,-8.1],[158.6,-7.8],[158.2,-7.4],[158.4,-7.3],[158.8,-7.6],[159.6,-8],[159.9,-8.3]],[[157.5,-7.3],[157.3,-7.4],[156.9,-7.2],[156.5,-6.8],[156.5,-6.6],[157.1,-7],[157.5,-7.3]],[[108.6,-6.8],[110.5,-6.9],[110.8,-6.5],[112.6,-6.9],[113,-7.6],[114.5,-7.8],[115.7,-8.4],[114.6,-8.8],[113.5,-8.3],[112.6,-8.4],[111.5,-8.3],[110.6,-8.1],[109.4,-7.7],[108.7,-7.6],[108.3,-7.8],[106.5,-7.4],[106.3,-6.9],[105.4,-6.9],[106.1,-5.9],[107.3,-6],[108.1,-6.3],[108.5,-6.4],[108.6,-6.8]],[[134.7,-6.2],[134.2,-6.9],[134.1,-6.1],[134.3,-5.8],[134.5,-5.4],[134.7,-5.7],[134.7,-6.2]],[[155.9,-6.8],[155.6,-6.9],[155.2,-6.5],[154.7,-5.9],[154.5,-5.1],[154.7,-5],[154.8,-5.3],[155.1,-5.6],[155.5,-6.2],[156,-6.5],[155.9,-6.8]],[[152,-5.5],[151.5,-5.6],[151.3,-5.8],[150.8,-6.1],[150.2,-6.3],[149.7,-6.3],[148.9,-6],[148.3,-5.7],[148.4,-5.4],[149.3,-5.6],[149.8,-5.5],[150,-5],[150.1,-5],[150.2,-5.5],[150.8,-5.5],[151.1,-5.1],[151.6,-4.8],[151.5,-4.2],[152.1,-4.1],[152.3,-4.3],[152.3,-4.9],[152,-5.5]],[[127.2,-3.5],[126.9,-3.8],[126.2,-3.6],[126,-3.2],[127,-3.1],[127.2,-3.5]],[[130.5,-3.1],[130.8,-3.9],[130,-3.4],[129.2,-3.4],[128.6,-3.4],[127.9,-3.4],[128.1,-2.8],[129.4,-2.8],[130.5,-3.1]],[[153.1,-4.5],[152.8,-4.8],[152.6,-4.2],[152.4,-3.8],[152,-3.5],[151.4,-3],[150.7,-2.7],[150.9,-2.5],[151.5,-2.8],[151.8,-3],[152.2,-3.2],[152.6,-3.7],[153,-4],[153.1,-4.5]],[[134.1,-1.2],[134.4,-2.8],[135.5,-3.4],[136.3,-2.3],[137.4,-1.7],[138.3,-1.7],[139.2,-2.1],[139.9,-2.4],[141,-2.6],[142.7,-3.3],[144.6,-3.9],[145.3,-4.4],[145.8,-4.9],[146,-5.5],[147.6,-6.1],[147.9,-6.6],[147,-6.7],[147.2,-7.4],[148.1,-8],[148.7,-9.1],[149.3,-9.1],[149.3,-9.5],[150,-9.7],[149.7,-9.9],[150.8,-10.3],[150.7,-10.6],[150,-10.7],[149.8,-10.4],[148.9,-10.3],[147.9,-10.1],[147.1,-9.5],[146.6,-8.9],[146,-8.1],[144.7,-7.6],[143.9,-7.9],[143.3,-8.2],[143.4,-9],[142.6,-9.3],[142.1,-9.2],[141,-9.1],[140.1,-8.3],[139.1,-8.1],[138.9,-8.4],[137.6,-8.4],[138,-7.6],[138.7,-7.3],[138.4,-6.2],[137.9,-5.4],[136,-4.5],[135.2,-4.5],[133.7,-3.5],[133.4,-4],[133,-4.1],[132.8,-3.7],[132.8,-3.3],[132,-2.8],[133.1,-2.5],[133.8,-2.5],[133.7,-2.2],[132.2,-2.2],[131.8,-1.6],[130.9,-1.4],[130.5,-0.9],[131.9,-0.7],[132.4,-0.4],[134,-0.8],[134.1,-1.2]],[[125.2,1.4],[124.4,0.4],[123.7,0.2],[122.7,0.4],[121.1,0.4],[120.2,0.2],[120,-0.5],[120.9,-1.4],[121.5,-1],[123.3,-0.6],[123.3,-1.1],[122.8,-0.9],[122.4,-1.5],[121.5,-1.9],[122.5,-3.2],[122.3,-3.5],[123.2,-4.7],[123.2,-5.3],[122.6,-5.6],[122.2,-5.3],[122.7,-4.5],[121.7,-4.9],[121.5,-4.6],[121.6,-4.2],[120.9,-3.6],[121,-2.6],[120.3,-2.9],[120.4,-4.1],[120.4,-5.5],[119.8,-5.7],[119.4,-5.4],[119.7,-4.5],[119.5,-3.5],[119.1,-3.5],[118.8,-2.8],[119.2,-2.1],[119.3,-1.4],[119.8,0.2],[120,0.6],[120.9,1.3],[121.7,1],[122.9,0.9],[124.1,0.9],[125.1,1.6],[125.2,1.4]],[[128.7,1.1],[128.6,0.3],[128.1,0.4],[128,-0.3],[128.4,-0.8],[128.1,-0.9],[127.7,-0.3],[127.4,1],[127.6,1.8],[127.9,2.2],[128,1.6],[128.6,1.5],[128.7,1.1]],[[105.8,-5.9],[104.7,-5.9],[103.9,-5],[102.6,-4.2],[102.2,-3.6],[101.4,-2.8],[100.9,-2.1],[100.1,-0.7],[99.3,0.2],[99,1],[98.6,1.8],[97.7,2.5],[97.2,3.3],[96.4,3.9],[95.4,5],[95.3,5.5],[95.9,5.4],[97.5,5.2],[98.4,4.3],[99.1,3.6],[99.7,3.2],[100.6,2.1],[101.7,2.1],[102.5,1.4],[103.1,0.6],[103.8,0.1],[103.4,-0.7],[104,-1.1],[104.4,-1.1],[104.5,-1.8],[104.9,-2.3],[105.6,-2.4],[106.1,-3.1],[105.9,-4.3],[105.8,-5.9]],[[117.9,1.8],[119,0.9],[117.8,0.8],[117.5,0.1],[117.5,-0.8],[116.6,-1.5],[116.5,-2.5],[116.1,-4],[116,-3.7],[114.9,-4.1],[114.5,-3.5],[113.8,-3.4],[113.3,-3.1],[112.1,-3.5],[111.7,-3],[111,-3],[110.2,-2.9],[110.1,-1.6],[109.6,-1.3],[109.1,-0.5],[109,0.4],[109.1,1.3],[109.7,2],[110.4,1.7],[111.2,1.9],[111.4,2.7],[111.8,2.9],[113,3.1],[113.7,3.9],[114.2,4.5],[114.6,4.9],[115.5,5.4],[116.2,6.1],[116.7,6.9],[117.1,6.9],[117.6,6.4],[117.7,6],[118.3,5.7],[119.2,5.4],[119.1,5],[118.4,5],[118.6,4.5],[117.9,4.1],[117.3,3.2],[118,2.3],[117.9,1.8]],[[126.4,8.4],[126.5,7.8],[126.5,7.2],[126.2,6.3],[125.8,7.3],[125.4,6.8],[125.7,6],[125.4,5.6],[124.2,6.2],[123.9,6.9],[124.2,7.4],[123.6,7.8],[123.3,7.4],[122.8,7.5],[122.1,6.9],[121.9,7.2],[122.3,8],[122.9,8.3],[123.5,8.7],[123.8,8.2],[124.6,8.5],[124.8,9],[125.5,9],[125.4,9.8],[126.2,9.3],[126.3,8.8],[126.4,8.4]],[[81.2,6.2],[80.3,6],[79.9,6.8],[79.7,8.2],[80.1,9.8],[80.8,9.3],[81.3,8.6],[81.8,7.5],[81.6,6.5],[81.2,6.2]],[[-60.9,10.1],[-61.8,10],[-62,10.1],[-61.7,10.4],[-61.7,10.8],[-61.1,10.9],[-60.9,10.9],[-60.9,10.1]],[[124,10.3],[123.6,9.9],[123.3,9.3],[123,9],[122.4,9.7],[122.6,10],[122.8,10.3],[122.9,10.9],[123.5,10.9],[123.3,10.3],[124.1,11.2],[124,10.3]],[[118.5,9.3],[117.2,8.4],[117.7,9.1],[118.4,9.7],[119,10.4],[119.5,11.4],[119.7,10.6],[119,10],[118.5,9.3]],[[121.9,11.9],[122.5,11.6],[123.1,11.6],[123.1,11.2],[122.6,10.7],[122,10.4],[122,10.9],[122,11.4],[121.9,11.9]],[[125.5,12.2],[125.8,11],[125,11.3],[125,11],[125.3,10.4],[124.8,10.1],[124.8,10.8],[124.5,10.9],[124.3,11.5],[124.9,11.4],[124.9,11.8],[124.3,12.6],[125.2,12.5],[125.5,12.2]],[[121.5,13.1],[121.3,12.2],[120.8,12.7],[120.3,13.5],[121.2,13.4],[121.5,13.1]],[[121.3,18.5],[121.9,18.2],[122.2,18.5],[122.3,18.2],[122.2,17.8],[122.5,17.1],[122.3,16.3],[121.7,15.9],[121.5,15.1],[121.7,14.3],[122.3,14.2],[122.7,14.3],[124,13.8],[123.9,13.2],[124.2,13],[124.1,12.5],[123.3,13],[122.9,13.6],[122.7,13.2],[122,13.8],[121.1,13.6],[120.6,13.9],[120.7,14.3],[121,14.5],[120.7,14.8],[120.6,14.4],[120.1,15],[119.9,15.4],[119.9,16.4],[120.3,16],[120.4,17.6],[120.7,18.5],[121.3,18.5]],[[-65.6,18.2],[-65.8,18],[-66.6,18],[-67.2,17.9],[-67.2,18.4],[-67.1,18.5],[-66.3,18.5],[-65.8,18.4],[-65.6,18.2]],[[-76.9,17.9],[-77.2,17.7],[-77.8,17.9],[-78.3,18.2],[-78.2,18.5],[-77.8,18.5],[-77.6,18.5],[-76.9,18.4],[-76.4,18.2],[-76.2,17.9],[-76.9,17.9]],[[-72.6,19.9],[-71.7,19.7],[-71.6,19.9],[-70.8,19.9],[-70.2,19.6],[-70,19.6],[-69.8,19.3],[-69.2,19.3],[-69.3,19],[-68.8,19],[-68.3,18.6],[-68.7,18.2],[-69.2,18.4],[-69.6,18.4],[-70,18.4],[-70.1,18.2],[-70.5,18.2],[-70.7,18.4],[-71,18.3],[-71.4,17.6],[-71.7,17.8],[-71.7,18],[-72.4,18.2],[-72.8,18.1],[-73.5,18.2],[-73.9,18],[-74.5,18.3],[-74.4,18.7],[-73.4,18.5],[-72.7,18.4],[-72.3,18.7],[-72.8,19.1],[-72.8,19.5],[-73.4,19.6],[-73.2,19.9],[-72.6,19.9]],[[110.3,18.7],[109.5,18.2],[108.7,18.5],[108.6,19.4],[109.1,19.8],[110.2,20.1],[110.8,20.1],[111,19.7],[110.6,19.3],[110.3,18.7]],[[-155.5,19.1],[-155.7,18.9],[-155.9,19.1],[-155.9,19.3],[-156.1,19.7],[-156,19.8],[-155.9,20],[-155.9,20.2],[-155.9,20.3],[-155.8,20.2],[-155.4,20.1],[-155.2,20],[-155.1,19.9],[-154.8,19.5],[-154.8,19.5],[-155.2,19.2],[-155.5,19.1]],[[-156.1,20.6],[-156.4,20.6],[-156.6,20.8],[-156.7,20.9],[-156.7,20.9],[-156.6,21],[-156.3,20.9],[-156,20.8],[-156.1,20.6]],[[-156.8,21.2],[-156.8,21.1],[-157.3,21.1],[-157.3,21.2],[-156.8,21.2]],[[-157.7,21.3],[-157.7,21.3],[-157.8,21.3],[-158.1,21.3],[-158.3,21.5],[-158.3,21.6],[-158,21.7],[-157.9,21.7],[-157.7,21.3]],[[-159.3,22],[-159.5,21.9],[-159.8,22.1],[-159.7,22.1],[-159.6,22.2],[-159.4,22.2],[-159.3,22]],[[-79.7,22.8],[-79.3,22.4],[-78.3,22.5],[-78,22.3],[-77.1,21.7],[-76.5,21.2],[-76.2,21.2],[-75.6,21],[-75.7,20.7],[-74.9,20.7],[-74.2,20.3],[-74.3,20.1],[-75,19.9],[-75.6,19.9],[-76.3,20],[-77.8,19.9],[-77.1,20.4],[-77.5,20.7],[-78.1,20.7],[-78.5,21],[-78.7,21.6],[-79.3,21.6],[-80.2,21.8],[-80.5,22],[-81.8,22.2],[-82.2,22.4],[-81.8,22.6],[-82.8,22.7],[-83.5,22.2],[-83.9,22.2],[-84.1,21.9],[-84.5,21.8],[-85,21.9],[-84.4,22.2],[-84.2,22.6],[-83.8,22.8],[-83.3,23],[-82.5,23.1],[-82.3,23.2],[-81.4,23.1],[-80.6,23.1],[-79.7,22.8]],[[-77.5,23.8],[-77.8,23.7],[-78,24.3],[-78.4,24.6],[-78.2,25.2],[-77.9,25.2],[-77.5,24.3],[-77.5,23.8]],[[121.2,22.8],[120.7,22],[120.2,22.8],[120.1,23.6],[120.7,24.5],[121.5,25.3],[122,25],[121.8,24.4],[121.2,22.8]],[[-77.8,26.6],[-78.9,26.4],[-79,26.8],[-78.5,26.9],[-77.8,26.8],[-77.8,26.6]],[[-77,26.6],[-77.2,25.9],[-77.4,26],[-77.3,26.5],[-77.8,26.9],[-77.8,27],[-77,26.6]],[[134.6,34.1],[134.8,33.8],[134.2,33.2],[133.8,33.5],[133.3,33.3],[133,32.7],[132.4,33],[132.4,33.5],[132.9,34.1],[133.5,33.9],[133.9,34.4],[134.6,34.1]],[[34.6,35.7],[33.9,35.2],[34,35.1],[34,35],[33,34.6],[32.5,34.7],[32.3,35.1],[32.7,35.1],[32.8,35.1],[32.9,35.4],[33.7,35.4],[34.6,35.7]],[[23.7,35.7],[24.2,35.4],[25,35.4],[25.8,35.4],[25.7,35.2],[26.3,35.3],[26.2,35],[24.7,34.9],[24.7,35.1],[23.5,35.3],[23.7,35.7]],[[15.5,38.2],[15.2,37.4],[15.3,37.1],[15.1,36.6],[14.3,37],[13.8,37.1],[12.4,37.6],[12.6,38.1],[13.7,38],[14.8,38.1],[15.5,38.2]],[[9.2,41.2],[9.8,40.5],[9.7,39.2],[9.2,39.2],[8.8,38.9],[8.4,39.2],[8.4,40.4],[8.2,41],[8.7,40.9],[9.2,41.2]],[[141,37.1],[140.6,36.3],[140.8,35.8],[140.3,35.1],[139,34.7],[137.2,34.6],[135.8,33.5],[135.1,33.8],[135.1,34.6],[133.3,34.4],[132.2,33.9],[131,33.9],[132,33.1],[131.3,31.5],[130.7,31],[130.2,31.4],[130.4,32.3],[129.8,32.6],[129.4,33.3],[130.4,33.6],[130.9,34.2],[131.9,34.8],[132.6,35.4],[134.6,35.7],[135.7,35.5],[136.7,37.3],[137.4,36.8],[138.9,37.8],[139.4,38.2],[140.1,39.4],[139.9,40.6],[140.3,41.2],[141.4,41.4],[141.9,40],[141.9,39.2],[141,38.2],[141,37.1]],[[9.6,42.2],[9.2,41.4],[8.8,41.6],[8.5,42.3],[8.7,42.6],[9.4,43],[9.6,42.2]],[[143.9,44.2],[144.6,44],[145.3,44.4],[145.5,43.3],[144.1,43],[143.2,42],[141.6,42.7],[141.1,41.6],[140,41.6],[139.8,42.6],[140.3,43.3],[141.4,43.4],[141.7,44.8],[142,45.6],[143.1,44.5],[143.9,44.2]],[[-63.7,46.5],[-62.9,46.4],[-62,46.4],[-62.5,46],[-62.9,46],[-64.1,46.4],[-64.4,46.7],[-64,47],[-63.7,46.5]],[[-61.8,49.1],[-62.3,49.1],[-63.6,49.4],[-64.5,49.9],[-64.2,50],[-62.9,49.7],[-61.8,49.3],[-61.8,49.1]],[[-123.5,48.5],[-124,48.4],[-125.7,48.8],[-126,49.2],[-126.8,49.5],[-127,49.8],[-128.1,50],[-128.4,50.5],[-128.4,50.8],[-127.3,50.6],[-126.7,50.4],[-125.8,50.3],[-125.4,49.9],[-124.9,49.5],[-123.9,49.1],[-123.5,48.5]],[[-56.1,50.7],[-56.8,49.8],[-56.1,50.1],[-55.5,49.9],[-55.8,49.6],[-54.9,49.3],[-54.5,49.6],[-53.5,49.2],[-53.8,48.5],[-53.1,48.7],[-53,48.2],[-52.6,47.5],[-53.1,46.7],[-53.5,46.6],[-54.2,46.8],[-54,47.6],[-54.2,47.8],[-55.4,46.9],[-56,46.9],[-55.3,47.4],[-56.3,47.6],[-57.3,47.6],[-59.3,47.6],[-59.4,47.9],[-58.8,48.3],[-59.2,48.5],[-58.4,49.1],[-57.4,50.7],[-56.7,51.3],[-55.9,51.6],[-55.4,51.6],[-55.6,51.3],[-56.1,50.7]],[[-132.7,54],[-131.7,54.1],[-132.1,53],[-131.2,52.2],[-131.6,52.2],[-132.2,52.6],[-132.6,53.1],[-133.1,53.4],[-133.2,53.9],[-133.2,54.2],[-132.7,54]],[[143.6,50.7],[144.7,49],[143.2,49.3],[142.6,47.9],[143.5,46.8],[143.5,46.1],[142.7,46.7],[142.1,46],[141.9,46.8],[142,47.8],[141.9,48.9],[142.1,49.6],[142.2,51],[141.6,51.9],[141.7,53.3],[142.6,53.8],[142.2,54.2],[142.7,54.4],[142.9,53.7],[143.3,52.7],[143.2,51.8],[143.6,50.7]],[[-6.8,52.3],[-8.6,51.7],[-10,51.8],[-9.2,52.9],[-9.7,53.9],[-8.3,54.7],[-7.6,55.1],[-6.7,55.2],[-5.7,54.6],[-6.2,53.9],[-6,53.2],[-6.8,52.3]],[[12.7,55.6],[12.1,54.8],[11,55.4],[10.9,55.8],[12.4,56.1],[12.7,55.6]],[[-153,57.1],[-154,56.7],[-154.5,57],[-154.7,57.5],[-153.8,57.8],[-153.2,58],[-152.6,57.9],[-152.1,57.6],[-153,57.1]],[[-3,58.6],[-4.1,57.6],[-3.1,57.7],[-2,57.7],[-2.2,56.9],[-3.1,56],[-2.1,55.9],[-1.1,54.6],[-0.4,54.5],[0.2,53.3],[0.5,52.9],[1.7,52.7],[1.6,52.1],[1,51.8],[1.4,51.3],[0.5,50.8],[-0.8,50.8],[-2.5,50.5],[-3,50.7],[-3.6,50.2],[-4.5,50.3],[-5.2,50],[-5.8,50.2],[-4.3,51.2],[-3.4,51.4],[-5,51.6],[-5.3,52],[-4.2,52.3],[-4.8,52.8],[-4.6,53.5],[-3.1,53.4],[-2.9,54],[-3.6,54.6],[-4.8,54.8],[-5.1,55.1],[-4.7,55.5],[-5,55.8],[-5.6,55.3],[-5.6,56.3],[-6.2,56.8],[-5.8,57.8],[-5,58.6],[-4.2,58.6],[-3,58.6]],[[-165.6,59.9],[-166.2,59.8],[-166.8,59.9],[-167.5,60.2],[-166.5,60.4],[-165.7,60.3],[-165.6,59.9]],[[-79.3,62.2],[-79.7,61.6],[-80.1,61.7],[-80.4,62],[-80.3,62.1],[-79.9,62.4],[-79.5,62.4],[-79.3,62.2]],[[-81.9,62.7],[-83.1,62.2],[-83.8,62.2],[-84,62.5],[-83.2,62.9],[-81.9,62.9],[-81.9,62.7]],[[-171.7,63.8],[-171.1,63.6],[-170.5,63.7],[-169.7,63.4],[-168.7,63.3],[-168.8,63.2],[-169.5,63],[-170.3,63.2],[-170.7,63.4],[-171.6,63.3],[-171.8,63.4],[-171.7,63.8]],[[-85.2,65.7],[-85,65.2],[-84.5,65.4],[-83.9,65.1],[-82.8,64.8],[-81.6,64.5],[-81.6,64],[-80.8,64.1],[-80.1,63.7],[-81,63.4],[-82.5,63.7],[-83.1,64.1],[-84.1,63.6],[-85.5,63.1],[-85.9,63.6],[-87.2,63.5],[-86.4,64],[-86.2,64.8],[-85.9,65.7],[-85.2,65.7]],[[-14.5,66.5],[-14.7,65.8],[-13.6,65.1],[-14.9,64.4],[-17.8,63.7],[-18.7,63.5],[-20,63.6],[-22.8,64],[-21.8,64.4],[-24,64.9],[-22.2,65.1],[-22.2,65.4],[-24.3,65.6],[-23.7,66.3],[-22.1,66.4],[-20.6,65.7],[-19.1,66.3],[-17.8,66],[-16.2,66.5],[-14.5,66.5]],[[-75.9,67.1],[-77,67.1],[-77.2,67.6],[-76.8,68.1],[-75.9,68.3],[-75.1,68],[-75.1,67.6],[-75.2,67.4],[-75.9,67.1]],[[-180,69],[-177.5,68.2],[-174.9,67.2],[-175,66.6],[-174.3,66.3],[-174.6,67.1],[-171.9,66.9],[-169.9,66],[-170.9,65.5],[-172.5,65.4],[-172.6,64.5],[-173,64.3],[-173.9,64.3],[-174.7,64.6],[-176,64.9],[-176.2,65.4],[-177.2,65.5],[-178.4,65.4],[-178.9,65.7],[-178.7,66.1],[-179.9,65.9],[-179.4,65.4],[-180,65],[180,65],[178.7,64.5],[177.4,64.6],[178.3,64.1],[178.9,63.3],[179.4,63],[179.5,62.6],[179.2,62.3],[177.4,62.5],[174.6,61.8],[173.7,61.7],[172.1,60.9],[170.7,60.3],[170.3,59.9],[168.9,60.6],[166.3,59.8],[165.8,60.2],[164.9,59.7],[163.5,59.9],[163.2,59.2],[162,58.2],[162.1,57.8],[163.2,57.6],[163.1,56.2],[162.1,56.1],[161.7,55.3],[162.1,54.9],[160.4,54.3],[160,53.2],[158.5,53],[158.2,51.9],[156.8,51],[156.4,51.7],[156,53.2],[155.4,55.4],[155.9,56.8],[156.8,57.4],[156.8,57.8],[158.4,58.1],[160.1,59.3],[161.9,60.3],[163.7,61.1],[164.5,62.6],[163.3,62.5],[162.7,61.6],[160.1,60.5],[159.3,61.8],[156.7,61.4],[154.2,59.8],[155,59.1],[152.8,58.9],[151.3,58.8],[151.3,59.5],[149.8,59.7],[148.5,59.2],[145.5,59.3],[142.2,59],[139,57.1],[135.1,54.7],[136.7,54.6],[137.2,54],[138.2,53.8],[138.8,54.3],[139.9,54.2],[141.3,53.1],[141.4,52.2],[140.6,51.2],[140.5,50],[140.1,48.4],[138.6,47],[138.2,46.3],[136.9,45.1],[135.5,44],[134.9,43.4],[133.5,42.8],[132.9,42.8],[132.3,43.3],[130.9,42.6],[130.8,42.2],[130.4,42.3],[130,41.9],[129.7,41.6],[129.7,40.9],[129.2,40.7],[129,40.5],[128.6,40.2],[128,40],[127.5,39.8],[127.5,39.3],[127.4,39.2],[127.8,39.1],[128.4,38.6],[129.2,37.4],[129.5,36.8],[129.5,35.6],[129.1,35.1],[128.2,34.9],[127.4,34.5],[126.5,34.4],[126.4,34.9],[126.6,35.7],[126.1,36.7],[126.9,36.9],[126.2,37.7],[125.7,37.9],[125.6,37.8],[125.3,37.7],[125.2,37.9],[125,37.9],[124.7,38.1],[125,38.5],[125.2,38.7],[125.1,38.8],[125.4,39.4],[125.3,39.6],[124.7,39.7],[124.3,39.9],[122.9,39.6],[122.1,39.2],[121.1,38.9],[121.6,39.4],[121.4,39.8],[122.2,40.4],[121.6,40.9],[120.8,40.6],[119.6,39.9],[119,39.3],[118,39.2],[117.5,38.7],[118.1,38.1],[118.9,37.9],[118.9,37.4],[119.7,37.2],[120.8,37.9],[121.7,37.5],[122.4,37.5],[122.5,36.9],[121.1,36.7],[120.6,36.1],[119.7,35.6],[119.2,34.9],[120.2,34.4],[120.6,33.4],[121.2,32.5],[121.9,31.7],[121.9,30.9],[121.3,30.7],[121.5,30.1],[122.1,29.8],[121.9,29],[121.7,28.2],[121.1,28.1],[120.4,27.1],[119.6,25.7],[118.7,24.5],[117.3,23.6],[115.9,22.8],[114.8,22.7],[114.2,22.2],[113.8,22.5],[113.2,22.1],[111.8,21.6],[110.8,21.4],[110.4,20.3],[109.9,20.3],[109.6,21],[109.9,21.4],[108.5,21.7],[108,21.6],[106.7,20.7],[105.9,19.8],[105.7,19.1],[106.4,18],[107.4,16.7],[108.3,16.1],[108.9,15.3],[109.3,13.4],[109.2,11.7],[108.4,11],[107.2,10.4],[106.4,9.5],[105.2,8.6],[104.8,9.2],[105.1,9.9],[104.3,10.5],[103.5,10.6],[103.1,11.2],[102.6,12.2],[101.7,12.6],[100.8,12.6],[101,13.4],[100.1,13.4],[100,12.3],[99.5,10.8],[99.2,10],[99.2,9.2],[99.9,9.2],[100.3,8.3],[100.5,7.4],[101,6.9],[101.6,6.7],[102.1,6.2],[102.4,6.1],[103,5.5],[103.4,4.9],[103.4,4.2],[103.3,3.7],[103.4,3.4],[103.5,2.8],[103.9,2.5],[104.2,1.6],[104.2,1.3],[103.5,1.2],[102.6,2],[101.4,2.8],[101.3,3.3],[100.7,3.9],[100.6,4.8],[100.2,5.3],[100.3,6],[100.1,6.5],[99.7,6.8],[99.5,7.3],[99,7.9],[98.5,8.4],[98.3,7.8],[98.1,8.3],[98.3,9],[98.6,9.9],[98.5,10.7],[98.8,11.4],[98.4,12],[98.5,13.1],[98.1,13.6],[97.8,14.8],[97.6,16.1],[97.2,16.9],[96.5,16.4],[95.4,15.7],[94.8,15.8],[94.2,16],[94.5,17.3],[94.3,18.2],[93.5,19.4],[93.7,19.7],[93.1,19.9],[92.4,20.7],[92.1,21.2],[92,21.7],[91.8,22.2],[91.4,22.8],[90.5,22.8],[90.6,22.4],[90.3,21.8],[89.8,22],[89.7,21.9],[89.4,22],[89,22.1],[88.9,21.7],[88.2,21.7],[87,21.5],[87,20.7],[86.5,20.2],[85.1,19.5],[83.9,18.3],[83.2,17.7],[82.2,17],[82.2,16.6],[81.7,16.3],[80.8,16],[80.3,15.9],[80,15.1],[80.2,13.8],[80.3,13],[79.9,12.1],[79.9,10.4],[79.3,10.3],[78.9,9.5],[79.2,9.2],[78.3,8.9],[77.9,8.3],[77.5,8],[76.6,8.9],[76.1,10.3],[75.7,11.3],[75.4,11.8],[74.9,12.7],[74.6,14],[74.4,14.6],[73.5,16],[73.1,17.9],[72.8,19.2],[72.8,20.4],[72.6,21.4],[71.2,20.8],[70.5,20.9],[69.2,22.1],[69.6,22.5],[69.3,22.8],[68.2,23.7],[67.4,23.9],[67.1,24.7],[66.4,25.4],[64.5,25.2],[62.9,25.2],[61.5,25.1],[59.6,25.4],[58.5,25.6],[57.4,25.7],[57,27],[56.5,27.1],[55.7,27],[54.7,26.5],[53.5,26.8],[52.5,27.6],[51.5,27.9],[50.9,28.8],[50.1,30.1],[49.6,30],[48.9,30.3],[48.6,29.9],[48,30],[48.2,29.5],[48.1,29.3],[48.4,28.6],[48.8,27.7],[49.3,27.5],[49.5,27.1],[50.2,26.7],[50.2,26.3],[50.1,25.9],[50.2,25.6],[50.5,25.3],[50.7,25],[50.8,24.8],[50.7,25.5],[51,26],[51.3,26.1],[51.6,25.8],[51.6,25.2],[51.4,24.6],[51.6,24.2],[51.8,24.3],[51.8,24],[52.6,24.2],[53.4,24.2],[54,24.1],[54.7,24.8],[55.4,25.4],[56.1,26.1],[56.4,26.4],[56.5,26.3],[56.4,25.9],[56.3,25.7],[56.4,24.9],[56.8,24.2],[57.4,23.9],[58.1,23.7],[58.7,23.6],[59.2,23],[59.4,22.7],[59.8,22.5],[59.8,22.3],[59.4,21.7],[59.3,21.4],[58.9,21.1],[58.5,20.4],[58,20.5],[57.8,20.2],[57.7,19.7],[57.8,19.1],[57.7,18.9],[57.2,18.9],[56.6,18.6],[56.5,18.1],[56.3,17.9],[55.7,17.9],[55.3,17.6],[55.3,17.2],[54.8,16.9],[54.2,17],[53.6,16.7],[53.1,16.7],[52.4,16.4],[52.2,15.9],[52.2,15.6],[51.2,15.2],[49.6,14.7],[48.7,14],[48.2,13.9],[47.9,14],[47.4,13.6],[46.7,13.4],[45.9,13.3],[45.6,13.3],[45.4,13],[45.1,13],[45,12.7],[44.5,12.7],[44.2,12.6],[43.5,12.6],[43.2,13.2],[43.3,13.8],[43.1,14.1],[42.9,14.8],[42.6,15.2],[42.8,15.3],[42.7,15.7],[42.8,15.9],[42.8,16.3],[42.7,16.8],[42.3,17.1],[42.3,17.5],[41.8,17.8],[41.2,18.7],[40.9,19.5],[40.2,20.2],[39.8,20.3],[39.1,21.3],[39,22],[39.1,22.6],[38.5,23.7],[38,24.1],[37.5,24.3],[37.2,24.9],[37.2,25.1],[36.9,25.6],[36.6,25.8],[36.3,26.6],[35.6,27.4],[35.1,28.1],[34.6,28.1],[34.8,28.6],[34.8,29],[35,29.4],[34.9,29.5],[34.6,29.1],[34.4,28.3],[34.2,27.8],[33.9,27.6],[33.6,28],[33.1,28.4],[32.4,29.9],[32.3,29.8],[32.7,28.7],[33.3,27.7],[34.1,26.1],[34.5,25.6],[34.8,25],[35.7,23.9],[35.5,23.8],[35.5,23.1],[36.7,22.2],[36.9,22],[37.2,21],[37,20.8],[37.1,19.8],[37.5,18.6],[37.9,18.4],[38.4,18],[39,16.8],[39.3,15.9],[39.8,15.4],[41.2,14.5],[41.7,13.9],[42.3,13.3],[42.6,13],[43.1,12.7],[43.3,12.4],[43.3,12],[42.7,11.7],[43.1,11.5],[43.5,11.3],[43.7,10.9],[44.1,10.4],[44.6,10.4],[45.6,10.7],[46.6,10.8],[47.5,11.1],[48,11.2],[48.4,11.4],[48.9,11.4],[49.3,11.4],[49.7,11.6],[50.3,11.7],[50.7,12],[51.1,12],[51.1,11.7],[51,11.2],[51,10.6],[50.8,10.3],[50.6,9.2],[50.1,8.1],[49.5,6.8],[48.6,5.3],[47.7,4.2],[46.6,2.9],[45.6,2],[44.1,1.1],[43.1,0.3],[42,-0.9],[41.8,-1.4],[41.6,-1.7],[40.9,-2.1],[40.6,-2.5],[40.3,-2.6],[40.1,-3.3],[39.8,-3.7],[39.6,-4.3],[39.2,-4.7],[38.7,-5.9],[38.8,-6.5],[39.4,-6.8],[39.5,-7.1],[39.2,-7.7],[39.3,-8],[39.2,-8.5],[39.5,-9.1],[40,-10.1],[40.3,-10.3],[40.5,-10.8],[40.4,-11.8],[40.6,-12.6],[40.6,-14.2],[40.8,-14.7],[40.5,-15.4],[40.1,-16.1],[39.5,-16.7],[38.5,-17.1],[37.4,-17.6],[36.3,-18.7],[35.9,-18.8],[35.2,-19.6],[34.8,-19.8],[34.7,-20.5],[35.2,-21.3],[35.4,-21.8],[35.4,-22.1],[35.6,-22.1],[35.5,-23.1],[35.4,-23.5],[35.6,-23.7],[35.5,-24.1],[35,-24.5],[34.2,-24.8],[33,-25.4],[32.6,-25.7],[32.7,-26.1],[32.9,-26.2],[32.8,-26.7],[32.6,-27.5],[32.5,-28.3],[32.2,-28.8],[31.5,-29.3],[31.3,-29.4],[30.9,-29.9],[30.6,-30.4],[30.1,-31.1],[28.9,-32.2],[28.2,-32.8],[27.5,-33.2],[26.4,-33.6],[25.9,-33.7],[25.8,-33.9],[25.2,-33.8],[24.7,-34],[23.6,-33.8],[23,-33.9],[22.6,-33.9],[21.5,-34.3],[20.7,-34.4],[20.1,-34.8],[19.6,-34.8],[19.2,-34.5],[18.9,-34.4],[18.4,-34],[18.4,-34.1],[18.2,-33.9],[18.3,-33.3],[17.9,-32.6],[18.2,-32.4],[18.2,-31.7],[17.6,-30.7],[17.1,-29.9],[17.1,-29.9],[16.3,-28.6],[15.6,-27.8],[15.2,-27.1],[15,-26.1],[14.7,-25.4],[14.4,-23.9],[14.4,-22.7],[14.3,-22.1],[13.9,-21.7],[13.4,-20.9],[12.8,-19.7],[12.6,-19],[11.8,-18.1],[11.7,-17.3],[11.6,-16.7],[11.8,-15.8],[12.1,-14.9],[12.2,-14.4],[12.5,-13.5],[12.7,-13.1],[13.3,-12.5],[13.6,-12],[13.7,-11.3],[13.7,-10.7],[13.4,-10.4],[13.1,-9.8],[12.9,-9.2],[12.9,-9],[13.2,-8.6],[12.9,-7.6],[12.7,-6.9],[12.2,-6.3],[12.3,-6.1],[12.2,-5.8],[11.9,-5],[11.1,-4],[10.1,-3],[9.4,-2.1],[8.8,-1.1],[8.8,-0.8],[9,-0.5],[9.3,0.3],[9.5,1],[9.3,1.2],[9.6,2.3],[9.8,3.1],[9.4,3.7],[8.9,3.9],[8.7,4.4],[8.5,4.5],[8.5,4.8],[7.5,4.4],[7.1,4.5],[6.7,4.2],[5.9,4.3],[5.4,4.9],[5,5.6],[4.3,6.3],[3.6,6.3],[2.7,6.3],[1.9,6.1],[1.1,5.9],[-0.5,5.3],[-1.1,5],[-2,4.7],[-2.9,5],[-3.3,5],[-4,5.2],[-4.6,5.2],[-5.8,5],[-6.5,4.7],[-7.5,4.3],[-7.7,4.4],[-8,4.4],[-9,4.8],[-9.9,5.6],[-10.8,6.1],[-11.4,6.8],[-11.7,6.9],[-12.4,7.3],[-12.9,7.8],[-13.1,8.2],[-13.2,8.9],[-13.7,9.5],[-14.1,9.9],[-14.3,10],[-14.6,10.2],[-14.7,10.7],[-14.8,10.9],[-15.1,11],[-15.7,11.5],[-16.1,11.5],[-16.3,11.8],[-16.3,12],[-16.6,12.2],[-16.7,12.4],[-16.8,13.2],[-16.7,13.6],[-17.1,14.4],[-17.6,14.7],[-17.2,14.9],[-16.7,15.6],[-16.5,16.1],[-16.6,16.7],[-16.3,17.2],[-16.1,18.1],[-16.3,19.1],[-16.4,19.6],[-16.3,20.1],[-16.5,20.6],[-17.1,21],[-17,21.4],[-17,21.9],[-16.6,22.2],[-16.3,22.7],[-16.3,23],[-16,23.7],[-15.4,24.4],[-15.1,24.5],[-14.8,25.1],[-14.8,25.6],[-14.4,26.3],[-13.8,26.6],[-13.1,27.6],[-12.6,28],[-11.7,28.1],[-10.9,28.8],[-10.4,29.1],[-9.6,29.9],[-9.8,31.2],[-9.4,32],[-9.3,32.6],[-8.7,33.2],[-7.7,33.7],[-6.9,34.1],[-6.2,35.1],[-5.9,35.8],[-5.2,35.8],[-4.6,35.3],[-3.6,35.4],[-2.6,35.2],[-2.2,35.2],[-1.2,35.7],[-0.1,35.9],[0.5,36.3],[1.5,36.6],[3.2,36.8],[4.8,36.9],[5.3,36.7],[6.3,37.1],[7.3,37.1],[7.7,36.9],[8.4,36.9],[9.5,37.4],[10.2,37.2],[10.2,36.7],[11,37.1],[11.1,36.9],[10.6,36.4],[10.6,35.9],[10.9,35.7],[10.8,34.8],[10.2,34.3],[10.3,33.8],[10.9,33.8],[11.1,33.3],[11.5,33.1],[12.7,32.8],[13.1,32.9],[13.9,32.7],[15.2,32.3],[15.7,31.4],[16.6,31.2],[18,30.8],[19.1,30.3],[19.6,30.5],[20.1,31],[19.8,31.8],[20.1,32.2],[20.9,32.7],[21.5,32.8],[22.9,32.6],[23.2,32.2],[23.6,32.2],[23.9,32],[24.9,31.9],[25.2,31.6],[26.5,31.6],[27.5,31.3],[28.4,31],[28.9,30.9],[29.7,31.2],[30.1,31.5],[31,31.6],[31.7,31.4],[32,30.9],[32.2,31.3],[33,31],[33.8,31],[34.3,31.2],[34.6,31.5],[34.5,31.6],[34.8,32.1],[35,32.8],[35.1,33.1],[35.1,33.1],[35.5,33.9],[36,34.6],[36,34.6],[35.9,35.4],[36.1,35.8],[35.8,36.3],[36.2,36.7],[35.6,36.6],[34.7,36.8],[34,36.2],[32.5,36.1],[31.7,36.6],[30.6,36.7],[30.4,36.3],[29.7,36.1],[28.7,36.7],[27.6,36.7],[27,37.7],[26.3,38.2],[26.8,39],[26.2,39.5],[27.3,40.4],[28.8,40.5],[29.2,41.2],[31.1,41.1],[32.3,41.7],[33.5,42],[35.2,42],[36.9,41.3],[38.3,40.9],[39.5,41.1],[40.4,41],[41.6,41.5],[41.7,42],[41.5,42.6],[40.9,43],[40.3,43.1],[40,43.4],[38.7,44.3],[37.5,44.7],[36.7,45.2],[37.4,45.4],[38.2,46.2],[37.7,46.6],[39.1,47],[39.1,47.3],[38.2,47.1],[37.4,47],[36.8,46.7],[35.8,46.6],[35,46.3],[35,45.7],[35.5,45.4],[36.5,45.5],[36.3,45.1],[35.2,44.9],[33.9,44.4],[33.3,44.6],[33.5,45],[32.5,45.3],[32.6,45.5],[33.6,45.9],[33.3,46.1],[31.7,46.3],[31.7,46.7],[30.7,46.6],[30.4,46],[29.6,45.3],[29.6,45],[29.1,44.8],[28.8,44.9],[28.6,43.7],[28,43.3],[27.7,42.6],[28,42],[28.1,41.6],[29,41.3],[28.8,41.1],[27.6,41],[27.2,40.7],[26.4,40.2],[26,40.6],[26.1,40.8],[25.4,40.9],[24.9,40.9],[23.7,40.7],[24.4,40.1],[23.9,40],[23.3,40],[22.8,40.5],[22.6,40.3],[22.9,39.7],[23.4,39.2],[23,39],[23.5,38.5],[24,38.2],[24,37.7],[23.1,37.9],[23.4,37.4],[22.8,37.3],[23.2,36.4],[22.5,36.4],[21.7,36.8],[21.3,37.6],[21.1,38.3],[20.7,38.8],[20.2,39.3],[20.2,39.6],[20,39.7],[20,39.9],[19.4,40.3],[19.3,40.7],[19.4,41.4],[19.5,41.7],[19.4,41.9],[19.2,42],[18.9,42.3],[18.4,42.5],[17.5,42.8],[16.9,43.2],[16,43.5],[15.2,44.2],[15.4,44.3],[14.9,44.7],[14.9,45.1],[14.3,45.2],[14,44.8],[13.7,45.1],[13.7,45.5],[13.7,45.5],[13.9,45.6],[13.1,45.7],[12.3,45.4],[12.4,44.9],[12.3,44.6],[12.6,44.1],[13.5,43.6],[14,42.8],[15.1,42],[15.9,42],[16.2,41.7],[15.9,41.5],[16.8,41.2],[17.5,40.9],[18.4,40.4],[18.5,40.2],[18.3,39.8],[17.7,40.3],[16.9,40.4],[16.5,39.8],[17.2,39.4],[17.1,38.9],[16.6,38.8],[16.1,38],[15.7,37.9],[15.7,38.2],[15.9,38.8],[16.1,39],[15.7,39.5],[15.4,40],[15,40.2],[14.7,40.6],[14.1,40.8],[13.6,41.2],[12.9,41.3],[12.1,41.7],[11.2,42.4],[10.5,42.9],[10.2,43.9],[9.7,44],[8.9,44.4],[8.4,44.2],[7.8,43.8],[7.4,43.7],[6.5,43.1],[4.6,43.4],[3.1,43.1],[3,42.5],[3,41.9],[2.1,41.2],[0.8,41],[0.7,40.7],[0.1,40.1],[-0.3,39.3],[0.1,38.7],[-0.5,38.3],[-0.7,37.6],[-1.4,37.4],[-2.1,36.7],[-3.4,36.7],[-4.4,36.7],[-5,36.3],[-5.4,35.9],[-5.9,36],[-6.2,36.4],[-6.5,36.9],[-7.5,37.1],[-7.9,36.8],[-8.4,37],[-8.9,36.9],[-8.7,37.7],[-8.8,38.3],[-9.3,38.4],[-9.5,38.7],[-9.4,39.4],[-9,39.8],[-9,40.2],[-8.8,40.8],[-8.8,41.2],[-9,41.5],[-9,41.9],[-9,42.6],[-9.4,43],[-8,43.7],[-6.8,43.6],[-5.4,43.6],[-4.3,43.4],[-3.5,43.5],[-1.9,43.4],[-1.4,44],[-1.2,46],[-2.2,47.1],[-3,47.6],[-4.5,48],[-4.6,48.7],[-3.3,48.9],[-1.6,48.6],[-1.9,49.8],[-1,49.3],[1.3,50.1],[1.6,50.9],[2.5,51.1],[3.3,51.3],[3.8,51.6],[4.7,53.1],[6.1,53.5],[6.9,53.5],[7.1,53.7],[7.9,53.7],[8.1,53.5],[8.8,54],[8.6,54.4],[8.5,55],[8.1,55.5],[8.1,56.5],[8.3,56.8],[8.5,57.1],[9.4,57.2],[9.8,57.4],[10.6,57.7],[10.5,57.2],[10.3,56.9],[10.4,56.6],[10.9,56.5],[10.7,56.1],[10.4,56.2],[9.6,55.5],[9.9,55],[9.9,54.6],[10.9,54.4],[10.9,54],[12,54.2],[12.5,54.5],[13.6,54.1],[14.1,53.8],[14.8,54.1],[16.4,54.5],[17.6,54.9],[18.6,54.7],[18.7,54.4],[19.7,54.4],[19.9,54.9],[21.3,55.2],[21.1,56],[21.1,56.8],[21.6,57.4],[22.5,57.8],[23.3,57],[24.1,57],[24.3,57.8],[24.4,58.4],[24.1,58.3],[23.4,58.6],[23.3,59.2],[24.6,59.5],[25.9,59.6],[26.9,59.4],[28,59.5],[29.1,60],[28.1,60.5],[26.3,60.4],[24.5,60.1],[22.9,59.8],[22.3,60.4],[21.3,60.7],[21.5,61.7],[21.1,62.6],[21.5,63.2],[22.4,63.8],[24.7,64.9],[25.4,65.1],[25.3,65.5],[23.9,66],[22.2,65.7],[21.2,65],[21.4,64.4],[19.8,63.6],[17.8,62.7],[17.1,61.3],[17.8,60.6],[18.8,60.1],[17.9,59],[16.8,58.7],[16.4,57],[15.9,56.1],[14.7,56.2],[14.1,55.4],[12.9,55.4],[12.6,56.3],[11.8,57.4],[11,58.9],[10.4,59.5],[8.4,58.3],[7.1,58.1],[5.7,58.6],[5.3,59.7],[5,62],[5.9,62.6],[8.6,63.5],[10.5,64.5],[12.4,65.9],[14.8,67.8],[16.4,68.6],[19.2,69.8],[21.4,70.3],[23,70.2],[24.5,71],[26.4,71],[28.2,71.2],[31.3,70.5],[30,70.2],[31.1,69.6],[32.1,69.9],[33.8,69.3],[36.5,69.1],[40.3,67.9],[41.1,67.5],[41.1,66.8],[40,66.3],[38.4,66],[33.9,66.8],[33.2,66.6],[34.8,65.9],[34.9,64.4],[36.2,64.1],[37,63.9],[37.1,64.3],[36.5,64.8],[37.2,65.1],[39.6,64.5],[40.4,64.8],[39.8,65.5],[42.1,66.5],[43,66.4],[44,66.1],[44.5,66.8],[43.7,67.4],[44.2,68],[43.5,68.6],[46.3,68.2],[46.8,67.7],[45.6,67.6],[45.6,67],[46.3,66.7],[47.9,66.9],[48.1,67.5],[50.2,68],[53.7,68.9],[54.5,68.8],[53.5,68.2],[54.7,68.1],[55.4,68.4],[57.3,68.5],[58.8,68.9],[59.9,68.3],[61.1,68.9],[60,69.5],[60.6,69.9],[63.5,69.5],[64.9,69.2],[68.5,68.1],[69.2,68.6],[68.2,69.1],[68.1,69.4],[66.9,69.5],[67.3,69.9],[66.7,70.7],[66.7,71],[68.5,71.9],[69.2,72.8],[69.9,73],[72.6,72.8],[72.8,72.2],[71.8,71.4],[72.5,71.1],[72.8,70.4],[72.6,69],[73.7,68.4],[73.2,67.7],[71.3,66.3],[72.4,66.2],[72.8,66.5],[73.9,66.8],[74.2,67.3],[75.1,67.8],[74.5,68.3],[74.9,69],[73.8,69.1],[73.6,69.6],[74.4,70.6],[73.1,71.4],[74.9,72.1],[74.7,72.8],[75.2,72.9],[75.7,72.3],[75.3,71.3],[76.4,71.2],[75.9,71.9],[77.6,72.3],[79.7,72.3],[81.5,71.7],[80.6,72.6],[80.5,73.6],[82.3,73.9],[84.7,73.8],[86.8,73.9],[86,74.5],[87.2,75.1],[88.3,75.1],[90.3,75.6],[92.9,75.8],[93.2,76],[95.9,76.1],[96.7,75.9],[98.9,76.4],[100.8,76.4],[101,76.9],[102,77.3],[104.4,77.7],[106.1,77.4],[104.7,77.1],[107,77],[107.2,76.5],[108.2,76.7],[111.1,76.7],[113.3,76.2],[114.1,75.8],[113.9,75.3],[112.8,75],[110.2,74.5],[109.4,74.2],[110.6,74],[112.1,73.8],[113,74],[113.5,73.3],[114,73.6],[115.6,73.8],[118.8,73.6],[119,73.1],[123.2,73],[123.3,73.7],[125.4,73.6],[127,73.6],[128.6,73],[129.1,72.4],[128.5,72],[129.7,71.2],[131.3,70.8],[132.3,71.8],[133.9,71.4],[135.6,71.7],[137.5,71.3],[138.2,71.6],[139.9,71.5],[139.1,72.4],[140.5,72.8],[149.5,72.2],[150.4,71.6],[153,70.8],[157,71],[159,70.9],[159.8,70.5],[159.7,69.7],[160.9,69.4],[162.3,69.6],[164.1,69.7],[165.9,69.5],[167.8,69.6],[169.6,68.7],[170.8,69],[170,69.7],[170.5,70.1],[173.6,69.8],[175.7,69.9],[178.6,69.4],[-180,69]],[[49.1,41.3],[49.6,40.6],[50.1,40.5],[50.4,40.3],[49.6,40.2],[49.4,39.4],[49.2,39],[48.9,38.8],[48.9,38.3],[49.2,37.6],[50.1,37.4],[50.8,36.9],[52.3,36.7],[53.8,37],[53.9,37.2],[53.7,37.9],[53.9,39],[53.1,39.3],[53.4,40],[52.7,40],[52.9,40.9],[53.9,40.6],[54.7,41],[54,41.6],[53.7,42.1],[52.9,41.9],[52.8,41.1],[52.5,41.8],[52.4,42],[52.7,42.4],[52.5,42.8],[51.3,43.1],[50.9,44],[50.3,44.3],[50.3,44.6],[51.3,44.5],[51.3,45.2],[52.2,45.4],[53,45.3],[53.2,46.2],[53,46.9],[52,46.8],[51.2,47],[50,46.6],[49.1,46.4],[48.6,45.8],[47.7,45.6],[46.7,44.6],[47.6,43.7],[47.5,43],[48.6,41.8],[49.1,41.3]],[[-95.6,69.1],[-96.3,68.8],[-97.6,69.1],[-98.4,69],[-99.8,69.4],[-98.9,69.7],[-98.2,70.1],[-97.2,69.9],[-96.6,69.7],[-96.3,69.5],[-95.6,69.1]],[[-180,71.5],[180,70.8],[178.9,70.8],[178.7,71.1],[-180,71.5]],[[-180,71.5],[-179.9,71.6],[-179,71.6],[-177.6,71.3],[-177.7,71.1],[-178.7,70.9],[-180,70.8],[-180,71.5]],[[-90.5,69.5],[-90.5,68.5],[-89.2,69.3],[-88,68.6],[-88.3,67.9],[-87.3,67.2],[-86.3,67.9],[-85.6,68.8],[-85.5,69.9],[-84.1,69.8],[-82.6,69.7],[-81.3,69.2],[-81.2,68.7],[-82,68.1],[-81.3,67.6],[-81.4,67.1],[-83.3,66.4],[-84.7,66.3],[-85.8,66.6],[-86.1,66.1],[-87,65.2],[-87.3,64.8],[-88.5,64.1],[-89.9,64],[-90.7,63.6],[-90.8,63],[-91.9,62.8],[-93.2,62],[-94.2,60.9],[-94.6,60.1],[-94.7,58.9],[-93.2,58.8],[-92.8,57.8],[-92.3,57.1],[-90.9,57.3],[-89,56.9],[-88,56.5],[-87.3,56],[-86.1,55.7],[-85,55.3],[-83.4,55.2],[-82.3,55.1],[-82.4,54.3],[-82.1,53.3],[-81.4,52.2],[-79.9,51.2],[-79.1,51.5],[-78.6,52.6],[-79.1,54.1],[-79.8,54.7],[-78.2,55.1],[-77.1,55.8],[-76.5,56.5],[-76.6,57.2],[-77.3,58.1],[-78.5,58.8],[-77.3,59.9],[-77.8,60.8],[-78.1,62.3],[-77.4,62.6],[-75.7,62.3],[-74.7,62.2],[-73.8,62.4],[-72.9,62.1],[-71.7,61.5],[-71.4,61.1],[-69.6,61.1],[-69.6,60.2],[-69.3,59],[-68.4,58.8],[-67.7,58.2],[-66.2,58.8],[-65.2,59.9],[-64.6,60.3],[-63.8,59.4],[-62.5,58.2],[-61.4,57],[-61.8,56.3],[-60.5,55.8],[-59.6,55.2],[-58,54.9],[-57.3,54.6],[-56.9,53.8],[-56.2,53.6],[-55.8,53.3],[-55.7,52.1],[-56.4,51.8],[-57.1,51.4],[-58.8,51.1],[-60,50.2],[-61.7,50.1],[-63.9,50.3],[-65.4,50.3],[-66.4,50.2],[-67.2,49.5],[-68.5,49.1],[-70,47.7],[-71.1,46.8],[-70.3,47],[-68.7,48.3],[-66.6,49.1],[-65.1,49.2],[-64.2,48.7],[-65.1,48.1],[-64.8,47],[-64.5,46.2],[-63.2,45.7],[-61.5,45.9],[-60.5,47],[-60.5,46.3],[-59.8,45.9],[-61,45.3],[-63.3,44.7],[-64.2,44.3],[-65.4,43.5],[-66.1,43.6],[-66.2,44.5],[-64.4,45.3],[-66,45.3],[-67.1,45.1],[-67,44.8],[-68,44.3],[-69.1,44],[-70.1,43.7],[-70.7,43],[-70.8,42.9],[-70.8,42.3],[-70.5,41.8],[-70.1,41.8],[-70.2,42.1],[-69.9,41.9],[-70,41.6],[-70.6,41.5],[-71.1,41.5],[-71.9,41.3],[-72.3,41.3],[-72.9,41.2],[-73.7,40.9],[-72.2,41.1],[-71.9,40.9],[-73.3,40.6],[-74,40.6],[-74,40.8],[-74.3,40.5],[-74,40.4],[-74.2,39.7],[-74.9,38.9],[-75,39.2],[-75.2,39.2],[-75.5,39.5],[-75.3,39],[-75.1,38.8],[-75.1,38.4],[-75.4,38],[-75.9,37.2],[-76,37.3],[-75.7,37.9],[-76.2,38.3],[-76.4,39.1],[-76.5,38.7],[-76.3,38.1],[-77,38.2],[-76.3,37.9],[-76.3,37],[-76,36.9],[-75.9,36.6],[-75.7,35.6],[-76.4,34.8],[-77.4,34.5],[-78.1,33.9],[-78.6,33.9],[-79.1,33.5],[-79.2,33.2],[-80.3,32.5],[-80.9,32],[-81.3,31.4],[-81.5,30.7],[-81.3,30],[-81,29.2],[-80.5,28.5],[-80.5,28],[-80.1,26.9],[-80.1,26.2],[-80.1,25.8],[-80.4,25.2],[-80.7,25.1],[-81.2,25.2],[-81.3,25.6],[-81.7,25.9],[-82.2,26.7],[-82.7,27.5],[-82.9,27.9],[-82.7,28.6],[-82.9,29.1],[-83.7,29.9],[-84.1,30.1],[-85.1,29.6],[-85.3,29.7],[-85.8,30.2],[-86.4,30.4],[-87.5,30.3],[-88.4,30.4],[-89.2,30.3],[-89.6,30.2],[-89.4,29.9],[-89.4,29.5],[-89.2,29.3],[-89.4,29.2],[-89.8,29.3],[-90.2,29.1],[-90.9,29.1],[-91.6,29.7],[-92.5,29.6],[-93.2,29.8],[-93.8,29.7],[-94.7,29.5],[-95.6,28.7],[-96.6,28.3],[-97.1,27.8],[-97.4,27.4],[-97.4,26.7],[-97.3,26.2],[-97.1,25.9],[-97.1,25.9],[-97.1,25.9],[-97.5,25],[-97.7,24.3],[-97.8,22.9],[-97.9,22.4],[-97.7,21.9],[-97.4,21.4],[-97.2,20.6],[-96.5,19.9],[-96.3,19.3],[-95.9,18.8],[-94.8,18.6],[-94.4,18.1],[-93.5,18.4],[-92.8,18.5],[-92,18.7],[-91.4,18.9],[-90.8,19.3],[-90.5,19.9],[-90.5,20.7],[-90.3,21],[-89.6,21.3],[-88.5,21.5],[-87.7,21.5],[-87.1,21.5],[-86.8,21.3],[-86.8,20.8],[-87.4,20.3],[-87.6,19.6],[-87.4,19.5],[-87.6,19],[-87.8,18.3],[-88.1,18.5],[-88.3,18.5],[-88.3,18.4],[-88.1,18.3],[-88.1,18.1],[-88.3,17.6],[-88.2,17.5],[-88.3,17.1],[-88.2,17],[-88.4,16.5],[-88.6,16.3],[-88.7,16.2],[-88.9,15.9],[-88.6,15.7],[-88.5,15.9],[-88.2,15.7],[-88.1,15.7],[-87.9,15.9],[-87.6,15.9],[-87.5,15.8],[-87.4,15.8],[-86.9,15.8],[-86.4,15.8],[-86.1,15.9],[-86,16],[-85.7,16],[-85.4,15.9],[-85.2,15.9],[-85,16],[-84.5,15.9],[-84.4,15.8],[-84.1,15.6],[-83.8,15.4],[-83.4,15.3],[-83.1,15],[-83.2,14.9],[-83.3,14.7],[-83.2,14.3],[-83.4,14],[-83.5,13.6],[-83.6,13.1],[-83.5,12.9],[-83.5,12.4],[-83.6,12.3],[-83.7,11.9],[-83.7,11.6],[-83.9,11.4],[-83.8,11.1],[-83.7,10.9],[-83.4,10.4],[-83,10],[-82.5,9.6],[-82.2,9.2],[-82.2,9],[-81.8,9],[-81.7,9],[-81.4,8.8],[-80.9,8.9],[-80.5,9.1],[-79.9,9.3],[-79.6,9.6],[-79,9.6],[-79.1,9.5],[-78.5,9.4],[-78.1,9.2],[-77.7,8.9],[-77.4,8.7],[-76.8,8.6],[-76.1,9.3],[-75.7,9.4],[-75.7,9.8],[-75.5,10.6],[-74.9,11.1],[-74.3,11.1],[-74.2,11.3],[-73.4,11.2],[-72.6,11.7],[-72.2,12],[-71.8,12.4],[-71.4,12.4],[-71.1,12.1],[-71.3,11.8],[-71.4,11.5],[-71.9,11.4],[-71.6,11],[-71.6,10.4],[-72.1,9.9],[-71.7,9.1],[-71.3,9.1],[-71,9.9],[-71.4,10.2],[-71.4,11],[-70.2,11.4],[-70.3,11.8],[-69.9,12.2],[-69.6,11.5],[-68.9,11.4],[-68.2,10.9],[-68.2,10.6],[-67.3,10.5],[-66.2,10.6],[-65.7,10.2],[-64.9,10.1],[-64.3,10.4],[-64.3,10.6],[-63.1,10.7],[-61.9,10.7],[-62.7,10.4],[-62.4,9.9],[-61.6,9.9],[-60.8,9.4],[-60.7,8.6],[-60.2,8.6],[-59.8,8.4],[-59.1,8],[-58.5,7.3],[-58.5,6.8],[-58.1,6.8],[-57.5,6.3],[-57.1,6],[-55.9,5.8],[-55.8,6],[-55,6],[-54,5.8],[-53.6,5.6],[-52.9,5.4],[-51.8,4.6],[-51.7,4.2],[-51.3,4.2],[-51.1,3.6],[-50.5,1.9],[-50,1.7],[-49.9,1],[-50.7,0.2],[-50.4,-0.1],[-48.6,-0.2],[-48.6,-1.2],[-47.8,-0.6],[-46.6,-0.9],[-44.9,-1.6],[-44.4,-2.1],[-44.6,-2.7],[-43.4,-2.4],[-41.5,-2.9],[-40,-2.9],[-38.5,-3.7],[-37.2,-4.8],[-36.5,-5.1],[-35.6,-5.1],[-35.2,-5.5],[-34.9,-6.7],[-34.7,-7.3],[-35.1,-9],[-35.6,-9.6],[-37,-11],[-37.7,-12.2],[-38.4,-13],[-38.7,-13.1],[-39,-13.8],[-38.9,-15.7],[-39.2,-17.2],[-39.3,-17.9],[-39.6,-18.3],[-39.8,-19.6],[-40.8,-20.9],[-40.9,-21.9],[-41.8,-22.4],[-42,-23],[-43.1,-23],[-44.6,-23.4],[-45.4,-23.8],[-46.5,-24.1],[-47.6,-24.9],[-48.5,-25.9],[-48.6,-26.6],[-48.5,-27.2],[-48.7,-28.2],[-48.9,-28.7],[-49.6,-29.2],[-50.7,-31],[-51.6,-31.8],[-52.3,-32.2],[-52.7,-33.2],[-53.4,-33.8],[-53.8,-34.4],[-54.9,-35],[-55.7,-34.8],[-56.2,-34.9],[-57.1,-34.4],[-57.8,-34.5],[-58.4,-33.9],[-58.5,-34.4],[-57.2,-35.3],[-57.4,-36],[-56.7,-36.4],[-56.8,-36.9],[-57.7,-38.2],[-59.2,-38.7],[-61.2,-38.9],[-62.3,-38.8],[-62.1,-39.4],[-62.3,-40.2],[-62.1,-40.7],[-62.7,-41],[-63.8,-41.2],[-64.7,-40.8],[-65.1,-41.1],[-65,-42.1],[-64.3,-42.4],[-63.8,-42],[-63.5,-42.6],[-64.4,-42.9],[-65.2,-43.5],[-65.3,-44.5],[-65.6,-45],[-66.5,-45],[-67.3,-45.6],[-67.6,-46.3],[-66.6,-47],[-65.6,-47.2],[-66,-48.1],[-67.2,-48.7],[-67.8,-49.9],[-68.7,-50.3],[-69.1,-50.7],[-68.8,-51.8],[-68.2,-52.4],[-68.6,-52.3],[-69.5,-52.3],[-69.9,-52.5],[-70.8,-52.9],[-71,-53.8],[-71.4,-53.9],[-72.6,-53.5],[-73.7,-52.8],[-74.9,-52.3],[-75.3,-51.6],[-75,-51],[-75.5,-50.4],[-75.6,-48.7],[-75.2,-47.7],[-74.1,-46.9],[-75.6,-46.6],[-74.7,-45.8],[-74.4,-44.1],[-73.2,-44.5],[-72.7,-42.4],[-73.4,-42.1],[-73.7,-43.4],[-74.3,-43.2],[-74,-41.8],[-73.7,-39.9],[-73.2,-39.3],[-73.5,-38.3],[-73.6,-37.2],[-73.2,-37.1],[-72.6,-35.5],[-71.9,-33.9],[-71.4,-32.4],[-71.7,-30.9],[-71.4,-30.1],[-71.5,-28.9],[-70.9,-27.6],[-70.7,-25.7],[-70.4,-23.6],[-70.1,-21.4],[-70.2,-19.8],[-70.4,-18.3],[-71.4,-17.8],[-71.5,-17.4],[-73.4,-16.4],[-75.2,-15.3],[-76,-14.6],[-76.4,-13.8],[-76.3,-13.5],[-77.1,-12.2],[-78.1,-10.4],[-79,-8.4],[-79.4,-7.9],[-79.8,-7.2],[-80.5,-6.5],[-81.3,-6.1],[-80.9,-5.7],[-81.4,-4.7],[-81.1,-4],[-80.3,-3.4],[-79.8,-2.7],[-80,-2.2],[-80.4,-2.7],[-81,-2.2],[-80.8,-2],[-80.9,-1.1],[-80.6,-0.9],[-80.4,-0.3],[-80,0.4],[-80.1,0.8],[-79.5,1],[-78.9,1.4],[-79,1.7],[-78.6,1.8],[-78.7,2.3],[-78.4,2.6],[-77.9,2.7],[-77.5,3.3],[-77.1,3.8],[-77.5,4.1],[-77.3,4.7],[-77.5,5.6],[-77.3,5.8],[-77.5,6.7],[-77.9,7.2],[-78.2,7.5],[-78.4,8.1],[-78.2,8.3],[-78.4,8.4],[-78.6,8.7],[-79.1,9],[-79.6,8.9],[-79.8,8.6],[-80.2,8.3],[-80.4,8.3],[-80.5,8.1],[-80,7.5],[-80.3,7.4],[-80.4,7.3],[-80.9,7.2],[-81.1,7.8],[-81.2,7.6],[-81.5,7.7],[-81.7,8.1],[-82.1,8.2],[-82.4,8.3],[-82.8,8.3],[-82.8,8.1],[-83,8.2],[-83.5,8.4],[-83.7,8.7],[-83.6,8.8],[-83.6,9.1],[-83.9,9.3],[-84.3,9.5],[-84.6,9.6],[-84.7,9.9],[-85,10.1],[-84.9,9.8],[-85.1,9.6],[-85.3,9.8],[-85.7,9.9],[-85.8,10.1],[-85.8,10.4],[-85.7,10.8],[-85.9,10.9],[-85.7,11.1],[-86.1,11.4],[-86.5,11.8],[-86.7,12.1],[-87.2,12.5],[-87.7,12.9],[-87.6,13.1],[-87.4,12.9],[-87.3,13],[-87.5,13.3],[-87.8,13.4],[-87.9,13.1],[-88.5,13.2],[-88.8,13.3],[-89.3,13.5],[-89.8,13.5],[-90.1,13.7],[-90.6,13.9],[-91.2,13.9],[-91.7,14.1],[-92.2,14.5],[-93.4,15.6],[-93.9,15.9],[-94.7,16.2],[-95.3,16.1],[-96.1,15.8],[-96.6,15.7],[-97.3,15.9],[-98,16.1],[-98.9,16.6],[-99.7,16.7],[-100.8,17.2],[-101.7,17.6],[-101.9,17.9],[-102.5,18],[-103.5,18.3],[-103.9,18.7],[-105,19.3],[-105.5,19.9],[-105.7,20.4],[-105.4,20.5],[-105.5,20.8],[-105.3,21.1],[-105.3,21.4],[-105.6,21.9],[-105.7,22.3],[-106,22.8],[-106.9,23.8],[-107.9,24.5],[-108.4,25.2],[-109.3,25.6],[-109.4,25.8],[-109.3,26.4],[-109.8,26.7],[-110.4,27.2],[-110.6,27.9],[-111.2,27.9],[-111.8,28.5],[-112.2,29],[-112.3,29.3],[-112.8,30],[-113.2,30.8],[-113.1,31.2],[-113.9,31.6],[-114.2,31.5],[-114.8,31.8],[-114.9,31.4],[-114.8,30.9],[-114.7,30.2],[-114.3,29.8],[-113.6,29.1],[-113.4,28.8],[-113.3,28.8],[-113.1,28.4],[-113,28.4],[-112.8,27.8],[-112.5,27.5],[-112.2,27.2],[-111.6,26.7],[-111.3,25.7],[-111,25.3],[-110.7,24.8],[-110.7,24.3],[-110.2,24.3],[-109.8,23.8],[-109.4,23.4],[-109.4,23.2],[-109.9,22.8],[-110,22.8],[-110.3,23.4],[-111,24],[-111.7,24.5],[-112.2,24.7],[-112.2,25.5],[-112.3,26],[-112.8,26.3],[-113.5,26.8],[-113.6,26.6],[-113.8,26.9],[-114.5,27.1],[-115.1,27.7],[-115,27.8],[-114.6,27.7],[-114.2,28.1],[-114.2,28.6],[-114.9,29.3],[-115.5,29.6],[-115.9,30.2],[-116.3,30.8],[-116.7,31.6],[-117.1,32.5],[-117.3,33],[-117.9,33.6],[-118.4,33.7],[-118.5,34],[-119.1,34.1],[-119.4,34.3],[-120.4,34.4],[-120.6,34.6],[-120.7,35.2],[-121.7,36.2],[-122.5,37.6],[-122.5,37.8],[-123,38.1],[-123.7,39],[-123.9,39.8],[-124.4,40.3],[-124.2,41.1],[-124.2,42],[-124.5,42.8],[-124.1,43.7],[-123.9,45.5],[-124.1,46.9],[-124.4,47.7],[-124.7,48.2],[-124.6,48.4],[-123.1,48],[-122.6,47.1],[-122.3,47.4],[-122.5,48.2],[-122.8,49],[-123,49],[-124.9,50],[-125.6,50.4],[-127.4,50.8],[-128,51.7],[-127.8,52.3],[-129.1,52.8],[-129.3,53.6],[-130.5,54.3],[-130.5,54.8],[-131.1,55.2],[-132,55.5],[-132.2,56.4],[-133.5,57.2],[-134.1,58.1],[-135,58.2],[-136.6,58.2],[-137.8,58.5],[-139.9,59.5],[-140.8,59.7],[-142.6,60.1],[-144,60],[-145.9,60.5],[-147.1,60.9],[-148.2,60.7],[-148,60],[-148.6,59.9],[-149.7,59.7],[-150.6,59.4],[-151.7,59.2],[-151.9,59.7],[-151.4,60.7],[-150.3,61],[-150.6,61.3],[-151.9,60.7],[-152.6,60.1],[-154,59.4],[-153.3,58.9],[-154.2,58.1],[-155.3,57.7],[-156.3,57.4],[-156.6,57],[-158.1,56.5],[-158.4,56],[-159.6,55.6],[-160.3,55.6],[-161.2,55.4],[-162.2,55],[-163.1,54.7],[-164.8,54.4],[-164.9,54.6],[-163.8,55],[-162.9,55.3],[-161.8,55.9],[-160.6,56],[-160.1,56.4],[-158.7,57],[-158.5,57.2],[-157.7,57.6],[-157.6,58.3],[-157,58.9],[-158.2,58.6],[-158.5,58.8],[-159.1,58.4],[-159.7,58.9],[-160,58.6],[-160.4,59.1],[-161.4,58.7],[-162,58.7],[-162.1,59.3],[-161.9,59.6],[-162.5,60],[-163.8,59.8],[-164.7,60.3],[-165.3,60.5],[-165.4,61.1],[-166.1,61.5],[-165.7,62.1],[-164.9,62.6],[-164.6,63.1],[-163.8,63.2],[-163.1,63.1],[-162.3,63.5],[-161.5,63.5],[-160.8,63.8],[-161,64.2],[-161.5,64.4],[-160.8,64.8],[-161.4,64.8],[-162.5,64.6],[-162.8,64.3],[-163.5,64.6],[-165,64.4],[-166.4,64.7],[-166.8,65.1],[-168.1,65.7],[-166.7,66.1],[-164.5,66.6],[-163.7,66.6],[-163.8,66.1],[-161.7,66.1],[-162.5,66.7],[-163.7,67.1],[-164.4,67.6],[-165.4,68],[-166.8,68.4],[-166.2,68.9],[-164.4,68.9],[-163.2,69.4],[-162.9,69.9],[-161.9,70.3],[-160.9,70.4],[-159,70.9],[-158.1,70.8],[-156.6,71.4],[-155.1,71.1],[-154.3,70.7],[-153.9,70.9],[-152.2,70.8],[-152.3,70.6],[-150.7,70.4],[-149.7,70.5],[-147.6,70.2],[-145.7,70.1],[-144.9,70],[-143.6,70.2],[-142.1,69.9],[-141,69.7],[-139.1,69.5],[-137.5,69],[-136.5,68.9],[-135.6,69.3],[-134.4,69.6],[-132.9,69.5],[-131.4,69.9],[-129.8,70.2],[-129.1,69.8],[-128.4,70],[-128.1,70.5],[-127.4,70.4],[-125.8,69.5],[-124.4,70.2],[-124.3,69.4],[-123.1,69.6],[-122.7,69.9],[-121.5,69.8],[-119.9,69.4],[-117.6,69],[-116.2,68.8],[-115.2,68.9],[-113.9,68.4],[-115.3,67.9],[-113.5,67.7],[-110.8,67.8],[-109.9,68],[-108.9,67.4],[-107.8,67.9],[-108.8,68.3],[-108.2,68.7],[-107,68.7],[-106.1,68.8],[-105.3,68.6],[-104.3,68],[-103.2,68.1],[-101.5,67.6],[-99.9,67.8],[-98.4,67.8],[-98.6,68.4],[-97.7,68.6],[-96.1,68.2],[-96.1,67.3],[-95.5,68.1],[-94.7,68.1],[-94.2,69.1],[-95.3,69.7],[-96.5,70.1],[-96.4,71.2],[-95.2,71.9],[-93.9,71.8],[-92.9,71.3],[-91.5,70.2],[-92.4,69.7],[-90.5,69.5]],[[-114.2,73.1],[-114.7,72.7],[-112.4,73],[-111.1,72.5],[-109.9,73],[-109,72.6],[-108.2,71.7],[-107.7,72.1],[-108.4,73.1],[-107.5,73.2],[-106.5,73.1],[-105.4,72.7],[-104.8,71.7],[-104.5,71],[-102.8,70.5],[-101,70],[-101.1,69.6],[-102.7,69.5],[-102.1,69.1],[-102.4,68.8],[-104.2,68.9],[-106,69.2],[-107.1,69.1],[-109,68.8],[-112,68.6],[-113.3,68.5],[-113.9,69],[-115.2,69.3],[-116.1,69.2],[-117.3,70],[-116.7,70.1],[-115.1,70.2],[-113.7,70.2],[-112.4,70.4],[-114.3,70.6],[-116.5,70.5],[-117.9,70.5],[-118.4,70.9],[-116.1,71.3],[-117.7,71.3],[-119.4,71.6],[-118.6,72.3],[-117.9,72.7],[-115.2,73.3],[-114.2,73.1]],[[-104.5,73.4],[-105.4,72.8],[-106.9,73.5],[-106.6,73.6],[-105.3,73.6],[-104.5,73.4]],[[-76.3,73.1],[-76.3,72.8],[-77.3,72.9],[-78.4,72.9],[-79.5,72.7],[-79.8,72.8],[-80.9,73.3],[-80.8,73.7],[-80.4,73.8],[-78.1,73.7],[-76.3,73.1]],[[-86.6,73.2],[-85.8,72.5],[-84.9,73.3],[-82.3,73.8],[-80.6,72.7],[-80.8,72.1],[-78.8,72.4],[-77.8,72.8],[-75.6,72.2],[-74.2,71.8],[-74.1,71.3],[-72.2,71.6],[-71.2,70.9],[-68.8,70.5],[-67.9,70.1],[-67,69.2],[-68.8,68.7],[-66.5,68.1],[-64.9,67.8],[-63.4,66.9],[-61.9,66.9],[-62.2,66.2],[-63.9,65],[-65.1,65.4],[-66.7,66.4],[-68,66.3],[-68.1,65.7],[-67.1,65.1],[-65.7,64.6],[-65.3,64.4],[-64.7,63.4],[-65,62.7],[-66.3,62.9],[-68.8,63.7],[-67.4,62.9],[-66.3,62.3],[-66.2,61.9],[-68.9,62.3],[-71,62.9],[-72.2,63.4],[-71.9,63.7],[-73.4,64.2],[-74.8,64.7],[-74.8,64.4],[-77.7,64.2],[-78.6,64.6],[-77.9,65.3],[-76,65.3],[-74,65.5],[-74.3,65.8],[-73.9,66.3],[-72.7,67.3],[-72.9,67.7],[-73.3,68.1],[-74.8,68.6],[-76.9,68.9],[-76.2,69.1],[-77.3,69.8],[-78.2,69.8],[-79,70.2],[-79.5,69.9],[-81.3,69.7],[-84.9,70],[-87.1,70.3],[-88.7,70.4],[-89.5,70.8],[-88.5,71.2],[-89.9,71.2],[-90.2,72.2],[-89.4,73.1],[-88.4,73.5],[-85.8,73.8],[-86.6,73.2]],[[-100.4,73.8],[-99.2,73.6],[-97.4,73.8],[-97.1,73.5],[-98.1,73],[-96.5,72.6],[-96.7,71.7],[-98.4,71.3],[-99.3,71.4],[-100,71.7],[-102.5,72.5],[-102.5,72.8],[-100.4,72.7],[-101.5,73.4],[-100.4,73.8]],[[143.6,73.2],[142.1,73.2],[140,73.3],[139.9,73.4],[140.8,73.8],[142.1,73.9],[143.5,73.5],[143.6,73.2]],[[-93.2,72.8],[-94.3,72],[-95.4,72.1],[-96,72.9],[-96,73.4],[-95.5,73.9],[-94.5,74.1],[-92.4,74.1],[-90.5,73.9],[-92,73],[-93.2,72.8]],[[-120.5,71.4],[-123.1,70.9],[-123.6,71.3],[-125.9,71.9],[-125.6,72.2],[-124.8,73],[-123.9,73.7],[-124.9,74.3],[-121.5,74.4],[-120.1,74.2],[-117.6,74.2],[-116.6,73.9],[-115.5,73.5],[-116.8,73.2],[-119.2,72.5],[-120.5,71.8],[-120.5,71.4]],[[150.7,75.1],[149.6,74.7],[148,74.8],[146.1,75.2],[146.4,75.5],[148.2,75.3],[150.7,75.1]],[[-93.6,75],[-94.2,74.6],[-95.6,74.7],[-96.8,74.9],[-96.3,75.4],[-94.9,75.6],[-94,75.3],[-93.6,75]],[[145.1,75.6],[144.3,74.8],[140.6,74.8],[139,74.6],[137,75.3],[137.5,75.9],[138.8,76.1],[141.5,76.1],[145.1,75.6]],[[-98.5,76.7],[-97.7,76.3],[-97.7,75.7],[-98.2,75],[-99.8,74.9],[-100.9,75.1],[-100.9,75.6],[-102.5,75.6],[-102.6,76.3],[-101.5,76.3],[-100,76.6],[-98.6,76.6],[-98.5,76.7]],[[-108.2,76.2],[-107.8,75.8],[-106.9,76],[-105.9,76],[-105.7,75.5],[-106.3,75],[-109.7,74.9],[-112.2,74.4],[-113.7,74.4],[-113.9,74.7],[-111.8,75.2],[-116.3,75],[-117.7,75.2],[-116.3,76.2],[-115.4,76.5],[-112.6,76.1],[-110.8,75.5],[-109.1,75.5],[-110.5,76.4],[-109.6,76.8],[-108.6,76.7],[-108.2,76.2]],[[57.5,70.7],[56.9,70.6],[53.7,70.8],[53.4,71.2],[51.6,71.5],[51.5,72],[52.5,72.2],[52.4,72.8],[54.4,73.6],[53.5,73.8],[55.9,74.6],[55.6,75.1],[57.9,75.6],[61.2,76.3],[64.5,76.4],[66.2,76.8],[68.2,76.9],[68.9,76.5],[68.2,76.2],[64.6,75.7],[61.6,75.3],[58.5,74.3],[57,73.3],[55.4,72.4],[55.6,71.5],[57.5,70.7]],[[-94.7,77.1],[-93.6,76.8],[-91.6,76.8],[-90.7,76.5],[-91,76.1],[-89.8,75.8],[-89.2,75.6],[-87.8,75.6],[-86.4,75.5],[-84.8,75.7],[-82.8,75.8],[-81.1,75.7],[-80.1,75.3],[-79.8,74.9],[-80.5,74.7],[-81.9,74.4],[-83.2,74.6],[-86.1,74.4],[-88.1,74.4],[-89.8,74.5],[-92.4,74.8],[-92.8,75.4],[-92.9,75.9],[-93.9,76.3],[-96,76.4],[-97.1,76.8],[-96.7,77.2],[-94.7,77.1]],[[-116.2,77.6],[-116.3,76.9],[-117.1,76.5],[-118,76.5],[-119.9,76.1],[-121.5,75.9],[-122.9,76.1],[-121.2,76.9],[-119.1,77.5],[-117.6,77.5],[-116.2,77.6]],[[-93.8,77.5],[-94.3,77.5],[-96.2,77.6],[-96.4,77.8],[-94.4,77.8],[-93.7,77.6],[-93.8,77.5]],[[-110.2,77.7],[-112.1,77.4],[-113.5,77.7],[-112.7,78.1],[-111.3,78.2],[-109.9,78],[-110.2,77.7]],[[24.7,77.9],[22.5,77.4],[20.7,77.7],[21.4,77.9],[20.8,78.3],[22.9,78.5],[23.3,78.1],[24.7,77.9]],[[-109.7,78.6],[-110.9,78.4],[-112.5,78.4],[-112.5,78.6],[-111.5,78.9],[-111,78.8],[-109.7,78.6]],[[-95.8,78.1],[-97.3,77.8],[-98.1,78.1],[-98.6,78.5],[-98.6,78.9],[-97.3,78.8],[-96.8,78.8],[-95.6,78.4],[-95.8,78.1]],[[-100.1,78.3],[-99.7,77.9],[-101.3,78],[-102.9,78.3],[-105.2,78.4],[-104.2,78.7],[-105.4,78.9],[-105.5,79.3],[-103.5,79.2],[-100.8,78.8],[-100.1,78.3]],[[105.1,78.3],[99.4,77.9],[101.3,79.2],[102.1,79.3],[102.8,79.3],[105.4,78.7],[105.1,78.3]],[[18.3,79.7],[21.5,79],[19,78.6],[18.5,77.8],[17.6,77.6],[17.1,76.8],[15.9,76.8],[13.8,77.4],[14.7,77.7],[13.2,78],[11.2,78.9],[10.4,79.7],[13.2,80],[13.7,79.7],[15.1,79.7],[15.5,80],[17,80.1],[18.3,79.7]],[[25.4,80.4],[27.4,80.1],[25.9,79.5],[23,79.4],[20.1,79.6],[19.9,79.8],[18.5,79.9],[17.4,80.3],[20.5,80.6],[21.9,80.4],[22.9,80.7],[25.4,80.4]],[[51.1,80.5],[49.8,80.4],[48.9,80.3],[48.8,80.2],[47.6,80],[46.5,80.2],[47.1,80.6],[44.8,80.6],[46.8,80.8],[48.3,80.8],[48.5,80.5],[49.1,80.8],[50,80.9],[51.5,80.7],[51.1,80.5]],[[99.9,78.9],[97.8,78.8],[95,79],[93.3,79.4],[92.5,80.1],[91.2,80.3],[93.8,81],[95.9,81.3],[97.9,80.7],[100.2,79.8],[99.9,78.9]],[[-87,79.7],[-85.8,79.3],[-87.2,79],[-89,78.3],[-90.8,78.2],[-92.9,78.3],[-94,78.8],[-93.9,79.1],[-93.1,79.4],[-95,79.4],[-96.1,79.7],[-96.7,80.2],[-96,80.6],[-95.3,80.9],[-94.3,81],[-94.7,81.2],[-92.4,81.3],[-91.1,80.7],[-89.4,80.5],[-87.8,80.3],[-87,79.7]],[[-68.5,83.1],[-65.8,83],[-63.7,82.9],[-61.9,82.6],[-61.9,82.4],[-64.3,81.9],[-66.8,81.7],[-67.7,81.5],[-65.5,81.5],[-67.8,80.9],[-69.5,80.6],[-71.2,79.8],[-73.2,79.6],[-73.9,79.4],[-76.9,79.3],[-75.5,79.2],[-76.2,79],[-75.4,78.5],[-76.3,78.2],[-77.9,77.9],[-78.4,77.5],[-79.8,77.2],[-79.6,77],[-77.9,77],[-77.9,76.8],[-80.6,76.2],[-83.2,76.5],[-86.1,76.3],[-87.6,76.4],[-89.5,76.5],[-89.6,77],[-87.8,77.2],[-88.3,77.9],[-87.6,78],[-85,77.5],[-86.3,78.2],[-88,78.4],[-87.2,78.8],[-85.4,79],[-85.1,79.3],[-86.5,79.7],[-86.9,80.3],[-84.2,80.2],[-83.4,80.1],[-81.8,80.5],[-84.1,80.6],[-87.6,80.5],[-89.4,80.9],[-90.2,81.3],[-91.4,81.6],[-91.6,81.9],[-90.1,82.1],[-88.9,82.1],[-87,82.3],[-85.5,82.7],[-84.3,82.6],[-83.2,82.3],[-82.4,82.9],[-81.1,83],[-79.3,83.1],[-76.3,83.2],[-75.7,83.1],[-72.8,83.2],[-70.7,83.2],[-68.5,83.1]],[[-27.1,83.5],[-20.8,82.7],[-22.7,82.3],[-26.5,82.3],[-31.9,82.2],[-31.4,82],[-27.9,82.1],[-24.8,81.8],[-22.9,82.1],[-22.1,81.7],[-23.2,81.2],[-20.6,81.5],[-15.8,81.9],[-12.8,81.7],[-12.2,81.3],[-16.3,80.6],[-16.8,80.3],[-20,80.2],[-17.7,80.1],[-18.9,79.4],[-19.7,78.8],[-19.7,77.6],[-18.5,77],[-20,76.9],[-21.7,76.6],[-19.8,76.1],[-19.6,75.2],[-20.7,75.2],[-19.4,74.3],[-21.6,74.2],[-20.4,73.8],[-20.8,73.5],[-22.2,73.3],[-23.6,73.3],[-22.3,72.6],[-22.3,72.2],[-24.3,72.6],[-24.8,72.3],[-23.4,72.1],[-22.1,71.5],[-21.8,70.7],[-23.5,70.5],[-24.3,70.9],[-25.5,71.4],[-25.2,70.8],[-26.4,70.2],[-23.7,70.2],[-22.3,70.1],[-25,69.3],[-27.7,68.5],[-30.7,68.1],[-31.8,68.1],[-32.8,67.7],[-34.2,66.7],[-36.4,66],[-37,65.9],[-38.4,65.7],[-39.8,65.5],[-40.7,64.8],[-40.7,64.1],[-41.2,63.5],[-42.8,62.7],[-42.4,61.9],[-42.9,61.1],[-43.4,60.1],[-44.8,60],[-46.3,60.9],[-48.3,60.9],[-49.2,61.4],[-49.9,62.4],[-51.6,63.6],[-52.1,64.3],[-52.3,65.2],[-53.7,66.1],[-53.3,66.8],[-54,67.2],[-53,68.4],[-51.5,68.7],[-51.1,69.1],[-50.9,69.9],[-52,69.6],[-52.6,69.4],[-53.5,69.3],[-54.7,69.6],[-54.8,70.3],[-54.4,70.8],[-53.4,70.8],[-51.4,70.6],[-53.1,71.2],[-54,71.5],[-55,71.4],[-55.8,71.7],[-54.7,72.6],[-55.3,73],[-56.1,73.7],[-57.3,74.7],[-58.6,75.1],[-58.6,75.5],[-61.3,76.1],[-63.4,76.2],[-66.1,76.1],[-68.5,76.1],[-69.7,76.4],[-71.4,77],[-68.8,77.3],[-66.8,77.4],[-71,77.6],[-73.3,78],[-73.2,78.4],[-69.4,78.9],[-65.7,79.4],[-65.3,79.8],[-68,80.1],[-67.1,80.5],[-63.7,81.2],[-62.2,81.3],[-62.6,81.8],[-60.3,82],[-57.2,82.2],[-54.1,82.2],[-53,81.9],[-50.4,82.4],[-48,82.1],[-46.6,82],[-44.5,81.7],[-46.9,82.2],[-46.8,82.6],[-43.4,83.2],[-39.9,83.2],[-38.6,83.5],[-35.1,83.6],[-27.1,83.5]]]}',
);
