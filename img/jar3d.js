// The Sabr Space: real-time 3D Qur'an Reminder Jar (three.js)
// Rolls in on load, drag to turn it any way, scroll to open the lid and lift a slip.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const host = document.getElementById('jar3d');
const sec = document.querySelector('.seq');
const fb = document.getElementById('seqfb');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
} catch (e) { renderer = null; }
if (!renderer || !renderer.getContext()) { if (host) host.remove(); throw new Error('no webgl'); }

renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
{ const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d');
  const r = g.createRadialGradient(290, 180, 20, 420, 380, 900); r.addColorStop(0, '#FFFBF3'); r.addColorStop(0.45, '#F8EEDF'); r.addColorStop(1, '#EBDCC6');
  g.fillStyle = r; g.fillRect(0, 0, 1024, 1024);
  const bg = new THREE.CanvasTexture(c); bg.colorSpace = THREE.SRGBColorSpace; scene.background = bg; }
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(28, 1, 1, 400);
const CAM = new THREE.Vector3(0, 9, 44);
camera.position.copy(CAM);
camera.lookAt(0, 5.2, 0);

// lights
const key = new THREE.DirectionalLight(0xfff1dc, 2.4);
key.position.set(-14, 26, 16);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -18; key.shadow.camera.right = 18; key.shadow.camera.top = 18; key.shadow.camera.bottom = -18;
key.shadow.radius = 6; key.shadow.bias = -0.0004;
scene.add(key);
const fill = new THREE.DirectionalLight(0xffe2c4, 0.6); fill.position.set(16, 8, 10); scene.add(fill);
scene.add(new THREE.HemisphereLight(0xfff6e5, 0xd9c4a8, 0.55));

// floor (shadow catcher)
const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.16 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
// soft contact shadow
const cs = document.createElement('canvas'); cs.width = cs.height = 256;
{ const g = cs.getContext('2d'); const r = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  r.addColorStop(0, 'rgba(62,42,53,.42)'); r.addColorStop(.55, 'rgba(62,42,53,.12)'); r.addColorStop(1, 'rgba(62,42,53,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); }
const contact = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cs), transparent: true, depthWrite: false }));
contact.rotation.x = -Math.PI / 2; contact.position.y = 0.02; scene.add(contact);

const tl = new THREE.TextureLoader();
const aniso = renderer.capabilities.getMaxAnisotropy();
const tex = (u) => { const t = tl.load(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };

// ---------- the jar ----------
const F = 7.0;               // across flats (cm)
const RC = F / Math.sqrt(3); // corner radius of the hexagon
const BODY = 8.6;            // body height
const CR = 0.55;             // rounded corner radius
function roundedHex(r, cr) {
  const s = new THREE.Shape();
  const pts = [];
  for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
  for (let i = 0; i < 6; i++) {
    const p = pts[i], prev = pts[(i + 5) % 6], next = pts[(i + 1) % 6];
    const a = prev.clone().sub(p).normalize().multiplyScalar(cr).add(p);
    const b = next.clone().sub(p).normalize().multiplyScalar(cr).add(p);
    if (i === 0) s.moveTo(a.x, a.y); else s.lineTo(a.x, a.y);
    s.quadraticCurveTo(p.x, p.y, b.x, b.y);
  }
  s.closePath();
  return s;
}
const jar = new THREE.Group();       // origin at the base centre
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0xf4fbf8, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide,
  clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6, specularIntensity: 1, ior: 1.5, reflectivity: 0.6,
});
const bodyGeo = new THREE.ExtrudeGeometry(roundedHex(RC, CR), { depth: BODY - 0.6, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.28, bevelSegments: 5, curveSegments: 10 });
bodyGeo.rotateX(-Math.PI / 2); bodyGeo.translate(0, 0.3, 0);
const body = new THREE.Mesh(bodyGeo, glassMat); body.renderOrder = 5; jar.add(body);
// neck
const neck = new THREE.Mesh(new THREE.CylinderGeometry(2.95, 3.05, 0.9, 64, 1, true), glassMat);
neck.position.y = BODY + 0.35; neck.renderOrder = 5; jar.add(neck);

