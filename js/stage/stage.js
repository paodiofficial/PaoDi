// ฉาก 3D: กล้อง แสง ป้ายกำกับ และการเคลื่อนไหว  รับข้อมูลขั้นตอนจาก ui.js ผ่านเหตุการณ์ paodi-scene
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createBreadboard } from './breadboard.js';
import { createDevice } from './device.js';

const $ = id => document.getElementById(id), el = $('stage'), tagBox = $('tags');
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
el.prepend(renderer.domElement);

const world = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 400), ctl = new OrbitControls(cam, renderer.domElement);
Object.assign(ctl, { enableDamping: false, minDistance: 10, maxDistance: 160, maxPolarAngle: 1.5 });
const pmrem = new THREE.PMREMGenerator(renderer);
world.environment = pmrem.fromScene(new RoomEnvironment(renderer), .04).texture; pmrem.dispose();
const sun = new THREE.DirectionalLight(0xfff4e6, 2.3); sun.position.set(-16, 38, 20); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0005; sun.shadow.normalBias = .05;
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, far: 100 });
world.add(sun);

// แผ่นรองตัด
const floor = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.ShadowMaterial({ opacity: .34 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -3.4; floor.receiveShadow = true; world.add(floor);
const lines = []; for (let i = -64; i <= 64; i += 4) lines.push(i, -3.39, -64, i, -3.39, 64, -64, -3.39, i, 64, -3.39, i);
const grid = new THREE.BufferGeometry(); grid.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
world.add(new THREE.LineSegments(grid, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .12 })));

let queued = false, scene = null;
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
const models = { board: createBreadboard(), case: createDevice(() => { if (scene) tone(models.case.root); ask(); }) };
for (const m of Object.values(models)) { m.live = {}; m.sig = ''; world.add(m.root); }
models.case.root.addEventListener('stlerror', () => { $('note').hidden = false; $('note').textContent = 'โหลดไฟล์เคสไม่สำเร็จ ลองรีเฟรชหน้านี้'; });

const SLIDE = /^(usb|phone)$/;                                     // ชิ้นที่เลื่อนเข้าจากด้านข้าง
let tags = [], flight = null, drop = null, swing = null, open = 0, key = '', home = null;

const place = ([az, elv, dist, x, z, y = -.5]) => {
  const a = az * Math.PI / 180, e = elv * Math.PI / 180, d = dist * Math.max(1, 1.28 / cam.aspect), t = new THREE.Vector3(x, y, z);
  return { t, p: new THREE.Vector3(Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d).add(t) };
};
const fly = (view, jump) => {
  const n = place(view);
  if (jump || still) { cam.position.copy(n.p); ctl.target.copy(n.t); flight = null; }
  else flight = { s: performance.now(), p0: cam.position.clone(), t0: ctl.target.clone(), ...n };
  ask();
};
const viewOf = s => {
  let v = s.view;
  if (s.focus) { const [a, b] = s.focus.map(h => models.board.tagAt(h, s)); v = [-26, 54, 34 + a.distanceTo(b) * 1.6, (a.x + b.x) / 2, (a.z + b.z) / 2]; }
  if (s.mode === 'case' && s.explode) { v = [...v]; v[2] *= 1 + s.explode * .5; v[5] = -.5 + s.explode * 7.5; }
  return v;
};
const ease = (start, ms) => { const k = Math.min(1, (performance.now() - start) / ms); return [1 - (1 - k) ** 3, k < 1]; };
const full = o => o.userData.tube?.geometry.setDrawRange(0, Infinity);
const rest = o => { o.position.y = (o.userData.y0 ?? 0) + (o.userData.lift || 0); };

const v = new THREE.Vector3();
const layoutTags = () => {
  const w = el.clientWidth, h = el.clientHeight, used = [], lo = w < 900 && innerWidth < 900 && !$('look').hidden ? 58 : 6;   // เว้นที่ให้แถบแยกชิ้นบนจอเล็ก
  for (const t of tags) {
    v.copy(t.at()).project(cam);
    let x = (v.x + 1) / 2 * w - t.w / 2, y = (1 - v.y) / 2 * h - t.h - 6;
    x = Math.max(6, Math.min(w - t.w - 6, x)); y = Math.max(lo, Math.min(h - t.h - 60, y));
    for (let i = 0, down = false; i < 12; i++) {
      const hit = used.find(u => x < u.x + u.w + 4 && x + t.w + 4 > u.x && y < u.y + u.h + 3 && y + t.h + 3 > u.y);
      if (!hit) break;
      if (!down && hit.y - t.h - 4 < lo) down = true;
      y = down ? hit.y + hit.h + 4 : hit.y - t.h - 4;
    }
    used.push({ x, y, w: t.w, h: t.h }); t.e.style.transform = `translate(${x}px,${y}px)`;
  }
};
const frame = () => {
  queued = false;
  if (flight) { const [e, more] = ease(flight.s, 750); cam.position.lerpVectors(flight.p0, flight.p, e); ctl.target.lerpVectors(flight.t0, flight.t, e); if (more) ask(); else flight = null; }
  if (drop) {
    const [e, more] = ease(drop.s, 950);
    for (const o of drop.o) {
      if (o.userData.tube) { const g = o.userData.tube.geometry; g.setDrawRange(0, Math.floor(g.index.count * e / 60) * 60); }
      else { rest(o); if (o === models.case.parts.base) o.position.y -= (1 - e) * 5; else if (SLIDE.test(o.userData.name)) o.position.x = -(1 - e) * 9; else o.position.y += (1 - e) * 7; }
    }
    if (more) ask(); else { settle(); }
  }
  if (swing) { const [e, more] = ease(swing.s, 800); models.case.pose(open = swing.a + (swing.b - swing.a) * e); if (more) ask(); else swing = null; }
  ctl.update(); renderer.render(world, cam); layoutTags();
};
const settle = () => { if (drop) for (const o of drop.o) { full(o); rest(o); if (SLIDE.test(o.userData.name)) o.position.x = 0; } drop = null; };
ctl.addEventListener('change', ask); ctl.addEventListener('start', () => { flight = null; });

