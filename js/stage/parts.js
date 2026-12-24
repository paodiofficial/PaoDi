// ชิ้นส่วนอิเล็กทรอนิกส์ ใช้ได้ทั้งบนเบรดบอร์ดและในเคส
import * as THREE from 'three';
import { M, box, cyl, decal, mat, mesh, texture, tube } from './materials.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const ESP_LEFT = ['5V', 'G', '3V3', '4', '3', '2', '1', '0'], ESP_RIGHT = ['5', '6', '7', '8', '9', '10', '20', '21'];

// ESP32-C3 SuperMini: จุดกลางแผ่นอยู่ที่ศูนย์ ผิวล่างของแผ่นอยู่ที่ y=0 ช่อง USB หันไปทาง +z
export const esp32 = () => {
  const g = new THREE.Group(), T = 0.47;
  g.add(box(7.09, T, 8.86, mat(0x14171b, 0.42), 0, T / 2, 0, 0.09));
  g.add(decal(7.0, 8.8, texture(1000, 1257, (c, w, h) => {
    const s = 1000 / 7, X = x => w / 2 + x * s, Y = z => h / 2 + z * s;
    c.strokeStyle = '#23282e'; c.lineWidth = 9;                       // ลายทองแดงใต้หมึกดำ
    for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(X(-2.3), Y(-3.4 + i * .8)); c.lineTo(X(-1.4), Y(-3.4 + i * .8)); c.lineTo(X(-.8), Y(-2.6 + i * .4)); c.stroke(); c.beginPath(); c.moveTo(X(2.3), Y(-3.4 + i * .8)); c.lineTo(X(1.5), Y(-3.4 + i * .8)); c.lineTo(X(.9), Y(-2.6 + i * .4)); c.stroke(); }
    c.fillStyle = '#e9ecef'; c.textBaseline = 'middle'; c.font = '700 62px Arial,sans-serif';
    for (let i = 0; i < 8; i++) { c.textAlign = 'left'; c.fillText(ESP_LEFT[i], X(-2.45), Y(3.5 - i)); c.textAlign = 'right'; c.fillText(ESP_RIGHT[i], X(2.45), Y(3.5 - i)); }
  }), 0, T + 0.005, 0, 0.4));
  for (const x of [-3, 3]) {
    for (let i = 0; i < 8; i++) {
      const z = 3.5 - i;
      g.add(mesh(new THREE.TorusGeometry(0.29, 0.1, 8, 24).rotateX(Math.PI / 2).scale(1, 0.35, 1), M.gold, x, T + 0.01, z));
      g.add(mesh(new THREE.SphereGeometry(0.27, 16, 8, 0, 7, 0, Math.PI / 2).scale(1, 1.15, 1), M.solder, x, T, z));
      g.add(box(0.25, 3.2, 0.25, M.gold, x, -1.75, z));
    }
    g.add(box(0.98, 1, 8, M.black, x, -0.5, 0, 0.06));
  }
  const chip = new THREE.Group();
  chip.add(box(1.97, 0.34, 1.97, M.chip, 0, 0.17, 0, 0.04));
  chip.add(decal(1.9, 1.9, texture(256, 256, c => { c.fillStyle = '#9aa1a9'; c.textAlign = 'center'; c.font = '600 38px Arial,sans-serif'; c.fillText('ESP32-C3', 128, 118); c.font = '26px Arial,sans-serif'; c.fillText('FH4', 128, 158); c.beginPath(); c.arc(34, 222, 10, 0, 7); c.fill(); }), 0, 0.346, 0));
  chip.rotation.y = Math.PI / 4; chip.position.set(-0.1, T, -0.9); g.add(chip);
  g.add(box(2.4, 0.42, 0.62, mat(0xb23a2c, 0.35), 0, T + 0.21, -3.9, 0.05));
  for (const x of [-1.15, 1.15]) g.add(box(0.12, 0.44, 0.64, M.steel, x, T + 0.21, -3.9));
  g.add(box(1.25, 0.3, 0.98, M.steel, 1.5, T + 0.15, -2.75, 0.06));                                   // คริสตัล
  const smd = [[-1.7, -2.9, 0], [-1.7, -2.4, 0], [1.75, -1.7, 1], [1.75, -1.2, 0], [1.75, -.6, 1], [-1.75, .1, 0], [-1.75, .6, 1], [.7, .55, 0], [-.7, .55, 1]];
  for (const [x, z, k] of smd) { g.add(box(0.36, 0.2, 0.24, k ? M.chip : mat(0xb99b77, 0.6), x, T + 0.1, z)); for (const s of [-.2, .2]) g.add(box(0.1, 0.21, 0.25, M.solder, x + s, T + 0.1, z)); }
  for (const x of [-1.05, 1.05]) { g.add(box(1.15, 0.5, 0.95, M.steel, x, T + 0.25, 1.35, 0.08)); g.add(cyl(0.27, 0.2, M.black, x, T + 0.58, 1.35)); }
  g.add(box(0.32, 0.22, 0.5, mat(0xff4a3d, 0.3, 0, { emissive: 0xff2a1a, emissiveIntensity: 0.55 }), 2.05, T + 0.11, 2.35));
  g.add(box(0.32, 0.22, 0.5, mat(0x4aa3ff, 0.3, 0, { emissive: 0x1f7bff, emissiveIntensity: 0.55 }), -2.05, T + 0.11, 2.35));
  // เปลือก USB-C ทรงแคปซูล มีช่องกลวงด้านหน้า
  const cap = (w, h, r) => { const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2); s.closePath(); return s; };
  const shell = cap(3.54, 1.26, 0.6); shell.holes.push(cap(3.26, 0.98, 0.48));
  g.add(mesh(new THREE.ExtrudeGeometry(shell, { depth: 2.85, bevelEnabled: false, curveSegments: 16 }), M.steel, 0, T + 0.63, 1.98));
  g.add(mesh(new THREE.ShapeGeometry(cap(3.3, 1, 0.48)), M.black, 0, T + 0.63, 2.3));
  g.add(box(2.6, 0.24, 2.0, M.black, 0, T + 0.63, 3.4));
  return g;
};

