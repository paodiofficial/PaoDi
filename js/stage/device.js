// โมเดลเครื่องจริงใส่เคสพับ  ตัวเคสโหลดจากไฟล์ STL เดียวกับที่ใช้พิมพ์
// พิกัดในไฟล์นี้เป็นมิลลิเมตรตาม case/paodi_fold.scad  ถ้าแก้ขนาดในไฟล์นั้น ให้แก้ค่า C ตรงนี้ให้ตรงกับบรรทัด DIM ที่ OpenSCAD พิมพ์ออกมา
import * as THREE from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { MM, M, box, decal, mat, mesh, texture, tube } from './materials.js';
import { ESP_LEFT, capacitor, esp32, mq3, resistor, wire } from './parts.js';

const C = { L: 88.3, W: 49.8, H: 25, r: 6, ex: 25.1, ey: 8.6, espL: 22.5, ze: 11, mn: 57.8, mu: -11.4, zc: 12.2, px: 16.6, py: -11.95, pz: 6.25, usbX: 6.4, tubeX: 83.1, tipU: -14.8, plug: 6.65 };
const FLOOR = -3.38;                                              // วางบนแผ่นรองตัดเดียวกับเบรดบอร์ด
const P = (x, y, z) => new THREE.Vector3((x - C.L / 2) * MM, z * MM, -y * MM);
const USB_WIRES = [0xd8322b, 0x23272e, 0x1f9d58, 0xf4f4f0];       // VBUS GND D+ D-