// slips inside (instanced, colour-coded like the real jar)
const COLS = [0x5BB0F2, 0xC7392D, 0x88BF1C, 0xC6DBA2, 0x6E44D6, 0xF7D96B];
const slipGeo = new THREE.BoxGeometry(0.92, 1, 0.06);
const slipMat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0 });
const NPER = 9, inst = new THREE.InstancedMesh(slipGeo, slipMat, COLS.length * NPER);
inst.castShadow = true;
{
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), sc = new THREE.Vector3();
  let k = 0; const rnd = (a) => (Math.sin(k * 12.9898 + a * 78.233) * 43758.5453) % 1;
  const inner = F / 2 - 0.45;
  for (let c = 0; c < COLS.length; c++) {
    for (let j = 0; j < NPER; j++, k++) {
      const x = -inner + 0.55 + (c + 0.5) * (2 * inner - 1.1) / COLS.length + rnd(1) * 0.12;
      const z = -inner + 0.7 + j * (2 * inner - 1.4) / (NPER - 1);
      const h = 6.0 + rnd(2) * 0.9;
      e.set(rnd(3) * 0.06, rnd(4) * 0.12, rnd(5) * 0.08);
      q.setFromEuler(e); pos.set(x, 0.45 + h / 2, z * 0.92); sc.set(1, h, 1);
      m.compose(pos, q, sc); inst.setMatrixAt(k, m); inst.setColorAt(k, new THREE.Color(COLS[c]));
    }
  }
}
jar.add(inst);

// label band, wrapped on the rounded hexagon (real artwork, HD)
function labelBand(width, height, yMid) {
  const off = (0.28 + 0.07) / Math.cos(Math.PI / 6);   // clear of the bevelled glass on the flat faces
  const shape = roundedHex(RC + off, CR + off * 0.9);
  const pts = shape.getSpacedPoints(720);
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  // the front point is at shape angle -90deg (world +z)
  let fi = 0, best = 1e9; pts.forEach((p, i) => { const d = Math.abs(Math.atan2(p.y, p.x) + Math.PI / 2) + Math.abs(p.x) * 0.01; if (d < best) { best = d; fi = i; } });
  const L = len[len.length - 1], s0 = len[fi] - width / 2;
  const pos = [], uv = [], nor = [], idx = [];
  const N = 240;
  for (let i = 0; i <= N; i++) {
    let s = s0 + width * i / N; s = ((s % L) + L) % L;
    let j = 1; while (j < len.length - 1 && len[j] < s) j++;
    const a = pts[j - 1], b = pts[j], f = (s - len[j - 1]) / Math.max(1e-6, len[j] - len[j - 1]);
    const p = a.clone().lerp(b, f), t = b.clone().sub(a).normalize();
    const n = new THREE.Vector2(t.y, -t.x);           // outward for a CCW shape
    for (const yy of [yMid - height / 2, yMid + height / 2]) {
      pos.push(p.x, yy, -p.y); nor.push(n.x, 0, -n.y); uv.push(i / N, yy > yMid ? 1 : 0);
    }
    if (i < N) { const o = i * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  // make sure the text reads left to right from the front
  const p0 = pos[0], pN = pos[(N) * 6];
  if (p0 > pN) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); }
  return g;
}
const stripTex = tex('img/jar_strip.jpg');
const labelMat = new THREE.MeshStandardMaterial({ map: stripTex, roughness: 0.62, metalness: 0, side: THREE.FrontSide, color: 0xffffff, toneMapped: false });
const label = new THREE.Mesh(labelBand(10.0, 2.5, 2.25), labelMat);
label.renderOrder = 2; label.castShadow = true; jar.add(label);

