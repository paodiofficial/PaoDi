// ค่าที่ผู้ใช้เลือก และความคืบหน้าที่จำไว้ในเบราว์เซอร์นี้
const KEY = 'paodi-build';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* เปิดแบบไม่จำค่า */ }

export const S = {
  step: 'case-overview',
  tab: 'step',
  kit: saved.kit || '15',      // '15' = มี 15k และ 10k, '10' = มีแต่ 10k
  ord: saved.ord || 'vcc',     // ลำดับขาบนโมดูล MQ-3
  done: saved.done || {},
  ck: saved.ck || {},
  color: saved.color || 'white',
  explode: 0,
  open: 1,                     // แขนกาง 1 พับ 0
  xray: false,
  ao: 2.5,
};

export const save = () => {
  const { kit, ord, done, ck, color } = S;
  try { localStorage.setItem(KEY, JSON.stringify({ kit, ord, done, ck, color })); } catch { /* ไม่เป็นไร */ }
};