// โมดูล MQ-3: แผ่นตั้งฉาก ขาชี้ลง (-y) เซนเซอร์หันไปทาง +x ขอบล่างของแผ่นอยู่ที่ y=0
export const mq3 = () => {
  const g = new THREE.Group(), H = 12.6, W = 7.87, T = 0.63, F = T / 2;
  const blue = mat(0x123f86, 0.38);
  g.add(box(T, H, W, blue, 0, H / 2, 0, 0.08));
  for (const y of [1.15, H - 1.15]) for (const z of [-3, 3]) for (const x of [-F - .01, F + .01]) {
    if (y < 2) continue;
    const r = mesh(new THREE.RingGeometry(0.6, 0.85, 28), M.gold, x, y, z); r.rotation.y = Math.sign(x) * Math.PI / 2; g.add(r);
    const d = mesh(new THREE.CircleGeometry(0.6, 28), M.black, x, y, z); d.rotation.y = r.rotation.y; g.add(d);
  }
  // ตัวเซนเซอร์: ฐานเบกาไลต์ วงแหวนส้ม ตะแกรงสเตนเลส
  const s = new THREE.Group(), orange = mat(0xe2622a, 0.42);
  s.add(cyl(3.72, 0.7, orange, 0, 0.35, 0, 64)); s.add(cyl(3.45, 4.2, orange, 0, 2.7, 0, 64));
  s.add(mesh(new THREE.TorusGeometry(3.18, 0.28, 14, 64).rotateX(Math.PI / 2), orange, 0, 4.8, 0));
  s.add(cyl(2.92, 0.1, mat(0x3b3f45, 0.7, 0.4), 0, 4.72, 0, 48));
  s.add(mesh(new THREE.TorusGeometry(2.86, 0.12, 10, 64).rotateX(Math.PI / 2), M.steel, 0, 5.0, 0));
  const weave = texture(512, 512, (c, w) => { c.clearRect(0, 0, w, w); for (let i = 0; i < w; i += 16) { c.fillStyle = '#dfe3e7'; c.fillRect(i, 0, 6, w); c.fillStyle = '#aab1b8'; c.fillRect(0, i, w, 6); } });
  const net = mesh(new THREE.SphereGeometry(5.2, 40, 14, 0, Math.PI * 2, 0, 0.58), mat(0xffffff, 0.35, 0.7, { map: weave, alphaMap: null, transparent: true, alphaTest: 0.35 }), 0, 0.72, 0);
  { const p = net.geometry.attributes.position, uv = net.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 6 + .5, p.getZ(i) / 6 + .5); }
  s.add(net);
  s.rotation.z = -Math.PI / 2; s.position.set(F, 7.87, 0); g.add(s);
  // ด้านหลัง: ตัวปรับค่า ไอซี และจุดบัดกรี
  const B = -F;
  g.add(box(1.9, 2.7, 2.7, mat(0x2b67c9, 0.4), B - 0.95, 3.9, 1.9, 0.08));
  const screw = cyl(0.42, 0.14, M.brass, B - 1.93, 4.5, 2.5); screw.rotation.z = Math.PI / 2; g.add(screw); g.add(box(0.05, 0.62, 0.11, M.black, B - 2.01, 4.5, 2.5));
  g.add(box(0.55, 1.95, 1.5, M.chip, B - 0.3, 3.9, -1.7, 0.05));
  for (let i = 0; i < 4; i++) for (const z of [-2.6, -0.8]) g.add(box(0.12, 0.2, 0.36, M.solder, B - 0.1, 3.15 + i * .5, z));
  for (const [y, z] of [[10, -1.8], [10, 0], [10, 1.8], [5.9, -1.8], [5.9, 0], [5.9, 1.8]]) { const d = mesh(new THREE.SphereGeometry(0.36, 16, 8, 0, 7, 0, Math.PI / 2), M.solder, B, y, z); d.rotation.z = Math.PI / 2; g.add(d); }
  for (const [z, c] of [[2.9, 0xff4a3d], [-3.2, 0x3ecf6b]]) g.add(box(0.22, 0.5, 0.32, mat(c, 0.3, 0, { emissive: c, emissiveIntensity: 0.35 }), B - 0.1, 6.6, z));
  // หัวขางอฉาก 4 ขา
  g.add(box(1, 1, 4, M.black, 0, -0.55, 0, 0.06));
  for (let i = 0; i < 4; i++) g.add(box(0.25, 3.4, 0.25, M.gold, 0, -1.7, 1.5 - i));
  const label = new THREE.Mesh(new THREE.PlaneGeometry(W, 1.6), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
  const front = label.clone(); front.material = label.material.clone();
  label.rotation.y = -Math.PI / 2; label.position.set(B - 0.01, 1.2, 0);
  front.rotation.y = Math.PI / 2; front.position.set(F + 0.01, 1.2, 0);
  g.add(label, front);
  let key = '';
  g.userData.setOrder = order => {
    if (order.join() === key) return; key = order.join();
    [[label, 1], [front, -1]].forEach(([o, dir]) => {
      o.material.map?.dispose();
      o.material.map = texture(787, 160, c => { c.fillStyle = '#fff'; c.font = '700 40px Arial,sans-serif'; c.textAlign = 'center'; order.forEach((n, i) => c.fillText(n, 393 + dir * (1.5 - i) * 100, 96)); });
      o.material.needsUpdate = true;
    });
  };
  return g;
};