// gold screw lid with the plum logo cap
const lid = new THREE.Group();
const kn = document.createElement('canvas'); kn.width = 1024; kn.height = 8;
{ const g = kn.getContext('2d'); for (let x = 0; x < 1024; x++) { const v = 128 + 127 * Math.sin(x / 1024 * Math.PI * 2 * 90); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, 8); } }
const knurl = new THREE.CanvasTexture(kn); knurl.wrapS = THREE.RepeatWrapping;
const gold = new THREE.MeshStandardMaterial({ color: 0xd9b25c, metalness: 1, roughness: 0.22, bumpMap: knurl, bumpScale: 0.6, envMapIntensity: 1.3 });
const goldTop = new THREE.MeshStandardMaterial({ color: 0xd9b25c, metalness: 1, roughness: 0.18, envMapIntensity: 1.3 });
const lidH = 1.55, lidR = 3.32;
const side = new THREE.Mesh(new THREE.CylinderGeometry(lidR, lidR, lidH, 128, 1, true), gold); side.castShadow = true; lid.add(side);
const rim = new THREE.Mesh(new THREE.TorusGeometry(lidR - 0.06, 0.12, 16, 128), goldTop); rim.rotation.x = Math.PI / 2; rim.position.y = lidH / 2; lid.add(rim);
const top = new THREE.Mesh(new THREE.CircleGeometry(lidR - 0.05, 96), goldTop); top.rotation.x = -Math.PI / 2; top.position.y = lidH / 2 + 0.01; lid.add(top);
const capTex = tex('img/jar_cap.png');
const cap = new THREE.Mesh(new THREE.CircleGeometry(2.85, 96), new THREE.MeshStandardMaterial({ map: capTex, roughness: 0.45, transparent: true }));
cap.rotation.x = -Math.PI / 2; cap.rotation.z = Math.PI; cap.position.y = lidH / 2 + 0.03; lid.add(cap);
const under = new THREE.Mesh(new THREE.CircleGeometry(lidR, 64), new THREE.MeshStandardMaterial({ color: 0xcfa955, metalness: 1, roughness: 0.35 }));
under.rotation.x = Math.PI / 2; under.position.y = -lidH / 2; lid.add(under);
const LID_Y = BODY + 0.95 + lidH / 2 - 0.25;
lid.position.y = LID_Y; jar.add(lid);

// the slip that comes out: an accordion-folded paper with the verse printed into its texture
const SW = 4.2, SH = 6.6, NP = 4, PW = SW / NP;      // unfolded size (cm), panels
function paperCanvas(w, h, withText) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  // warm yellow paper with fibres
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#F7D257'); gr.addColorStop(1, '#EFC544');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * w, y = rnd() * h, l = 4 + rnd() * 14, a = rnd() * Math.PI;
    g.strokeStyle = rnd() < 0.5 ? 'rgba(120,80,20,0.06)' : 'rgba(255,250,220,0.10)'; g.lineWidth = 1 + rnd();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 10; d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.8; }
  g.putImageData(img, 0, 0);
  // fold creases
  for (let k = 1; k < NP; k++) {
    const x = (k / NP) * w;
    const cg = g.createLinearGradient(x - 10, 0, x + 10, 0);
    cg.addColorStop(0, 'rgba(90,60,20,0)'); cg.addColorStop(0.48, 'rgba(90,60,20,0.16)'); cg.addColorStop(0.52, 'rgba(255,248,215,0.25)'); cg.addColorStop(1, 'rgba(255,248,215,0)');
    g.fillStyle = cg; g.fillRect(x - 10, 0, 20, h);
  }
  if (!withText) return c;
  // ink on its own layer, broken up so it reads as printed into the paper
  const ink = document.createElement('canvas'); ink.width = w; ink.height = h; const t = ink.getContext('2d');
  t.fillStyle = '#2E1C25'; t.textAlign = 'center'; t.textBaseline = 'alphabetic';
  t.font = '700 104px Caveat'; t.globalAlpha = 0.9; t.fillText('for the heavy days', w / 2, h * 0.15); t.globalAlpha = 1;
  // sparkle
  t.save(); t.translate(w / 2, h * 0.215); t.fillStyle = '#D2693F'; t.beginPath();
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; t.quadraticCurveTo(Math.cos(a + Math.PI / 4) * 4, Math.sin(a + Math.PI / 4) * 4, Math.cos(a + Math.PI / 2) * 18, Math.sin(a + Math.PI / 2) * 18); }
  t.fill(); t.restore(); t.fillStyle = '#2E1C25';
  t.direction = 'rtl'; t.font = '400 150px "Amiri Quran"'; t.fillText('فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا', w / 2, h * 0.40); t.direction = 'ltr';
  t.font = 'italic 700 104px "Cormorant Garamond"';
  const words = '“So, surely with hardship comes ease.”'.split(' '); const lines = []; let cur = '';
  for (const wd of words) { const tryL = cur ? cur + ' ' + wd : wd; if (t.measureText(tryL).width > w * 0.84) { lines.push(cur); cur = wd; } else cur = tryL; }
  lines.push(cur);
  lines.forEach((l, i) => t.fillText(l, w / 2, h * 0.56 + i * 118));
  t.font = '700 36px Manrope'; t.globalAlpha = 0.85;
  const ref = 'ASH-SHARH 94:5  ·  THE CLEAR QURAN'; let x0 = w / 2 - (ref.length * 27.5) / 2;
  t.textAlign = 'left'; for (const ch of ref) { t.fillText(ch, x0, h * 0.86); x0 += t.measureText(ch).width + 5; }
  t.textAlign = 'center'; t.font = 'italic 700 52px "Cormorant Garamond"'; t.globalAlpha = 0.65; t.fillText('the sabr space', w / 2, h * 0.935); t.globalAlpha = 1;
  // break the ink up slightly (paper tooth)
  t.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 14000; i++) { t.fillStyle = `rgba(0,0,0,${0.04 + rnd() * 0.12})`; t.fillRect(rnd() * w, rnd() * h, 1.2 + rnd() * 1.6, 1.2 + rnd() * 1.6); }
  t.globalCompositeOperation = 'source-over';
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 1; g.drawImage(ink, 0, 0); g.drawImage(ink, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  return c;
}
const slipG = new THREE.Group(); slipG.visible = false; scene.add(slipG);
const paperBump = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 800; const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 800); for (let i = 0; i < 30000; i++) { const v = 100 + Math.random() * 60; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * 512, Math.random() * 800, 1, 1 + Math.random() * 3); }
  const t = new THREE.CanvasTexture(c); return t; })();
