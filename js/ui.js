// ควบคุมหน้าเว็บ: เปลี่ยนขั้นตอน แท็บ ปุ่ม และส่งข้อมูลให้ภาพ 3D
import { S, save } from './state.js';
import { breadboard, device, bridges, pinOrder } from './circuit.js';
import { esc } from './blocks.js';
import { schematic, table } from './panels.js';
import * as BB from './lessons/breadboard.js';
import * as DEV from './lessons/device.js';

const $ = id => document.getElementById(id);
const MODES = {
  case: { name: 'เครื่องจริงใส่เคส', ...DEV },
  board: { name: 'ทดลองบนเบรดบอร์ด', ...BB },
};
export const COLORS = { white: ['ขาว', '#f1f0ec'], graphite: ['เทาเข้ม', '#3a4049'], yellow: ['เหลือง', '#f4bd2a'], mint: ['ฟ้า', '#63b9dc'] };
const FIRMWARE = 'firmware/paodi_dongle_c3.ino';
const BOARD_URL = 'https://espressif.github.io/arduino-esp32/package_esp32_index.json';

const modeOf = id => MODES.board.STEPS.some(s => s.id === id) ? 'board' : 'case';
const title = s => typeof s.t === 'function' ? s.t() : s.t;
// กันเบราว์เซอร์ตัดคำไทยกลางคำ
const keep = h => h.replace(/ประกอบ/g, 'ประ\u2060กอบ').replace(/ดองเกิล/g, 'ดอง\u2060เกิล').replace(/เบรดบอร์ด/g, 'เบ\u2060รด\u2060บอร์ด');
const now = () => { const mode = modeOf(S.step), M = MODES[mode], i = M.STEPS.findIndex(s => s.id === S.step); return { mode, M, i, s: M.STEPS[i] }; };

let firmware = null;
const loadFirmware = () => firmware ??= fetch(FIRMWARE).then(r => { if (!r.ok) throw Error(r.status); return r.text(); }).catch(e => { firmware = null; throw e; });

// สรุปว่าขั้นนี้ต้องเห็นอะไร แล้วส่งให้ stage.js
const shortSpot = p => p[0] === '+' ? 'ราง +' : p[0] === '-' ? 'ราง −' : p.includes(':') ? p.split(':')[1] : p;
const emit = () => {
  const { mode, M, i, s } = now(), conns = mode === 'case' ? device() : breadboard();
  const on = new Set(mode === 'board' ? ['bb'] : []);
  M.STEPS.forEach((x, k) => { if (s.full || k <= i) (x.add || []).forEach(a => on.add(a)); });
  if (s.full) { on.delete('usb'); on.delete('phone'); }
  const cur = s.full ? [] : s.add || [];
  const lines = conns.filter(c => cur.includes(c.id));
  let tags = typeof s.tags === 'function' ? s.tags() : s.tags || [];
  if (lines.length === 1) tags = [[lines[0].a, shortSpot(lines[0].a), 'a'], [lines[0].b, shortSpot(lines[0].b), 'b']];
  else if (lines.length) tags = mode === 'board' ? [['h22', 'แถว 22', 'a'], ['h18', 'แถว 18', ''], ['h13', 'แถว 13', 'b']] : [['p:A2', 'A2', 'a'], ['p:A7', 'A7', ''], ['p:C2', 'C2', 'b']];
  const scene = { key: s.id, mode, on, cur, conns, bridges: bridges(), order: pinOrder(), view: s.v, focus: mode === 'board' && lines.length === 1 ? [lines[0].a, lines[0].b] : null,
    tags, parts: s.parts ? M.PARTS : null, strips: !!s.strips, explode: s.look ? S.explode : 0, open: s.look ? S.open : s.open ?? 1, xray: !!s.look && S.xray, color: COLORS[S.color][1] };
  window.paodiScene = scene;
  dispatchEvent(new Event('paodi-scene'));
};

const draw = (keepScroll = false) => {
  const { mode, M, i, s } = now(), body = $('body'), y = body.scrollTop;
  body.innerHTML = keep(S.tab === 'sch' ? schematic() : S.tab === 'tbl' ? table(mode)
    : `<div class="where">ขั้นที่ ${i + 1} จาก ${M.STEPS.length}</div><h2>${title(s)}</h2>${s.h()}`);
  body.scrollTop = keepScroll ? y : 0;
  volt();
  if ($('ino')) loadFirmware().then(t => { if ($('ino')) $('ino').textContent = t; }, () => { if ($('ino')) $('ino').textContent = 'โหลดโค้ดไม่สำเร็จ'; });

  document.querySelectorAll('[data-tab]').forEach(t => t.setAttribute('aria-selected', t.dataset.tab === S.tab));
  $('modes').innerHTML = Object.entries(MODES).map(([k, m]) => `<button data-mode="${k}" aria-pressed="${k === mode}">${m.name}</button>`).join('');
  $('prev').disabled = !i;
  $('next').textContent = i === M.STEPS.length - 1 ? (S.done[s.id] ? 'จบแล้ว กลับไปเริ่มต้น' : 'จบบทเรียน') : 'ถัดไป: ' + keep(title(M.STEPS[i + 1]));
  const n = M.STEPS.filter(x => S.done[x.id]).length;
  $('ptxt').textContent = `ทำแล้ว ${n}/${M.STEPS.length} ขั้น`;
  $('pbar').style.width = n / M.STEPS.length * 100 + '%';
  $('lessons').innerHTML = M.LESSONS.map((t, l) => {
    const q = M.STEPS.filter(x => x.l === l), d = q.filter(x => S.done[x.id]).length;
    return `<button class="lesson" data-go="${q[0].id}" aria-current="${s.l === l}"><b>${l + 1}. ${t}</b><span>${d === q.length ? 'ทำครบแล้ว' : `${d}/${q.length} ขั้น`}</span></button>`;
  }).join('');
  $('look').hidden = !s.look;
  $('fold').textContent = S.open ? 'พับเก็บ' : 'กางออก';
  $('explode').value = S.explode; $('xray').checked = S.xray;
  $('colors').innerHTML = Object.entries(COLORS).map(([k, [name, hex]]) => `<button data-color="${k}" aria-label="เคสสี${name}" aria-pressed="${k === S.color}" style="background:${hex}"></button>`).join('');
  emit();
};