// ตัวต้านทาน วางนอนระหว่างจุด a กับ b (จุดบนผิวบอร์ด)
export const resistor = (a, b, kohm, lift = 0.62) => {
  const g = new THREE.Group(), d = a.distanceTo(b), n = b.clone().sub(a).normalize(), at = (p, k, y) => p.clone().addScaledVector(n, k).setY(p.y + y);
  g.add(tube([at(a, 0, -0.3), at(a, 0, lift - .25), at(a, .12, lift - .03), at(a, .4, lift), at(b, -.4, lift), at(b, -.12, lift - .03), at(b, 0, lift - .25), at(b, 0, -0.3)], 0.105, M.solder));
  const body = new THREE.Group(), clay = mat(0xdcbb8a, 0.5);
  const profile = [[0, -1.24], [.3, -1.22], [.46, -1.1], [.49, -.85], [.43, -.62], [.38, -.5], [.38, .5], [.43, .62], [.49, .85], [.46, 1.1], [.3, 1.22], [0, 1.24]].map(p => new THREE.Vector2(...p));
  body.add(mesh(new THREE.LatheGeometry(profile, 28), clay));
  const bands = kohm === 15 ? [0x74390f, 0x2a9148, 0xee7a14] : [0x74390f, 0x141414, 0xee7a14];
  [[-.85, .5, bands[0]], [-.3, .392, bands[1]], [.08, .392, bands[2]], [.85, .5, 0xc9a227]].forEach(([y, r, c], i) => body.add(cyl(r + .004, 0.2, mat(c, i === 3 ? .3 : .5, i === 3 ? .8 : 0), 0, y, 0, 28)));
  body.quaternion.setFromUnitVectors(V3(0, 1, 0), n); body.position.copy(a).lerp(b, .5).setY(a.y + lift);
  g.add(body); g.userData.len = d;
  return g;
};

