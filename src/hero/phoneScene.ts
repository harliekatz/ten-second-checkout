/**
 * The 3D phone, with a store's checkout open in its browser. It runs in a worker (phone.worker.ts), never on the page's own thread.
 * One world unit is one CSS pixel, measured from the middle of the art area. The green light under it is a picture of its own.
 */
import * as THREE from 'three';
import { FILL, POSE, SCALE, SCREEN, VIEW, fonts, paint, straight } from './checkoutScreen';

const D = Math.PI / 180;
const BEZEL = 11;
const PW = SCREEN.w + BEZEL * 2;
const PH = SCREEN.h + BEZEL * 2;
const OUT = 67;

/** The metal, front to back: how deep it is, how far its edges round over, and how much of that shows from the front. */
const PT = 46;
const SOFT = 14;
const LIP = 5;

type Spot = [x: number, y: number, nx: number, ny: number];

/** A phone's corner eases into its sides instead of meeting them as a plain arc, so a reflection runs around it without a break. Three curves, in units of the radius, measured in from the corner. */
const EASE = [
  [0, 1.528665, 0, 1.088493, 0, 0.868407, 0.074912, 0.631494],
  [0.074912, 0.631494, 0.16906, 0.372824, 0.372824, 0.16906, 0.631494, 0.074912],
  [0.631494, 0.074912, 0.868407, 0, 1.088493, 0, 1.528665, 0],
];

const CORNER: Spot[] = EASE.flatMap(([ax, ay, bx, by, cx, cy, dx, dy], part) =>
  Array.from({ length: part === 2 ? 19 : 18 }, (_, i): Spot => {
    const t = i / 18;
    const u = 1 - t;
    const at = (a: number, b: number, c: number, d: number) =>
      u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
    const to = (a: number, b: number, c: number, d: number) =>
      u * u * (b - a) + 2 * u * t * (c - b) + t * t * (d - c);
    const x = to(ax, bx, cx, dx);
    const y = to(ay, by, cy, dy);
    const l = Math.hypot(x, y);
    return [at(ax, bx, cx, dx), at(ay, by, cy, dy), -y / l, x / l];
  }),
);

/** The outline, counterclockwise from the right side, with the way each point faces. */
const outline = (w: number, h: number, r: number): Spot[] =>
  (
    [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ] as const
  ).flatMap(([sx, sy]) => {
    const side = CORNER.map(([x, y, nx, ny]): Spot => [
      sx * (w / 2 - x * r),
      sy * (h / 2 - y * r),
      sx * Math.abs(nx),
      sy * Math.abs(ny),
    ]);
    return sx * sy > 0 ? side : side.reverse();
  });