let frontTex = null;
const frontMat = new THREE.MeshStandardMaterial({ color: 0xf2eadb, roughness: 0.86, metalness: 0, bumpMap: paperBump, bumpScale: 0.35, transparent: true });
const backTex = new THREE.CanvasTexture(paperCanvas(512, 800, false)); backTex.colorSpace = THREE.SRGBColorSpace;
const backMat = new THREE.MeshStandardMaterial({ map: backTex, color: 0xe9dfca, roughness: 0.86, metalness: 0, bumpMap: paperBump, bumpScale: 0.35, transparent: true });
const hinges = [];
{
  let parent = slipG;
  for (let i = 0; i < NP; i++) {
    const hinge = new THREE.Group();
    if (i > 0) hinge.position.x = PW;           // at the right edge of the previous panel
    parent.add(hinge); hinges.push(hinge);
    const fg = new THREE.PlaneGeometry(PW, SH); fg.translate(PW / 2, 0, 0);
    const uv = fg.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / NP);
    const front = new THREE.Mesh(fg, frontMat); front.castShadow = true; hinge.add(front);
    const bg = fg.clone(); bg.rotateY(Math.PI); bg.translate(PW, 0, -0.002);
    const back = new THREE.Mesh(bg, backMat); back.castShadow = true; hinge.add(back);
    parent = hinge;
  }
}
async function makeFront() {
  try { await Promise.all(['700 104px Caveat', '400 150px "Amiri Quran"', 'italic 700 104px "Cormorant Garamond"', '700 36px Manrope'].map(f => document.fonts.load(f, f.includes('Amiri') ? 'فَإِنَّ' : 'Ag'))); } catch (e) {}
  frontTex = new THREE.CanvasTexture(paperCanvas(1280, 2010, true)); frontTex.colorSpace = THREE.SRGBColorSpace; frontTex.anisotropy = aniso;
  frontMat.map = frontTex; frontMat.needsUpdate = true;
  document.body.classList.add('slip3d');
}
makeFront();
function foldSlip(open) {             // open: 0 folded flat stack, 1 fully open
  const th = (1 - open) * (Math.PI * 0.96);
  for (let i = 1; i < NP; i++) hinges[i].rotation.y = (i % 2 ? -1 : 1) * th;
  // keep it centred: width of the zig-zag projected on x
  const w = PW + (NP - 1) * PW * Math.cos(th);
  return w;
}