// ตัวเก็บประจุเซรามิก  lean = เอนลงแนบแผ่น
export const capacitor = (a, b, lean = false) => {
  const g = new THREE.Group(), m = a.clone().lerp(b, .5), n = b.clone().sub(a).normalize(), y = a.y + (lean ? .55 : 1.55), out = V3(-n.z, 0, n.x);
  for (const [p, s] of [[a, -.5], [b, .5]]) g.add(tube([p.clone().setY(p.y - .3), p.clone().setY(p.y + .3), m.clone().addScaledVector(n, s * 1.6).setY(lean ? y : a.y + .55), m.clone().addScaledVector(n, s).setY(y)], 0.1, M.solder, 24));
  const disc = mesh(new THREE.SphereGeometry(1, 32, 20), mat(0xd98a22, 0.45)); disc.scale.set(lean ? .85 : .98, lean ? .85 : .98, .34);
  const q = new THREE.Group(); q.add(disc);
  const t = new THREE.Mesh(new THREE.PlaneGeometry(1, .5), new THREE.MeshStandardMaterial({ transparent: true, map: texture(128, 64, c => { c.fillStyle = '#3b2204'; c.font = '700 44px Arial,sans-serif'; c.textAlign = 'center'; c.fillText('104', 64, 48); }) })); t.position.z = .36; q.add(t);
  q.position.copy(m).setY(y); q.lookAt(q.position.clone().add(lean ? V3(0, 1, 0) : out)); g.add(q);
  return g;
};

// สายไฟ คืนกลุ่มที่มี userData.tube ให้ stage.js เล่นภาพสายวิ่ง
export const wire = (points, color, r = 0.2) => {
  const g = new THREE.Group(), t = tube(points, r, mat(color, 0.42), 64);
  g.add(t); g.userData.tube = t;
  return g;
};

// หัวสาย USB-C ปลายเสียบอยู่ที่ศูนย์ ตัวสายไปทาง +z
export const usbPlug = tail => {
  const g = new THREE.Group();
  g.add(box(3.2, .92, 2.6, M.steel, 0, 0, -.5, .4)); g.add(box(4.55, 2.35, 8.2, mat(0x2b3038, .5), 0, 0, 4.9, .5));
  g.add(cyl(.95, 2.4, mat(0x23272e, .7), 0, 0, 10, 24, .7).rotateX(Math.PI / 2)); g.add(tube([[0, 0, 10.6], ...tail], .72, mat(0x23272e, .7), 80));
  return g;
};
