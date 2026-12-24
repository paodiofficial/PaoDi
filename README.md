# เว็บสอนประกอบดองเกิล PaoDi

## เปิดดูในเครื่อง
เว็บแยกเป็นหลายไฟล์ ดับเบิลคลิก `index.html` ตรงๆ จะไม่ขึ้น ให้เลือกวิธีใดวิธีหนึ่ง

- **VS Code:** ติดตั้งส่วนเสริม Live Server แล้วคลิกขวาที่ `index.html` เลือก Open with Live Server
- **Python:** เปิดเทอร์มินัลในโฟลเดอร์นี้ พิมพ์ `python -m http.server 8000` แล้วเข้า http://localhost:8000

ต้องต่ออินเทอร์เน็ต เพราะโหลด three.js กับฟอนต์จากภายนอก

## เอาขึ้น Vercel
สร้างโปรเจกต์ใหม่จากโฟลเดอร์นี้ เลือก Framework Preset เป็น **Other** ไม่ต้องมีคำสั่ง build

## ไฟล์ไหนทำอะไร
| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` | โครงหน้าเว็บ |
| `css/style.css` | สีและการจัดวาง |
| `js/main.js` | จุดเริ่มต้น เปิดข้อความก่อนแล้วค่อยโหลด 3D |
| `js/circuit.js` | จุดต่อทั้งหมดของวงจร แก้ที่นี่แล้วภาพ ขั้นตอน และตารางเปลี่ยนตาม |
| `js/lessons/device.js` | เนื้อหาบทเครื่องจริงใส่เคส |
| `js/lessons/breadboard.js` | เนื้อหาบทเบรดบอร์ด |
| `js/ui.js`, `js/panels.js`, `js/blocks.js`, `js/state.js` | ปุ่ม แท็บ และการจำความคืบหน้า |
| `js/stage/stage.js` | กล้อง แสง และการเคลื่อนไหว |
| `js/stage/device.js`, `breadboard.js`, `parts.js`, `materials.js` | โมเดล 3D |
| `case/*.stl` | เคสสำหรับพิมพ์ ภาพในเว็บใช้ไฟล์เดียวกันนี้ |
| `case/paodi_case.scad` | ต้นแบบเคส แก้ขนาดได้ด้วย OpenSCAD |
| `firmware/paodi_dongle_c3.ino` | โค้ดสำหรับบอร์ด |

## ส่งออก STL ใหม่หลังแก้ขนาด
เปิด `paodi_case.scad` แก้ `part="all"` เป็น `"base"`, `"lid"` หรือ `"cap"` กด F6 แล้ว F7
`lid` และ `cap` ที่ส่งออกมาเองจะหันแบบประกอบแล้ว ให้พลิกคว่ำในโปรแกรมสไลซ์ก่อนพิมพ์