const root = new THREE.Group(); root.add(jar); scene.add(root);
jar.traverse(o => { if (o.isMesh && o.material !== glassMat) o.castShadow = true; });

// ---------- motion ----------
const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const easeOut = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const backOut = (x) => { x = Math.min(1, Math.max(0, x)); const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const qRoll = new THREE.Quaternion(), qTmp = new THREE.Quaternion(), qUser = new THREE.Quaternion(), qVel = new THREE.Vector2();
const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1);
let t0 = performance.now(), lastUser = -1e9, dragging = false, px = 0, py = 0;
const HALF = (BODY + 2.4) / 2;           // half the jar height (centre when lying)

function scrollP() {
  if (!sec) return 0;
  const r = sec.getBoundingClientRect(), tot = sec.offsetHeight - innerHeight;
  return Math.min(1, Math.max(0, -r.top / Math.max(1, tot)));
}

function pose(time, p) {
  // intro roll (time based), then scroll choreography
  const it = Math.min(1, time / 2.6);
  const roll = easeOut(seg(it, 0, 0.78));
  const tip = backOut(seg(it, 0.72, 1));
  const x0 = -2 * Math.PI * RC * 1.15, x = x0 * (1 - roll);
  const phi = -x / (RC * 1.15);                       // rolls without slipping
  // lying pose: lid toward the camera, spinning like a wheel
  qRoll.setFromAxisAngle(AX, Math.PI / 2);
  qTmp.setFromAxisAngle(AZ, phi); qRoll.premultiply(qTmp);
  const up = new THREE.Quaternion();                    // standing
  // scroll: one full turn to show every side
  const turn = ease(seg(p, 0.02, 0.26)) * Math.PI * 2;
  const idle = Math.sin(time * 0.6) * 0.18 * (1 - seg(p, 0, 0.05));
  up.setFromAxisAngle(AY, turn + idle - 0.18);
  const q = qRoll.clone().slerp(up, tip);
  jar.quaternion.copy(q);
  // position: centre height while lying vs standing
  const lyingY = RC * 0.98, bob = Math.abs(Math.sin(phi * 3)) * (RC - F / 2) * (1 - roll);
  const yLie = lyingY + bob, yStand = 0;
  // lying: the jar's base sits behind its centre, so shift it back by half its height
  const lieShift = new THREE.Vector3(0, -HALF, 0).applyQuaternion(qRoll);
  const basePos = new THREE.Vector3(x, yLie, 0).add(lieShift);
  root.position.copy(basePos.lerp(new THREE.Vector3(0, yStand, 0), tip));
  // scroll stages
  const lidK = seg(p, 0.28, 0.48), lidUp = ease(seg(lidK, 0, 0.45)), lidAway = ease(seg(lidK, 0.4, 1));
  lid.rotation.set(0, -lidUp * Math.PI * 3, 0);
  const lidX = 9.5 * Math.min(1, camera.aspect / 1.3);
  lid.position.set(lidAway * lidX, LID_Y + lidUp * 1.4 + Math.sin(lidAway * Math.PI) * 3.5 - lidAway * (LID_Y + 1.4 - lidH / 2), lidAway * 1.5);
  lid.rotation.x = Math.sin(lidAway * Math.PI) * -0.35; lid.rotation.z = Math.sin(lidAway * Math.PI) * -0.4;
  // jar steps back for the message and the headline
  const back = ease(seg(p, 0.5, 0.7)), fin = ease(seg(p, 0.84, 1));
  root.position.x += -back * 0 - fin * 0;
  root.position.z += -back * 6 - fin * 4;
  contact.position.set(root.position.x, 0.02, root.position.z);
  contact.material.opacity = 0.35 + 0.65 * tip;
  return q;
}


