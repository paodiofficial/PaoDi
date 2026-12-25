// แท็บผังวงจร และแท็บจุดต่อทั้งหมด
import { S } from './state.js';
import { breadboard, device, spot, usbLink, what } from './circuit.js';
import { STEPS as BB } from './lessons/breadboard.js';
import { STEPS as DEV } from './lessons/device.js';

// ผังวงจรวาดด้วย SVG
export const schematic=()=>{const b=S.kit==='10',t=(x,y,s,a='start',f=15)=>`<text x="${x}" y="${y}" text-anchor="${a}" font-size="${f}" fill="currentColor">${s}</text>`,R='#e0322b',Y='#d99a00',G='#1fa35b';
const rv=(x,y,l)=>`<rect x="${x-9}" y="${y}" width="18" height="50" rx="3" fill="var(--bg)" stroke="currentColor" stroke-width="2"/>`+l;
return`<h2>ผังวงจร</h2><svg class="sch" viewBox="0 0 440 430" role="img" aria-label="AO ของ MQ-3 ผ่านตัวต้านทาน 15 กิโลโอห์ม เข้า GPIO3 จากจุดนั้นมีตัวต้านทาน 10 กิโลโอห์มและตัวเก็บประจุ 100 นาโนฟารัดลงกราวด์">
<g fill="none" stroke-width="3"><path d="M95 70V28H330V70" stroke="${R}"/><path d="M130 130H215V155" stroke="${Y}"/><path d="M215 205V240M215 240H300M215 240V270M215 252H265V288M330 240H300" stroke="${G}"/><path d="M215 320V390M265 300V390M95 190V390H375V270" stroke="currentColor"/></g>
<g fill="var(--fill)" stroke="currentColor" stroke-width="2"><rect x="20" y="70" width="110" height="120" rx="8"/><rect x="300" y="70" width="125" height="200" rx="8"/></g>
${rv(215,155,'')}${rv(215,270,'')}
<path d="M250 288h30M250 300h30" stroke="currentColor" stroke-width="3"/>
<circle cx="215" cy="240" r="5" fill="${G}"/><circle cx="215" cy="390" r="4" fill="currentColor"/><circle cx="265" cy="390" r="4" fill="currentColor"/>
${t(75,112,'MQ-3','middle',18)}${t(95,88,'VCC','middle',13)}${t(124,135,'AO','end',13)}${t(95,184,'GND','middle',13)}
${t(362,140,'ESP32-C3','middle',18)}${t(330,88,'5V','middle',13)}${t(308,245,'ขา 3',undefined,13)}${t(375,264,'G','middle',13)}
${t(232,176,'15 kΩ')}${b?t(232,194,'= 10k +','start',13)+t(232,210,'10k∥10k','start',13):''}${t(200,300,'10 kΩ','end')}${t(284,310,'100 nF')}
${t(212,20,'5V','middle')}${t(170,412,'GND','middle')}</svg>
<p>แรงดันที่ขา 3 = แรงดัน AO × 10 ÷ (15 + 10) จึงสูงสุดราว 2.0V เมื่อ AO เป็น 5V</p>${b?'<p>∥ หมายถึงต่อขนาน 10k สองตัวขนานกันได้ 5k</p>':''}<p>ขา DO ของ MQ-3 ไม่ต่อ</p>`};

const rows = (list, steps) => list.map(c => {
  const i = steps.findIndex(s => s.add?.includes(c.id));
  return `<tr><td><b>${spot(c.a)}</b><br><span class="where">${c.an}</span></td><td><b>${spot(c.b)}</b><br><span class="where">${c.bn}</span></td><td>${what(c)}</td><td><button data-go="${steps[i].id}">${i + 1}</button></td></tr>`;
}).join('');
const PINS = [['0', '21'], ['1', '20'], ['2', '10'], ['3', '9'], ['4', '8'], ['3V3', '7'], ['G', '6'], ['5V', '5']];

export const usbTable = () => `<h3>สายในแขน USB</h3><table><tr><th>หัวในแขน</th><th>หัวตัวใน</th><th>ใช้</th></tr>${usbLink.map(([n, c]) => `<tr><td><b>${n}</b></td><td><b>${n}</b></td><td>สายสี${c}</td></tr>`).join('')}</table>`;

export const table = mode => `<h2>จุดต่อทั้งหมด</h2><p>แตะเลขขั้นเพื่อกลับไปดูในภาพ</p>
<table><tr><th>จาก</th><th>ไป</th><th>ใช้</th><th>ขั้น</th></tr>${mode === 'case' ? rows(device(), DEV) : rows(breadboard(), BB)}</table>${mode === 'case' ? usbTable() : ''}
<h3>ขาของ ESP32-C3 SuperMini</h3><p>มองจากด้านบน ช่อง USB-C อยู่ล่าง ช่องสีส้มคือขาที่ใช้</p>
<div class="pins">${PINS.map(([a, b], i) => `<span class="${['3', 'G', '5V'].includes(a) ? 'on' : ''}">${a}</span><span class="m">${mode === 'case' ? '' : 'แถว ' + (8 - i)}</span><span>${b}</span>`).join('')}</div>`;