for (const m of Object.values(models)) for (const k in m.parts) { const o = m.parts[k]; o.userData.name = k; o.userData.y0 = o.position.y; }

// ลดแสงสะท้อนรอบห้องลง สีของชิ้นส่วนจะได้ไม่ซีด
const tone = o => o.traverse(x => { const m = x.material; if (m && 'envMapIntensity' in m) m.envMapIntensity = m.metalness > .5 ? .9 : .42; });
const show = () => {
  const s = window.paodiScene; if (!s) return;
  const m = models[s.mode], old = scene; scene = s; settle();
  for (const k in models) models[k].root.visible = k === s.mode;
  m.update(s);
  const sig = JSON.stringify([s.conns, s.order]);
  if (sig !== m.sig) {                                              // จุดต่อเปลี่ยน สร้างสายใหม่
    m.sig = sig;
    for (const o of Object.values(m.live)) { m.root.remove(o); o.traverse(x => x.geometry?.dispose()); }
    m.live = {}; for (const c of s.conns) { const o = m.live[c.id] = m.build(c); o.userData.y0 = 0; m.root.add(o); }
  }
  tone(m.root);
  m.explode?.(s.explode, Object.values(m.live));
  for (const set of [m.parts, m.live]) for (const k in set) { set[k].visible = s.on.has(k) && !set[k].userData.hide; rest(set[k]); }

  const changed = s.key !== key, view = viewOf(s);
  if (changed) {
    const jump = !old || old.mode !== s.mode; key = s.key;
    fly(view, jump);
    const o = s.cur.map(k => m.live[k] || m.parts[k]).filter(x => x?.visible);
    if (o.length && !still) drop = { s: performance.now(), o };
  } else if (old && old.explode !== s.explode) {                    // เลื่อนแยกชิ้น: คงมุมที่ผู้ใช้หมุนไว้ ขยับแค่ระยะ
    const a = place(viewOf(old)), b = place(view), k = b.p.distanceTo(b.t) / a.p.distanceTo(a.t);
    const off = cam.position.clone().sub(ctl.target).multiplyScalar(k); ctl.target.y += b.t.y - a.t.y; cam.position.copy(ctl.target).add(off); flight = null;
  }
  home = view;
  if (s.mode === 'case' && s.open !== (swing ? swing.b : open)) {   // พับหรือกางแขน
    if (still || !old) { swing = null; models.case.pose(open = s.open); } else swing = { s: performance.now(), a: open, b: s.open };
  }
  Object.assign(sun.shadow.camera, s.on.has('phone') ? { left: -80, right: 60, top: 60, bottom: -60 } : { left: -32, right: 32, top: 32, bottom: -32 }).updateProjectionMatrix();

  tagBox.textContent = ''; tags = [];
  const tag = (at, text, cls, part) => {
    const e = document.createElement(part ? 'button' : 'div'); e.className = 'tag ' + cls; e.textContent = text;
    if (part) e.dataset.part = part;
    tagBox.append(e); tags.push({ e, at, w: e.offsetWidth, h: e.offsetHeight });
  };
  if (s.parts && (s.mode === 'board' || s.explode > .45)) for (const k in s.parts) tag(() => m.partAt(k), s.parts[k][0], '', k);
  for (const [p, text, cls] of s.tags) tag(() => m.tagAt(p, s), text, cls);
  ask();
};

const resize = () => {
  const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  if (home) fly(home, true); ask();
};
new ResizeObserver(resize).observe(el); resize();
const zoom = k => { flight = null; cam.position.sub(ctl.target).multiplyScalar(k).add(ctl.target); ask(); };
$('zin').onclick = () => zoom(.8); $('zout').onclick = () => zoom(1.25);
$('reset').onclick = () => home && fly(home);
$('top').onclick = () => home && fly([0, 86, home[2], home[3], home[4], home[5]]);
if (matchMedia('(max-width:899px)').matches) renderer.domElement.style.touchAction = 'pan-y';

addEventListener('paodi-scene', show);
$('load').remove(); show();
document.fonts?.ready.then(show);
window.stageReady = true;