/** An outline given depth, with its front and back edges rounded over. Every point keeps its true direction, so light slides over it without facets. */
function loft(ring: Spot[], deep: number, soft: number, lip: number, closed = true, out = 0) {
  const n = 22;
  const half = Array.from({ length: n + 1 }, (_, i) => {
    const a = ((i / n) ** 1.5 * Math.PI) / 2;
    const x = Math.sin(a) / lip;
    const z = Math.cos(a) / soft;
    const l = Math.hypot(x, z);
    return [lip * (1 - Math.sin(a)), deep / 2 - soft * (1 - Math.cos(a)), x / l, z / l];
  });
  const side = [...half, ...half.map(([i, z, x, nz]) => [i, -z, x, -nz]).reverse()];
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const m = side.length;
  for (const [x, y, nx, ny] of ring)
    for (const [i, z, k, nz] of side) {
      const d = out - i;
      pos.push(x + nx * d, y + ny * d, z + nz * out);
      nor.push(nx * k, ny * k, nz);
    }
  for (let i = 0; i < ring.length - (closed ? 0 : 1); i++)
    for (let j = 0; j < m - 1; j++) {
      const p = i * m + j;
      const q = ((i + 1) % ring.length) * m + j;
      idx.push(p, p + 1, q, q, p + 1, q + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

const pane = (w: number, h: number, r: number) => {
  const g = new THREE.ShapeGeometry(
    new THREE.Shape(outline(w, h, r).map(([x, y]) => new THREE.Vector2(x, y))),
  );
  const p = g.attributes.position;
  const u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
};

/**
 * A dark studio, drawn on the graphics card. A broad softbox lights the side that shows, brightest near the top. A narrow one puts a line of light where the side turns to the front, and another picks out the far edge.
 * One hangs overhead, and green comes up off the floor.
 */
function studio(r: THREE.WebGLRenderer) {
  const rt = new THREE.WebGLRenderTarget(1024, 512, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
  });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const was = r.toneMapping;
  const m = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader:
      'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 v; const float D = 57.29578;
    float box(float a, float at, float wide, float edge) { return 1. - smoothstep(wide - edge, wide + edge, abs(a - at)); }
    void main() { float a = (v.x - .5) * 360., b = (v.y - .5) * 3.14159265, y = sin(b), back = a < -90. ? a + 360. : a;
      float side = box(a, -34., 26., 24.) * (.1 + 1.5 * smoothstep(-.13, .17, y)) * (1. - .55 * smoothstep(.3, .7, y));
      float line = box(a, 22., 12., 8.) * (.9 + 4.6 * smoothstep(-.22, .2, y)), far = box(back, 200., 13., 10.) * (.35 + 1.9 * smoothstep(-.2, .3, y)), top = smoothstep(.72, .97, y) * 2.4, low = smoothstep(.1, .62, -y);
      gl_FragColor = vec4(vec3(.022 + side + line + far + top) + vec3(0., 1., .52) * low * .62, 1.); }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
  quad.frustumCulled = false;
  r.toneMapping = THREE.NoToneMapping;
  r.setRenderTarget(rt);
  r.render(quad, cam);
  r.setRenderTarget(null);
  r.toneMapping = was;
  quad.geometry.dispose();
  m.dispose();
  rt.texture.mapping = THREE.EquirectangularReflectionMapping;
  return rt;
}

/** Real graphics hardware only. It throws without it. */
export async function createPhone(canvas: OffscreenCanvas, set: FontFaceSet) {
  const r = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    failIfMajorPerformanceCaveat: true,
  });
  r.setClearAlpha(0);
  r.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(VIEW, 1, 10, 12000);
  const pm = new THREE.PMREMGenerator(r);
  const room = studio(r);
  const env = (scene.environment = pm.fromEquirectangular(room.texture).texture);
  room.dispose();
  pm.dispose();
  const paper = new OffscreenCanvas(SCREEN.w * SCALE, SCREEN.tall * SCALE);
  const ink = paper.getContext('2d', { alpha: false }) as unknown as CanvasRenderingContext2D;
  const [pic] = await Promise.all([
    fetch('/hero/screen.webp')
      .then((x) => x.blob())
      .then((x) => createImageBitmap(x)),
    fonts(set),
  ]);
  const base = new THREE.Texture(pic);
  const part = new THREE.CanvasTexture(paper);
  // A picture that arrives this way is upside down, and browsers differ on turning it over while it loads.
  base.flipY = false;
  base.repeat.y = -1;
  base.offset.y = 1;
  base.needsUpdate = true;
  for (const t of [base, part]) {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
  }
  r.initTexture(base);

  const body = new THREE.Group();
  scene.add(body);
  const put = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    body.add(o);
    return o;
  };
  // Titanium: brighter than steel would be here, and a little rough, so it glows along its length and doesn't mirror the room. The antenna lines are the same shape, a shade darker.
  const metal = new THREE.MeshStandardMaterial({
    color: '#a9aca8',
    metalness: 1,
    roughness: 0.27,
    envMap: env,
  });
  const seam = new THREE.MeshStandardMaterial({
    color: '#5b605d',
    metalness: 0.55,
    roughness: 0.5,
    envMap: env,
    envMapIntensity: 0.8,
  });
  const gap = new THREE.MeshBasicMaterial({ color: '#080a09', toneMapped: false });
  put(loft(outline(PW, PH, OUT), PT, SOFT, LIP), metal);
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      const at = y * (PH / 2 - 122);
      const ends: Spot[] = [
        [(x * PW) / 2, at - 2.2, x, 0],
        [(x * PW) / 2, at + 2.2, x, 0],
      ];
      put(loft(x > 0 ? ends : ends.reverse(), PT, SOFT, LIP, false, 0.15), seam);
    }
  // Each button stands in a dark slot, with its own rounded edges.
  for (const [x, y, l] of [
    [-1, 196, 36],
    [-1, 122, 64],
    [-1, 40, 64],
    [1, 96, 104],
  ] as const) {
    const ring = (w: number, h: number) => outline(w, h, w / 3.1);
    const stand = (g: THREE.BufferGeometry) => g.rotateY((x * Math.PI) / 2);
    put(stand(pane(16, l + 4, 7.4 / 1.53)), gap, x * (PW / 2 + 0.2), y);
    put(stand(loft(ring(12.5, l), 5, 2.4, 2.2)), metal, x * (PW / 2 + 0.6), y);
    put(stand(pane(8.2, l - 4.3, 2.6)), metal, x * (PW / 2 + 3.09), y);
  }

  // Black glass to the metal, the screen, and the strip of it that changes.
  const z = PT / 2;
  const flat = (color: string) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  /** A screen is seen smaller than it's drawn. Leaning toward the finer copy keeps small letters crisp. */
  const lit = (map: THREE.Texture) => {
    const m = new THREE.MeshBasicMaterial({ map, toneMapped: false });
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor *= texture2D( map, vMapUv, -0.7 );',
      );
    };
    return m;
  };
  const inner = (d: number) => pane(PW - d * 2, PH - d * 2, OUT - d);
  put(inner(LIP - 0.4), flat('#020303'), 0, 0, z - 0.1);
  put(inner(LIP + 0.9), flat('#070908'), 0, 0, z + 0.4);
  put(pane(SCREEN.w, SCREEN.h, OUT - BEZEL), lit(base), 0, 0, z + 1);
  put(
    new THREE.PlaneGeometry(SCREEN.w, SCREEN.tall),
    lit(part),
    0,
    SCREEN.h / 2 - SCREEN.top - SCREEN.tall / 2,
    z + 1.6,
  );
  // The camera: a black pill, and a lens with a glint in it.
  const up = SCREEN.h / 2 - 29;
  const dot = (d: number, color: string, x: number, y: number, k: number) =>
    put(new THREE.CircleGeometry(d, 48), flat(color), x, y, z + k);
  const pill = new THREE.Shape();
  pill.absarc(42, 0, 17, -Math.PI / 2, Math.PI / 2, false);
  pill.absarc(-42, 0, 17, Math.PI / 2, Math.PI * 1.5, false);
  put(new THREE.ShapeGeometry(pill, 40), flat('#000000'), 0, up, z + 2.2);
  dot(8.4, '#0b0f12', 41, up, 2.6);
  dot(6, '#0d1822', 41, up, 2.8);
  dot(3.2, '#142a3f', 41, up, 3);
  dot(1.1, '#6f8fae', 39.2, up + 2.2, 3.2);
  // A tall window reflected in the glass. It's worked out from where each point looks, so it slides across when the phone turns. The window stands where its light falls corner to corner at POSE, so turn the phone and it has to move too.
  put(
    inner(LIP + 0.9),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
      vertexShader:
        'varying vec3 at, n; void main() { vec4 w = modelMatrix * vec4(position, 1.); at = w.xyz; n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 at, n; void main() { vec3 d = normalize(at - cameraPosition), q = reflect(d, normalize(n)); float k = dot(q, vec3(.437, .477, .976)) - .094;
      float pane = smoothstep(0., .004, k) * (1. - .75 * smoothstep(0., .11, k)), rim = pow(1. - max(0., dot(-d, normalize(n))), 3.); gl_FragColor = vec4(vec3(.93, 1., .97) * (pane * .055 + rim * .2), 1.); }`,
    }),
    0,
    0,
    z + 3.6,
  );

  let dist = 1;
  let tall = 1;
  /** `h` is how tall the phone should be. */
  function resize(W: number, H: number, dpr: number, h: number) {
    tall = h;
    r.setPixelRatio(dpr);
    r.setSize(W, H, false);
    dist = cam.position.z = h / FILL / 2 / Math.tan((cam.fov / 2) * D);
    const n = cam.near / dist;
    cam.projectionMatrix.makePerspective(
      (-W / 2) * n,
      (W / 2) * n,
      (H / 2) * n,
      (-H / 2) * n,
      cam.near,
      cam.far,
    );
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  let drawn = -1;
  const e = new THREE.Euler();
  /** `t` is seconds into the checkout. `time` is how long it has been drifting, and `px`, `py` are where the mouse is, from -1 to 1. With none of those it stands exactly as it does in the picture. */
  function frame(t: number, time = 0, px = 0, py = 0) {
    if (t !== drawn) {
      drawn = t;
      paint(ink, t, straight(SCALE));
      part.needsUpdate = true;
    }
    body.scale.setScalar(tall / PH);
    body.position.set(px * 3, Math.sin(time * 0.6) * tall * 0.003 - py * 2, 0);
    body.quaternion.setFromEuler(
      e.set(
        (POSE.pitch + Math.sin(time * 0.45) * 0.25 + py * 1.1) * D,
        (POSE.yaw + Math.sin(time * 0.38) * 0.4 + px * 2.4) * D,
        (POSE.roll + Math.sin(time * 0.5) * 0.12) * D,
        'YXZ',
      ),
    );
    r.render(scene, cam);
  }
  await r.compileAsync(scene, cam);
  return { frame, resize };
}