export const createDevice = onLoad => {
  const root = new THREE.Group(), parts = {}; root.position.y = FLOOR;
  const add = (name, o, level = 0) => { o.userData.level = level; parts[name] = o; root.add(o); return o; };
  let order = ['VCC', 'GND', 'DO', 'AO'];

  // ---- เคส 5 ชิ้น ----
  const plastic = (color, vertexColors = false) => new THREE.MeshPhysicalMaterial({ color, vertexColors, roughness: .52, clearcoat: .12, clearcoatRoughness: .6 });
  const shell = plastic(0xf1f0ec, true), tray = plastic(0xf1f0ec), accent = plastic(0xe9622b);
  const loader = new STLLoader();
  const shade = geo => {                                          // ไล่สีเข้มเข้าไปในร่องและรู ให้เห็นความลึก
    const p = geo.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = Math.abs(p.getX(i) - C.L / 2) - C.L / 2 + C.r, y = Math.abs(p.getY(i)) - C.W / 2 + C.r;
      const deep = Math.min(C.r - Math.hypot(Math.max(x, 0), Math.max(y, 0)) - Math.min(Math.max(x, y), 0), C.H - p.getZ(i));
      c.fill(1 - .7 * THREE.MathUtils.smoothstep(deep, 1.2, 9), i * 3, i * 3 + 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  };
  const stl = (g, file, material, unprint) => {
    const o = g.position.clone();
    g.userData.ready = loader.loadAsync(new URL(`../../case/${file}`, import.meta.url).href).then(geo => {
      geo.deleteAttribute('normal'); geo.applyMatrix4(unprint);
      if (material === shell) shade(geo);
      // แกนของเครื่องพิมพ์ (z ขึ้น) ไปเป็นแกนของภาพ (y ขึ้น)
      geo.applyMatrix4(new THREE.Matrix4().set(MM, 0, 0, -C.L / 2 * MM, 0, 0, MM, 0, 0, -MM, 0, 0, 0, 0, 0, 1)).translate(-o.x, -o.y, -o.z);
      g.add(mesh(toCreasedNormals(geo, .55), material)); onLoad();
    });
    return g;
  };
  // บางไฟล์คว่ำไว้สำหรับพิมพ์ พลิกกลับก่อนแสดง
  const flip = z => new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 0, 0, 0, -1, z, 0, 0, 0, 1);
  const lift = z => new THREE.Matrix4().makeTranslation(0, 0, z);
  const hinge = (name, x, level) => { const g = add(name, new THREE.Group(), level); g.position.copy(P(x, C.ey, C.zc)); return g; };   // หมุนรอบจุดบานพับ
  stl(add('base', new THREE.Group()), 'tray.stl', tray, lift(0));
  stl(add('lid', new THREE.Group(), 3), 'shell.stl', shell, flip(C.H));
  stl(hinge('tube', C.tubeX, 1.3), 'tube.stl', accent, lift(C.zc - 5));
  stl(hinge('usbarm', C.usbX, 1.3), 'usbarm.stl', accent, lift(C.zc - 5));
  stl(hinge('usbcover', C.usbX, 2), 'usbcover.stl', accent, flip(C.zc + 5));
  Promise.all(['base', 'lid', 'tube', 'usbarm', 'usbcover'].map(k => parts[k].userData.ready)).catch(() => root.dispatchEvent({ type: 'stlerror' }));

  // หัว USB-C ในแขน: ปลายโลหะ แผ่นบัดกรี  วางตามแขนตอนพับ (ปลายชี้ไปทาง -y ของเคส)
  const con = hinge('usbcon', C.usbX, 1.3), pill = (w, h) => { const s = new THREE.Shape(), a = (w - h) / 2, r = h / 2; s.absarc(a, 0, r, -Math.PI / 2, Math.PI / 2); s.absarc(-a, 0, r, Math.PI / 2, Math.PI * 1.5); return s; };
  const ring = pill(8.34 * MM, 2.56 * MM), tip = (C.ey - C.tipU - .95) * MM; ring.holes.push(pill(7.7 * MM, 1.92 * MM));
  con.add(mesh(new THREE.ExtrudeGeometry(ring, { depth: 7.6 * MM, bevelEnabled: false, curveSegments: 16 }), M.steel, 0, 0, tip));
  con.add(mesh(new THREE.ExtrudeGeometry(pill(7.7 * MM, 1.92 * MM), { depth: 2 * MM, bevelEnabled: false }), M.black, 0, 0, tip));
  con.add(box(10 * MM, 1 * MM, 12 * MM, mat(0x1c6b4a, .5), 0, 0, tip - 7 * MM, .04));
  USB_WIRES.forEach((c, i) => { const x = (i - 1.5) * 1.9 * MM; con.add(box(1.3 * MM, .4 * MM, 2 * MM, M.solder, x, .7 * MM, tip - 11.6 * MM)); con.add(tube([[x, .9 * MM, tip - 11.6 * MM], [x * .8, 1.1 * MM, tip - 15 * MM], [(i - 1.5) * 1.3 * MM, 0, 0]], .5 * MM, mat(c, .45))); });

  // หัวตัวในที่เสียบบอร์ด กับสายสี่เส้นที่ลอดบานพับ
  const usbw = add('usbw', new THREE.Group(), 1), ic = P(C.ex - 4.4, C.ey, 13.8);
  usbw.add(box(5.4 * MM, 1 * MM, 10 * MM, mat(0x1c6b4a, .5), ic.x - .8 * MM, ic.y, ic.z, .04)); usbw.add(box(5.2 * MM, 2.5 * MM, 8.3 * MM, M.steel, ic.x + 4.4 * MM, ic.y, ic.z, .4));
  USB_WIRES.forEach((c, i) => { const y = C.ey + (1.5 - i) * 1.4; usbw.add(tube([P(C.usbX, y, C.zc), P(C.usbX + 6, y, C.zc), P(C.ex - 9.5, y, 13.2), P(C.ex - 6.5, C.ey + (1.5 - i) * 1.9, 14.6)], .5 * MM, mat(c, .45))); });

  // ---- แผงวงจรข้างใน ----
  const e = add('esp', esp32(), 1); e.position.copy(P(C.ex + C.espL / 2, C.ey, C.ze)); e.rotation.y = -Math.PI / 2;
  const mq = add('mq', mq3(), 1); mq.position.copy(P(C.mn + .8, C.mu, C.zc));       // ตั้งตะแคง หน้าเซนเซอร์หันหาท่อเป่า
  mq.setRotationFromMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)));

  const hole = h => P(C.px + 1.61 + (+h[1] - 1) * 2.54, C.py - 7.62 + 'ABCDEFG'.indexOf(h[0]) * 2.54, C.pz);
  const perf = add('perf', new THREE.Group(), 1), pc = P(C.px + 10.5, C.py, C.pz - .8);
  perf.add(box(21 * MM, 1.6 * MM, 18.6 * MM, mat(0xd9b06c, .6), pc.x, pc.y, pc.z, .05));
  perf.add(decal(20.8 * MM, 18.4 * MM, texture(832, 736, (c, w, h) => {
    const k = 100 * .3937 * 2.54; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let r = 0; r < 7; r++) for (let n = 0; n < 8; n++) { const x = w / 2 + (n - 3.5) * k, y = h / 2 + (3 - r) * k; c.fillStyle = '#b98543'; c.beginPath(); c.arc(x, y, 25, 0, 7); c.fill(); c.fillStyle = '#2a1c0a'; c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill(); }
  }), pc.x, C.pz * MM + .006, pc.z, .6));
  const bridge = add('bridge', new THREE.Group(), 1);

  // มือถือที่เสียบกับแขน USB
  const phone = add('phone', new THREE.Group()), edge = C.usbX - (C.ey - C.tipU) - .3, pl = 146, ph = P(edge - pl / 2, C.ey, C.zc);
  phone.add(box(pl * MM, 8.4 * MM, 71 * MM, mat(0x1b2028, .35, .3), ph.x, ph.y, ph.z, 1.4));
  const screen = decal((pl - 5) * MM, 66 * MM, texture(1410, 660, (c, w, h) => {
    c.beginPath(); c.roundRect(0, 0, w, h, 60); c.fillStyle = '#0f2747'; c.fill();
    c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '600 120px Kanit,sans-serif'; c.fillText('PaoDi', 0, 20);
  }), ph.x, ph.y + 4.25 * MM, ph.z, .3);
  phone.add(screen);

  // ---- จุดต่อ ----
  const espPad = n => P(C.ex + C.espL / 2 - (3.5 - ESP_LEFT.indexOf(n)) * 2.54, C.ey + 7.62, C.ze + 1.2);
  const mqZ = n => C.zc + (1.5 - order.indexOf(n)) * 2.54, mqPin = n => P(C.mn + .8, C.mu - 7, mqZ(n));
  const point = p => p.startsWith('p:') ? hole(p.slice(2)) : p.startsWith('e:') ? espPad(p.slice(2)) : mqPin(p.slice(2));
  const up = (v, y) => v.clone().setY(v.y + y);

  const make = c => {
    const a = point(c.a), b = point(c.b);
    if (c.k === 'res') return resistor(a, b, c.v, .5);
    if (c.k === 'cap') return capacitor(a, b, true);
    if (c.b.startsWith('m:')) {                                     // บัดกรีเข้าขา MQ-3 โดยตรง แล้วหุ้มท่อหด
      const n = c.b.slice(2), z = mqZ(n), i = order.indexOf(n), y = C.mu - 7, x = C.mn + .8;
      const mid = c.a === 'e:5V'
        ? [up(a, .12), up(a, .6), P(C.ex + 6, 19.6, 14.6), P(C.ex + 20, 19.6, 14.6), P(50.5, 14, 17), P(50.5, -4, 20.6), P(51, -12, z + 2)]
        : [up(a, -.1), up(a, .9), P(C.px + 24 + i, C.py + (i - 1.5) * 2, 10 + (3 - i) * 1.6)];
      const g = wire([...mid, P(x - 5, y - .6, z), P(x - 1.4, y - .8, z), P(x, y + .6, z)], c.c, .19);
      const s = P(x, C.mu - 5.6, z); g.add(box(1.7 * MM, 1.7 * MM, 5 * MM, M.black, s.x, s.y, s.z, .2));
      return g;
    }
    const over = P(c.a === 'p:G7' ? C.ex + 5.6 : C.ex + 13.8, C.ey - 9.6, 13.6), top = P(c.a === 'p:G7' ? C.ex + 6.4 : C.ex + 13.4, C.ey, 16.4);
    return wire([up(a, -.1), up(a, .5), over, top, up(b, .9), up(b, .12)], c.c, .17);
  };
  const build = c => { const g = make(c); g.userData.level = 1; return g; };

  let bridgeKey = '';
  const update = s => {
    order = s.order; mq.userData.setOrder(order);
    shell.color.set(s.color); tray.color.set(s.color); shell.vertexColors = !s.xray;
    for (const m of [shell, tray, accent]) { m.transparent = s.xray; m.opacity = s.xray ? .2 : 1; m.depthWrite = !s.xray; m.needsUpdate = true; }
    for (const k of ['base', 'lid', 'tube', 'usbarm', 'usbcover']) parts[k].traverse(o => { if (o.isMesh) o.castShadow = !s.xray; });
    const k = JSON.stringify(s.bridges);
    if (k !== bridgeKey) {
      bridgeKey = k; bridge.clear();
      for (const b of s.bridges) for (let i = 1; i < b.h.length; i++) { const l = tube([up(hole(b.h[i - 1]), .06), up(hole(b.h[i]), .06)], .16, new THREE.MeshBasicMaterial({ color: b.c, transparent: true, opacity: .85 }), 2); l.castShadow = false; bridge.add(l); }
    }
    bridge.userData.hide = s.key !== 'perf-bridge';                 // แนวใต้แผ่น แสดงเฉพาะขั้นที่บัดกรี
  };
  // แยกชิ้น: ยกแต่ละชั้นขึ้นตามระดับของมัน
  const explode = (t, live) => { for (const o of [...Object.values(parts), ...live]) o.userData.lift = (o.userData.level || 0) * t * 6.4; };
  // พับ 0 ถึงกางสุด 1
  let open = 0;
  const pose = k => { open = k; for (const n of ['usbcon', 'usbarm', 'usbcover']) parts[n].rotation.y = -k * Math.PI / 2; parts.tube.rotation.y = k * Math.PI / 2; };
  const at = { lid: [44, 0, 25], esp: [C.ex + 12, C.ey, 15], perf: [C.px + 2, -21, 5], mq: [C.mn + 9, C.ey, 23], base: [62, -22, 3] };
  const armAt = { usbarm: [C.usbX, -1], tube: [C.tubeX, 1] };
  return {
    root, parts, build, update, explode, pose,
    tagAt: p => up(point(p), .5).add(root.position),
    partAt: k => {
      const [x, side] = armAt[k] || [], a = open * Math.PI / 2;
      const v = armAt[k] ? P(x + side * Math.sin(a) * 20, C.ey - Math.cos(a) * 20, 18) : P(...at[k]);
      return v.setY(v.y + (parts[k].userData.lift || 0) + FLOOR);
    },
  };
};
