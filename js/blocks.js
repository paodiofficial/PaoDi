// ชิ้นส่วนหน้าเว็บเล็กๆ ที่บทเรียนใช้ร่วมกัน
import { S } from './state.js';
import { color, spot, what } from './circuit.js';

export const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export const box = c => `<div class="conn"><div><small>${c.an}</small><b>${spot(c.a)}</b></div>
<svg viewBox="0 0 24 24"><path d="M3 12h18M14 5l7 7-7 7"/></svg><div><small>${c.bn}</small><b>${spot(c.b)}</b></div>
<div class="w"><i style="background:${color(c)}"></i>${what(c)}</div></div>`;

export const warn = (title, body) => `<div class="warn"><b>${title}</b> ${body}</div>`;

export const chk = (id, text, note = '') => `<label class="chk"><input type="checkbox" id="ck-${id}" data-ck="${id}" ${S.ck[id] ? 'checked' : ''}><span>${text}${note ? `<small>${note}</small>` : ''}</span></label>`;

export const seg = (key, options) => `<div class="seg">${options.map(([v, t]) => `<button data-set="${key}:${v}" aria-pressed="${S[key] === v}">${t}</button>`).join('')}</div>`;

export const kitPicker = () => seg('kit', [['15', 'มี 15k และ 10k'], ['10', 'มีแต่ 10k (4 ตัว)']]);

const BAND = { ดำ: '#1b1b1b', น้ำตาล: '#7a3f16', แดง: '#d32626', ส้ม: '#f0801a', เขียว: '#2a9a48', ทอง: '#c9a227' };
export const resistor = (bands, name, note) => `<svg viewBox="0 0 120 34" role="img" aria-label="แถบสี ${bands.join(' ')}"><path d="M0 17H120" stroke="#98a1ab" stroke-width="3"/><rect x="22" y="5" width="76" height="24" rx="10" fill="#e3c597"/>${bands.map((c, i) => `<rect x="${[34, 47, 60, 82][i]}" y="5" width="7" height="24" fill="${BAND[c]}"/>`).join('')}</svg><div><b>${name}</b><small>${bands.join(' ')}${note ? '<br>' + note : ''}</small></div>`;

export const file = (path, name, note) => `<button data-file="${path}"><span>${name}<br><small>${note}</small></span><b>บันทึก</b></button>`;
