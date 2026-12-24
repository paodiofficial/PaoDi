// โมเดลเครื่องจริงใส่เคส  ตัวเคสโหลดจากไฟล์ STL เดียวกับที่ใช้พิมพ์
// พิกัดในไฟล์นี้เป็นมิลลิเมตรตาม case/paodi_case.scad  ถ้าแก้ขนาดในไฟล์นั้น ให้แก้ค่า C ตรงนี้ด้วย
import * as THREE from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { MM, M, box, cyl, decal, mat, mesh, texture, tube } from './materials.js';
import { ESP_LEFT, capacitor, esp32, mq3, resistor, usbPlug, wire } from './parts.js';

const C = { L: 84, ex: 2.3, espL: 22.5, ze: 11, bx: 24.8, mx: 48.8, cx: 68.8, zm: 10, top: 20, capZ: 31, straw: 25.6, floor: 2 };
const FLOOR = -3.38;                                              // วางบนแผ่นรองตัดเดียวกับเบรดบอร์ด
const P = (x, y, z) => new THREE.Vector3((x - C.L / 2) * MM, z * MM, -y * MM);
const PERF = { x0: C.bx + 2.2 + 1.61, z: C.floor + 2.65 + 1.6 };

export const createDevice = onLoad => {
  const root = new THREE.Group(), parts = {}; root.position.y = FLOOR;
  const add = (name, o, level = 0) => { o.userData.level = level; parts[name] = o; root.add(o); return o; };
  let order = ['VCC', 'GND', 'DO', 'AO'];

  // ---- เคส 3 ชิ้น ----
  const shell = new THREE.MeshPhysicalMaterial({ color: 0xf1f0ec, roughness: .52, clearcoat: .12, clearcoatRoughness: .6 });
  const accent = new THREE.MeshPhysicalMaterial({ color: 0xe9622b, roughness: .48, clearcoat: .15, clearcoatRoughness: .5 });
  const loader = new STLLoader();
  const stl = (name, file, material, level, unprint) => {
    const g = add(name, new THREE.Group(), level);
    g.userData.ready = loader.loadAsync(new URL(`../../case/${file}`, import.meta.url).href).then(geo => {
      geo.deleteAttribute('normal'); geo.applyMatrix4(unprint);
      // แกนของเครื่องพิมพ์ (z ขึ้น) ไปเป็นแกนของภาพ (y ขึ้น)
      geo.applyMatrix4(new THREE.Matrix4().set(MM, 0, 0, -C.L / 2 * MM, 0, 0, MM, 0, 0, -MM, 0, 0, 0, 0, 0, 1));
      g.add(mesh(toCreasedNormals(geo, .55), material)); onLoad();
    });
    return g;
  };
  // ไฟล์ฝาทั้งสองคว่ำไว้สำหรับพิมพ์ พลิกกลับก่อนแสดง
  const flip = z => new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 0, 0, 0, -1, z, 0, 0, 0, 1);
  stl('base', 'paodi-base.stl', shell, 0, new THREE.Matrix4());
  stl('lid', 'paodi-lid.stl', shell, 1.9, flip(C.top));
  const cap = stl('cap', 'paodi-cap.stl', accent, 2.9, flip(C.capZ));
  Promise.all(['base', 'lid', 'cap'].map(k => parts[k].userData.ready)).catch(() => root.dispatchEvent({ type: 'stlerror' }));

  // หลอด ลายเกลียวสีส้มขาว
  const straw = add('straw', new THREE.Group(), 2.9), stripes = texture(256, 64, (c, w, h) => { c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, w, h); c.fillStyle = '#e9622b'; for (let i = -1; i < 5; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 26, 0); c.lineTo(i * 64 + 90, h); c.lineTo(i * 64 + 64, h); c.fill(); } });
  stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping; stripes.repeat.set(1, 6);
  const strawAt = P(C.cx + 14.7, 0, C.straw), strawLen = 46 * MM;
  for (const [r, side] of [[3, THREE.FrontSide], [2.7, THREE.BackSide]]) { const t = mesh(new THREE.CylinderGeometry(r * MM, r * MM, strawLen, 32, 1, true), mat(0xffffff, .6, 0, { map: stripes, side }), strawAt.x + strawLen / 2, strawAt.y, 0); t.rotation.z = Math.PI / 2; straw.add(t); }

  // ---- แผงวงจรข้างใน ----
  const e = add('esp', esp32(), .75), ec = P(C.ex + C.espL / 2, 0, C.ze); e.position.copy(ec); e.rotation.y = -Math.PI / 2;
  const mq = add('mq', mq3(), .75); mq.position.copy(P(C.mx, 0, C.zm + .8));
  mq.setRotationFromMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1)));

  const hole = h => P(PERF.x0 + (+h[1] - 1) * 2.54, -7.62 + 'ABCDEFG'.indexOf(h[0]) * 2.54, PERF.z);
  const perf = add('perf', new THREE.Group(), .75), pc = P(C.bx + 12.7, 0, PERF.z - .8);
  perf.add(box(21 * MM, 1.6 * MM, 18.6 * MM, mat(0xd9b06c, .6), pc.x, pc.y, 0, .05));
  perf.add(decal(20.8 * MM, 18.4 * MM, texture(832, 736, (c, w, h) => {
    const k = 100 * .3937 * 2.54; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let r = 0; r < 7; r++) for (let n = 0; n < 8; n++) { const x = w / 2 + (n - 3.5) * k, y = h / 2 + (3 - r) * k; c.fillStyle = '#b98543'; c.beginPath(); c.arc(x, y, 25, 0, 7); c.fill(); c.fillStyle = '#2a1c0a'; c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill(); }
  }), pc.x, PERF.z * MM + .006, 0, .6));
  const bridge = add('bridge', new THREE.Group(), .75);

  const usb = add('usb2', new THREE.Group()), plug = usbPlug([[0, 0, 13], [.5, -1.6, 17], [3, -4.6, 22], [10, -5, 27]]);
  plug.position.copy(P(C.ex - .9, 0, C.ze + 1.2 + 1.6)); plug.rotation.y = -Math.PI / 2; usb.add(plug);

  // ---- จุดต่อ ----
  const espPad = n => P(C.ex + C.espL / 2 - (3.5 - ESP_LEFT.indexOf(n)) * 2.54, 7.62, C.ze + 1.2);
  const mqPin = n => P(C.mx - 1, (1.5 - order.indexOf(n)) * 2.54, C.zm + .8);
  const point = p => p.startsWith('p:') ? hole(p.slice(2)) : p.startsWith('e:') ? espPad(p.slice(2)) : mqPin(p.slice(2));
  const up = (v, y) => v.clone().setY(v.y + y);

  const build = c => {
    const g = make(c); g.userData.level = .75; return g;
  };
  const make = c => {
    const a = point(c.a), b = point(c.b);
    if (c.k === 'res') return resistor(a, b, c.v, .5);
    if (c.k === 'cap') return capacitor(a, b, true);
    if (c.b.startsWith('m:')) {                                     // ปลาย MQ-3 เป็นหัวเมีย เสียบเข้าขาโมดูล
      const y = (1.5 - order.indexOf(c.b.slice(2))) * 2.54, end = P(C.mx - 15.6, y, C.zm + .8), mid = c.a === 'e:5V'
        ? [up(a, .12), up(a, .75), P(C.ex + 9, 10.4, 14.8), P(C.bx - 2, 10.4, 14.4), P(C.bx + 4, 8.5, 13.4)]
        : [up(a, -.1), up(a, .9), P((C.bx + 3.4), y * .5 + (2.54 * ('ABCDEFG'.indexOf(c.a[2]) - 3)) * .5, 11.5)];
      const g = wire([...mid, P(C.mx - 17.5, y, C.zm + .8), end], c.c, .19);
      const h = P(C.mx - 8.8, y, C.zm + .8); g.add(box(14 * MM, .97, .97, M.black, h.x, h.y, h.z, .07));
      return g;
    }
    const far = c.a === 'p:G7' ? [P(C.bx + 14, 10.2, 10), P(C.bx + 2, 10.6, 14.2)] : [P(C.bx + 1.5, 6.8, 13.4)];
    const g = wire([up(a, -.1), up(a, .5), ...far, up(b, .7), up(b, .12)], c.c, .17);
    return g;
  };

  let bridgeKey = '';
  const update = s => {
    order = s.order; mq.userData.setOrder(order);
    shell.color.set(s.color);
    for (const m of [shell, accent]) { m.transparent = s.xray; m.opacity = s.xray ? .2 : 1; m.depthWrite = !s.xray; m.needsUpdate = true; }
    for (const k of ['base', 'lid', 'cap']) parts[k].traverse(o => { if (o.isMesh) o.castShadow = !s.xray; });
    const k = JSON.stringify(s.bridges);
    if (k !== bridgeKey) {
      bridgeKey = k; bridge.clear();
      for (const b of s.bridges) for (let i = 1; i < b.h.length; i++) { const l = tube([up(hole(b.h[i - 1]), .06), up(hole(b.h[i]), .06)], .16, new THREE.MeshBasicMaterial({ color: b.c, transparent: true, opacity: .85 }), 2); l.castShadow = false; bridge.add(l); }
    }
    bridge.userData.hide = s.key !== 'perf-bridge';                 // แนวใต้แผ่น แสดงเฉพาะขั้นที่บัดกรี
  };
  // แยกชิ้น: ยกแต่ละชั้นขึ้นตามระดับของมัน
  const explode = (t, live) => { for (const o of [...Object.values(parts), ...live]) o.userData.lift = (o.userData.level || 0) * t * 6.4; };
  const at = { cap: [C.cx, 0, 31], lid: [C.bx + 6, 0, 20], esp: [C.ex + 8, 0, 15], perf: [C.bx + 12, 0, 9], mq: [C.cx, 0, 24], base: [C.L * .4, -15.5, 8] };
  return {
    root, parts, build, update, explode,
    tagAt: p => up(point(p), .5).add(root.position),
    partAt: k => P(...at[k]).setY(at[k][2] * MM + (parts[k].userData.lift || 0) + FLOOR),
  };
};
