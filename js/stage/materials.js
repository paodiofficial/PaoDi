// วัสดุและรูปทรงพื้นฐานที่ทุกโมเดลใช้ร่วมกัน   1 หน่วย = 2.54 มม. (ระยะรูเบรดบอร์ด)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const MM = 1 / 2.54;
export const mat = (color, roughness = 0.55, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
export const M = {
  steel: mat(0xc9ced4, 0.28, 1), gold: mat(0xe3b04b, 0.3, 1), solder: mat(0xc4c9cf, 0.35, 0.95), black: mat(0x17191d, 0.5),
  chip: mat(0x1d2024, 0.62), white: mat(0xf4f3ef, 0.6), brass: mat(0xc99a3f, 0.35, 1),
};

export const mesh = (geo, material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, material.isMaterial ? material : mat(material));
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
  return o;
};
export const box = (w, h, d, m, x, y, z, r = 0) => mesh(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), m, x, y, z);
export const cyl = (r, h, m, x, y, z, n = 32, r2 = r) => mesh(new THREE.CylinderGeometry(r2, r, h, n), m, x, y, z);
export const tube = (points, r, m, segments = 40) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => p.isVector3 ? p : new THREE.Vector3(...p)), false, 'centripetal'), segments, r, 10), m);

export const texture = (w, h, paint) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
// แผ่นภาพวางราบ ใช้พิมพ์ลายบนบอร์ด
export const decal = (w, h, map, x, y, z, roughness = 0.5) => {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, transparent: true, roughness, polygonOffset: true, polygonOffsetFactor: -2 }));
  p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true;
  return p;
};
