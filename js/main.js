// จุดเริ่มต้นของเว็บ: เปิดส่วนข้อความก่อน แล้วค่อยโหลดภาพ 3D
import { start } from './ui.js';

start();
import('./stage/stage.js').catch(err => {
  console.error(err);
  document.getElementById('load').innerHTML = 'โหลดภาพ 3D ไม่สำเร็จ<br>ใช้แท็บผังวงจรและจุดต่อทั้งหมดแทนได้';
});