const go = (id, push = true) => {
  S.step = id; S.tab = 'step';
  const s = now().s;
  if (s.look) { S.explode = s.explode || 0; S.open = s.open ?? 1; }
  if (push) try { history.replaceState(null, '', '#' + id); } catch { /* บางหน้าต่างไม่ให้เปลี่ยน */ }
  draw();
  const bar = $('lessons'), c = bar.querySelector('[aria-current=true]');
  if (c) bar.scrollTo({ left: c.offsetLeft - 16, behavior: 'smooth' });
  if (innerWidth < 900) { const y = bar.offsetTop + bar.offsetHeight; if (scrollY > y) scrollTo(0, y); }
};
const move = d => {
  const { M, i, s } = now(), last = i === M.STEPS.length - 1;
  if (d < 0) { if (i) go(M.STEPS[i - 1].id); return; }
  const was = S.done[s.id]; S.done[s.id] = 1; save();
  if (last) was ? go(M.STEPS[0].id) : draw(true); else go(M.STEPS[i + 1].id);
};

// ตัวเลื่อนแรงดันในขั้น "ทำไมต้องลดแรงดันก่อน"
const volt = () => {
  if (!$('vout')) return;
  const row = (n, v, bad) => `<div class="v ${bad ? 'bad' : ''}"><span>${n}</span><u><i style="width:${v / 5 * 100}%"></i><s></s></u><b>${v.toFixed(1)} V</b></div>`;
  $('vout').innerHTML = row('ต่อตรง (ห้าม)', S.ao, S.ao > 3.3) + row('ผ่านวงจรแบ่ง', S.ao * 0.4);
};

const flash = (b, text) => { const o = b.innerHTML; b.textContent = text; setTimeout(() => { b.innerHTML = o; }, 2400); };
const copy = async (b, kind) => {
  try { await navigator.clipboard.writeText(kind === 'ino' ? await loadFirmware() : BOARD_URL); flash(b, 'คัดลอกแล้ว'); }
  catch { flash(b, 'คัดลอกไม่ได้ เลือกข้อความเองแทน'); }
};
const download = async (b, path) => {
  const name = path.split('/').pop();
  try {
    if (window.claude?.use) {                       // เปิดเป็นหน้าใน Claude
      const d = await window.claude.use('downloads');
      if (!d) return flash(b.lastElementChild, 'หน้านี้บันทึกไม่ได้');
      await d.save({ filename: name, data: await (await fetch(path)).blob() });
    } else Object.assign(document.createElement('a'), { href: path, download: name }).click();
  } catch { flash(b.lastElementChild, 'ยังไม่ได้บันทึก'); }
};

const onClick = e => {
  const t = e.target.closest('[data-go],[data-mode],[data-tab],[data-set],[data-copy],[data-part],[data-color],[data-file]');
  if (!t) return;
  const d = t.dataset;
  if (d.go) go(d.go);
  else if (d.mode) { const M = MODES[d.mode]; if (d.mode !== now().mode) go((M.STEPS.find(s => !S.done[s.id]) || M.STEPS[0]).id); }
  else if (d.tab) { S.tab = d.tab; draw(); }
  else if (d.set) { const [k, v] = d.set.split(':'); S[k] = v; save(); draw(true); }
  else if (d.color) { S.color = d.color; save(); draw(true); }
  else if (d.copy) copy(t, d.copy);
  else if (d.file) download(t, d.file);
  else if (d.part) {
    if (S.tab !== 'step') { S.tab = 'step'; draw(); }
    const p = now().M.PARTS[d.part];
    $('pinfo').innerHTML = `<div class="conn" style="display:block"><b>${esc(p[0])}</b><br>${esc(p[1])}</div>`;
  }
};
const onInput = e => {
  const t = e.target;
  if (t.id === 'ao') { S.ao = +t.value; volt(); }
  else if (t.id === 'explode') { S.explode = +t.value; emit(); }
  else if (t.id === 'xray') { S.xray = t.checked; emit(); }
  else if (t.dataset.ck) { S.ck[t.dataset.ck] = t.checked; save(); }
};

export const start = () => {
  $('next').onclick = () => move(1);
  $('prev').onclick = () => move(-1);
  $('fold').onclick = () => { S.open = S.open ? 0 : 1; $('fold').textContent = S.open ? 'พับเก็บ' : 'กางออก'; emit(); };
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  addEventListener('keydown', e => {
    if (e.target.closest('input,pre,[role=tab]')) return;
    const { M, i } = now();
    if (e.key === 'ArrowRight' && i < M.STEPS.length - 1) move(1);
    if (e.key === 'ArrowLeft') move(-1);
  });
  const fromHash = () => {
    const id = location.hash.slice(1), known = [...MODES.case.STEPS, ...MODES.board.STEPS].some(s => s.id === id);
    go(known ? id : 'case-overview', false);
  };
  addEventListener('hashchange', fromHash);
  fromHash();
};