const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function updateCamera(time, p) {
  const k = ease(seg(p, 0.27, 0.5)), back = ease(seg(p, 0.86, 1));
  const pos = V3(0, 8, 35).lerp(V3(0, 27, 16), k).lerp(V3(0, 13, 34), back * 0.85);
  pos.x += Math.sin(time * 0.25) * 0.4;
  const look = V3(0, 5.4, 0).lerp(V3(0, 7.0, 0), k).lerp(V3(0, 6.0, 0), back * 0.85);
  camera.position.copy(pos); camera.lookAt(look); camera.updateMatrixWorld();
}
const qA = new THREE.Quaternion(), eA = new THREE.Euler();
function updateSlip(p) {
  const sk = seg(p, 0.46, 0.94);
  slipG.visible = sk > 0 && sk < 1 && !!frontTex;
  if (!slipG.visible) return;
  const rise = ease(seg(sk, 0, 0.2)), come = ease(seg(sk, 0.16, 0.42)), open = ease(seg(sk, 0.36, 0.62)), leave = ease(seg(sk, 0.86, 1));
  const w = foldSlip(open);
  root.updateMatrixWorld(true);
  const start = V3(0.2, BODY + 0.4, 0.3).applyMatrix4(jar.matrixWorld).add(V3(0, rise * 5.5, 0));
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
  const upv = V3(0, 1, 0).applyQuaternion(camera.quaternion);
  const target = camera.position.clone().addScaledVector(fwd, 19).addScaledVector(upv, -0.5);
  const pos = start.lerp(target, come);
  pos.addScaledVector(fwd, -leave * 0).add(V3(0, leave * 7, 0));
  // orientation: upright as it leaves the jar, then turned to face her
  eA.set(-0.15, 0.5, 0.06); qA.setFromEuler(eA);
  slipG.quaternion.copy(qA).slerp(camera.quaternion, come);
  const sc = 0.55 + come * 0.45; slipG.scale.setScalar(sc);
  // centre the zig-zag on its local x axis
  const lx = V3(1, 0, 0).applyQuaternion(slipG.quaternion);
  slipG.position.copy(pos).addScaledVector(lx, -w * sc / 2);
  frontMat.opacity = backMat.opacity = 1 - leave;
}

// drag to turn (any direction), with inertia, then it settles back upright
const el = renderer.domElement;
el.style.touchAction = 'pan-y';
el.addEventListener('pointerdown', (e) => { dragging = true; px = e.clientX; py = e.clientY; el.setPointerCapture(e.pointerId); el.classList.add('grab'); });
el.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - px, dy = e.pointerType === 'touch' ? 0 : e.clientY - py; px = e.clientX; py = e.clientY;
  qVel.set(dx * 0.008, dy * 0.008); applyUser(qVel.x, qVel.y); lastUser = performance.now();
});
const up = () => { dragging = false; el.classList.remove('grab'); lastUser = performance.now(); };
el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
function applyUser(ax, ay) {
  qTmp.setFromAxisAngle(AY, ax); qUser.premultiply(qTmp);
  qTmp.setFromAxisAngle(AX, ay); qUser.premultiply(qTmp);
}

function size() {
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 40 : 28; camera.updateProjectionMatrix();
}
addEventListener('resize', size); size();

let visible = true;
new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(host);
const ready = () => { host.classList.add('on'); if (fb) fb.style.opacity = 0; window.__jarReady = true; };
let frames = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (!visible) return;
  const time = (now - t0) / 1000, p = scrollP();
  updateCamera(time, p);
  pose(time, p);
  // inertia + return to the scripted pose
  if (!dragging) {
    qVel.multiplyScalar(0.92); if (qVel.lengthSq() > 1e-7) applyUser(qVel.x, qVel.y);
    if (now - lastUser > 2200) qUser.slerp(new THREE.Quaternion(), 0.045);
  }
  jar.quaternion.premultiply(qUser);
  updateSlip(p);
  renderer.render(scene, camera);
  if (++frames === 3) ready();
}
requestAnimationFrame(loop);
window.__jar = { scene, camera, renderer, pose, jar, lid, slipG };
