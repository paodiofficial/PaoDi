// โมเดลบทเบรดบอร์ด
import * as THREE from 'three';
import { M, box, decal, mat, texture } from './materials.js';
import { capacitor, esp32, mq3, resistor, usbPlug, wire } from './parts.js';

const X = { a: 5.5, b: 4.5, c: 3.5, d: 2.5, e: 1.5, f: -1.5, g: -2.5, h: -3.5, i: -4.5, j: -5.5, '+': -8, '-': -9 };
const Z = r => 15.5 - r;

export const createBreadboard = () => {
  const root = new THREE.Group(), parts = {};
  const add = (name, o) => { parts[name] = o; root.add(o); return o; };
  const point = (h, y = 0) => new THREE.Vector3(X[h[0]], y, Z(+h.slice(1)));

  const bb = add('bb', new THREE.Group()), plastic = mat(0xf3f3f0, 0.55);
  bb.add(box(6.35, 3.3, 32.4, plastic, -4.05, -1.7, 0, .12), box(6.35, 3.3, 32.4, plastic, 4.05, -1.7, 0, .12), box(3.05, 3.3, 32.4, plastic, -8.8, -1.7, 0, .12), box(3.05, 3.3, 32.4, plastic, 8.8, -1.7, 0, .12), box(2, 2.6, 32.2, mat(0xe3e4e2, .7), 0, -2, 0));
  const holes = [];
  for (let r = 1; r <= 30; r++) { for (const c of 'abcdefghij') holes.push([X[c], Z(r)]); if (r % 6) for (const x of [-9, -8, 8, 9]) holes.push([x, Z(r)]); }
  const grid = new THREE.InstancedMesh(new THREE.PlaneGeometry(.4, .4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2f343b, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), holes.length), m4 = new THREE.Matrix4();
  holes.forEach(([x, z], i) => grid.setMatrixAt(i, m4.makeTranslation(x, -.035, z))); bb.add(grid);
  bb.add(decal(20.6, 32.4, texture(1030, 1620, (c, w, h) => {
    const k = 50, px = x => w / 2 + x * k, pz = z => h / 2 + z * k;
    for (const [x, col] of [[-9.7, '#1d6fd0'], [-7.42, '#d8322b'], [7.42, '#1d6fd0'], [9.7, '#d8322b']]) { c.fillStyle = col; c.fillRect(px(x) - 4, pz(-15), 8, 30 * k); }
    c.fillStyle = '#e4e4e0'; for (const [x, z] of holes) c.fillRect(px(x) - 15, pz(z) - 15, 30, 30);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#5a6470'; c.font = '600 32px Arial,sans-serif';
    for (const n of 'abcdefghij') { c.fillText(n, px(X[n]), pz(15.55)); c.fillText(n, px(X[n]), pz(-15.55)); }
    c.font = '600 26px Arial,sans-serif'; for (const r of [1, 5, 10, 15, 20, 25, 30]) { c.fillText(r, px(-6.35), pz(Z(r))); c.fillText(r, px(6.35), pz(Z(r))); }
    c.font = '700 42px Arial,sans-serif'; for (const z of [15.5, -15.5]) { c.fillStyle = '#d8322b'; c.fillText('+', px(-8), pz(z)); c.fillText('+', px(9), pz(z)); c.fillStyle = '#1d6fd0'; c.fillText('−', px(-9), pz(z)); c.fillText('−', px(8), pz(z)); }
  }), 0, -.045, 0));

  const e = add('esp', esp32()); e.position.set(.5, 1, Z(4.5));
  const mq = add('mq', mq3()); mq.position.set(X.b, 1.1, Z(21.5));
  const usb = add('usb', new THREE.Group()), plug = usbPlug([[0, -.8, 13], [1.5, -3.2, 17], [7, -3.9, 23], [16, -3.9, 28]]);
  plug.position.set(.5, 2.1, Z(.05) + .2); usb.add(plug);

  const strips = new THREE.Group(); root.add(strips);
  for (const [w, d, c, x, z] of [[4.9, .85, 0xffc61a, -3.5, Z(10)], [4.9, .85, 0xe8551f, 3.5, Z(16)], [.8, 30, 0xe0322b, -8, 0], [.8, 30, 0x1d6fd0, -9, 0]]) {
    const s = box(w, .1, d, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .6 }), x, .05, z); s.castShadow = false; strips.add(s);
  }

  const build = c => {
    const a = point(c.a), b = point(c.b);
    if (c.k === 'res') return resistor(a, b, c.v);
    if (c.k === 'cap') return capacitor(a, b);
    const h = 1.5 + a.distanceTo(b) * .24, lift = (p, y) => p.clone().setY(y), n = b.clone().sub(a);
    const g = wire([lift(a, 1.1), lift(a, 1.9), lift(a, 1 + h * .8).addScaledVector(n, .1), lift(a, 1.3 + h).addScaledVector(n, .5), lift(b, 1 + h * .8).addScaledVector(n, -.1), lift(b, 1.9), lift(b, 1.1)], c.c, .23);
    for (const p of [a, b]) g.add(box(.8, 1.9, .8, M.black, p.x, .97, p.z, .08));
    return g;
  };
  const update = s => { mq.userData.setOrder(s.order); strips.visible = s.strips; };
  const tagAt = (h, s) => point(h, s.key.startsWith('place') ? 0 : 1.6);
  const partAt = { esp: [.5, 2.6, Z(5)], mq: [8, 13, Z(21.5)], rtop: [-2.5, 1.4, Z(15.5)], rbot: [-3.5, 1.4, Z(11)], cap: [-4.5, 3.2, Z(10.5)], bb: [8.5, 0, Z(4)] };
  return { root, parts, build, update, tagAt, partAt: k => new THREE.Vector3(...partAt[k]) };
};
