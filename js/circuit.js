// จุดต่อทั้งหมดของวงจร ใช้ร่วมกันทั้งภาพ 3D ขั้นตอน และตาราง แก้ที่นี่ที่เดียว
//
// ชื่อจุด:  j1 = รูเบรดบอร์ดคอลัมน์ j แถว 1     +1 / -1 = รางไฟ
//          e:5V = ขาบนบอร์ด ESP32-C3           m:AO = ขาบนโมดูล MQ-3
//          p:B2 = รูแผ่นไข่ปลาแถว B ช่อง 2
import { S } from './state.js';

export const RED = '#d8322b', BLACK = '#23272e', YELLOW = '#f2b411', GREEN = '#1f9d58';
const wire = (id, c, cn, a, b, an, bn) => ({ id, k: 'wire', c, cn, a, b, an, bn });
const res = (id, v, a, b, an, bn, s) => ({ id, k: 'res', v, a, b, an, bn, s });

// ลำดับขา MQ-3 ไล่จากฝั่งที่ใกล้ ESP32 บนเบรดบอร์ด
export const pinOrder = () => S.ord === 'vcc' ? ['VCC', 'GND', 'DO', 'AO'] : ['AO', 'DO', 'GND', 'VCC'];
export const mqRows = () => Object.fromEntries(pinOrder().map((n, i) => [n, 20 + i]));

export const breadboard = () => {
  const m = mqRows(), only10 = S.kit === '10', ar = only10 ? 22 : 18;
  return [
    wire('w5v', RED, 'แดง', 'j1', '+1', 'ขา 5V', 'ราง +'),
    wire('wg', BLACK, 'ดำ', 'j2', '-2', 'ขา G', 'ราง −'),
    wire('wvcc', RED, 'แดง', '+' + m.VCC, 'e' + m.VCC, 'ราง +', 'MQ-3 VCC'),
    wire('wgnd', BLACK, 'ดำ', '-' + m.GND, 'e' + m.GND, 'ราง −', 'MQ-3 GND'),
    wire('wao', YELLOW, 'เหลือง', 'e' + m.AO, 'f' + ar, 'MQ-3 AO', 'แถว ' + ar),
    ...(only10 ? [
      res('r3', 10, 'h22', 'h18', 'แถว 22', 'แถว 18', 'rtop'),
      res('r1', 10, 'g18', 'g13', 'แถว 18', 'แถว 13', 'rtop'),
      res('r2', 10, 'j18', 'j13', 'แถว 18', 'แถว 13', 'rtop'),
    ] : [res('r1', 15, 'g18', 'g13', 'แถว 18', 'แถว 13', 'rtop')]),
    res('rbot', 10, 'h13', 'h9', 'แถว 13', 'แถว 9'),
    { id: 'cap', k: 'cap', a: 'i13', b: 'i9', an: 'แถว 13', bn: 'แถว 9' },
    wire('wg9', BLACK, 'ดำ', 'j9', '-9', 'แถว 9', 'ราง −'),
    wire('wio', GREEN, 'เขียว', 'f13', 'h5', 'แถว 13', 'ขา 3 (GPIO3)'),
  ];
};

export const device = () => {
  const only10 = S.kit === '10';
  return [
    ...(only10 ? [
      res('pr3', 10, 'p:A2', 'p:A7', 'รับจาก AO', 'จุดกลาง', 'prtop'),
      res('pr1', 10, 'p:B2', 'p:B7', 'จุดร่วม', 'จุดกลาง', 'prtop'),
      res('pr2', 10, 'p:C2', 'p:C7', 'จุดร่วม', 'จุดกลาง', 'prtop'),
    ] : [res('pr1', 15, 'p:B2', 'p:B7', 'จุดร่วม', 'รับจาก AO', 'prtop')]),
    res('prbot', 10, 'p:D2', 'p:D7', 'จุดร่วม', 'กราวด์'),
    { id: 'pcap', k: 'cap', a: 'p:E2', b: 'p:E7', an: 'จุดร่วม', bn: 'กราวด์' },
    wire('d3', GREEN, 'เขียว', 'p:F2', 'e:3', 'จุดร่วม', 'ESP32 ขา 3'),
    wire('dg', BLACK, 'ดำ', 'p:G7', 'e:G', 'กราวด์', 'ESP32 ขา G'),
    wire('d5v', RED, 'แดง', 'e:5V', 'm:VCC', 'ESP32 ขา 5V', 'MQ-3 VCC'),
    wire('dgm', BLACK, 'ดำ', 'p:F7', 'm:GND', 'กราวด์', 'MQ-3 GND'),
    wire('dao', YELLOW, 'เหลือง', only10 ? 'p:A1' : 'p:B8', 'm:AO', 'รับจาก AO', 'MQ-3 AO'),
  ];
};

// สายในแขนพับ: หัว USB-C ในแขน ไปหัว USB-C ตัวในที่เสียบบอร์ด ต่อชื่อตรงกันทุกเส้น
export const usbLink = [['VBUS', 'แดง', RED], ['GND', 'ดำ', BLACK], ['D+', 'เขียว', GREEN], ['D−', 'ขาว', '#f4f4f0']];

// แนวบัดกรีเชื่อมใต้แผ่นไข่ปลา
export const bridges = () => S.kit === '10' ? [
  { n: 'จุดร่วม', c: GREEN, h: ['B2', 'C2', 'D2', 'E2', 'F2'] },
  { n: 'กราวด์', c: '#6d7785', h: ['D7', 'E7', 'F7', 'G7'] },
  { n: 'จุดกลาง', c: '#9a6bd0', h: ['A7', 'B7', 'C7'] },
  { n: 'AO', c: YELLOW, h: ['A1', 'A2'] },
] : [
  { n: 'จุดร่วม', c: GREEN, h: ['B2', 'C2', 'D2', 'E2', 'F2'] },
  { n: 'กราวด์', c: '#6d7785', h: ['D7', 'E7', 'F7', 'G7'] },
  { n: 'AO', c: YELLOW, h: ['B7', 'B8'] },
];

export const spot = p => p[0] === '+' ? 'ราง + แถว ' + p.slice(1)
  : p[0] === '-' ? 'ราง − แถว ' + p.slice(1)
  : p.startsWith('p:') ? 'รู ' + p.slice(2)
  : p.startsWith('e:') ? 'ขา ' + p.slice(2)
  : p.startsWith('m:') ? p.slice(2) : p;
export const what = c => c.k === 'wire' ? 'สายสี' + c.cn : c.k === 'cap' ? 'ตัวเก็บประจุ 100 nF (104)' : `ตัวต้านทาน ${c.v} kΩ`;
export const color = c => c.k === 'wire' ? c.c : c.k === 'cap' ? '#e08a1e' : '#d9b88a';
