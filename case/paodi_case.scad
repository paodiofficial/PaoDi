// เคสดองเกิล PaoDi : ESP32-C3 SuperMini + โมดูล MQ-3 + แผ่นไข่ปลาวงจรแบ่งแรงดัน
// หน่วยเป็นมิลลิเมตร  แกน X = ความยาว (USB อยู่ที่ x=0)  Y = ความกว้าง  Z = ความสูง
//
// *** วัดของจริงก่อนพิมพ์ แล้วแก้ค่าในกลุ่มนี้ ***
esp_l     = 22.5;  // ยาวบอร์ด ESP32-C3 SuperMini
esp_w     = 18;    // กว้างบอร์ด
esp_under = 9;     // ที่ว่างใต้บอร์ด เผื่อขา header ที่บัดกรีมาแล้ว
usb_w     = 13;    // ช่องเสียบสาย USB-C: ต้องกว้างกว่าหัวพลาสติกของสาย
usb_h     = 7.6;
mq_l      = 32;    // ยาวแผ่นโมดูล MQ-3
mq_w      = 20;    // กว้างแผ่นโมดูล (บางร้าน 22)
mq_under  = 8;     // ที่ว่างใต้โมดูล เผื่อตัวปรับค่าสีน้ำเงิน
sensor_d  = 20;    // เส้นผ่านศูนย์กลางตัวเซนเซอร์
sensor_x  = 20;    // จากขอบแผ่นฝั่งขา ถึงกึ่งกลางเซนเซอร์
sensor_h  = 14;    // ความสูงเซนเซอร์เหนือแผ่น (ใส่ได้ไม่เกิน 16)
straw_d   = 6;     // หลอดที่จะใช้เป่า
fit       = 0.25;  // ระยะเผื่อระหว่างชิ้น เพิ่มเป็น 0.35 ถ้าประกอบแล้วคับ

// ---- ค่าของตัวเคส ปกติไม่ต้องแก้ ----
wall = 2; fl = 2; pcb = 1.6; esp_pcb = 1.2; bay = 24; iw = 27;
il = 0.6 + esp_l + bay + mq_l + 0.9;
L = il + 2*wall;  W = iw + 2*wall;  H = 18;  LT = 2;
ex = wall + 0.3;                 // ขอบหน้าบอร์ด ESP
bx = ex + esp_l;                 // เริ่มช่องกลาง
mx = bx + bay;                   // ขอบโมดูลฝั่งขา
cx = mx + sensor_x;              // กึ่งกลางเซนเซอร์
ze = fl + esp_under;  zm = fl + mq_under;
hole_d = sensor_d + 4;           // รูบนฝา
cap_z = max(H+LT+11, zm+pcb+sensor_h+5.4);
$fn = 72;

module slab(x,y,l,w,h,r,c=0){    // กล่องมุมโค้ง ลบมุมล่าง c
  hull(){ for(i=[x+r,x+l-r],j=[y+r,y+w-r]) translate([i,j,0]){ translate([0,0,c]) cylinder(r=r,h=h-c); if(c>0) cylinder(r=r-c,h=c);} } }

module base(){
  difference(){
    slab(0,-W/2,L,W,H,6,1.2);
    translate([0,0,fl]) slab(wall,-iw/2,il,iw,H,4);
    translate([-1,-usb_w/2,ze+esp_pcb+1.6-usb_h/2]) cube([wall+2,usb_w,H]);      // ช่อง USB เปิดบน พิมพ์ได้ไม่ต้องใช้ซัพพอร์ต
    for(i=[0:4]) translate([mx+7+i*4.5,-7,-1]) slab(0,0,1.8,14,fl+2,0.8);        // ช่องลมใต้เซนเซอร์
    for(s=[-1,1],i=[0:4]) translate([cx-10+i*4.5,s*(W/2-wall/2),6]) translate([0,-2,0]) cube([1.8,4,6]);
    for(s=[-1,1]) translate([L*0.28,s*iw/2,H-2]) rotate([0,90,0]) cylinder(r=0.5,h=L*0.44,$fn=12); // ร่องล็อกฝา
  }
  // แท่นรองบอร์ด ESP อยู่ระหว่างขาสองแถว
  translate([ex+2,-5.4,0]) cube([esp_l-2,10.8,ze]);
  translate([bx+0.3,-5.4,0]) cube([1.6,10.8,ze+2]);                              // กันบอร์ดถอยตอนเสียบสาย
  for(s=[-1,1],x=[ex+3,ex+esp_l-6]) translate([x,s>0?esp_w/2+0.3:-iw/2-0.5,0]) cube([3,iw/2+0.5-esp_w/2-0.3,ze+esp_pcb]);
  // ขาตั้งแผ่นไข่ปลา
  for(x=[bx+2.6,bx+20.6],s=[-1,1]) translate([x,s*9.6-1.5,0]) cube([2.4,3,fl+2.6]);
  // มุมรองโมดูล MQ-3 พร้อมขอบกันเลื่อน
  for(x=[mx+0.6,mx+mq_l-3.6],s=[-1,1]){
    translate([x,s>0?mq_w/2-2.4:-iw/2-0.5,0]) cube([3,iw/2+0.5-mq_w/2+2.4,zm]);
    translate([x,s>0?mq_w/2+0.3:-iw/2-0.5,0]) cube([3,iw/2+0.5-mq_w/2-0.3,zm+pcb]); }
}

module lid(){
  difference(){
    union(){
      translate([0,0,H+LT]) mirror([0,0,1]) slab(0,-W/2,L,W,LT,6,0.8);
      translate([0,0,H-3]) difference(){                                          // ขอบสวมเข้าในตัวเคส
        slab(wall+fit,-iw/2+fit,il-2*fit,iw-2*fit,3.2,3.8);
        translate([0,0,-1]) slab(wall+1.6,-iw/2+1.6,il-3.2,iw-3.2,6,2.6);
        translate([-1,-usb_w/2-0.6,-1]) cube([8,usb_w+1.2,6]); }
      for(s=[-1,1]) translate([L*0.3,s*(iw/2-fit),H-2]) rotate([0,90,0]) cylinder(r=0.4,h=L*0.4,$fn=12);
      intersection(){ translate([cx,0,H-2]) cylinder(d=hole_d+2.6,h=3); translate([0,-iw/2+fit,0]) cube([L-wall-fit,iw-2*fit,99]); }
      translate([ex+2.5,-4,ze+esp_pcb+3.45]) cube([3.5,8,H-(ze+esp_pcb+3.45)+0.2]); // กดหัว USB ไม่ให้บอร์ดยก
      for(x=[mx+0.8,mx+mq_l-3.2],s=[-1,1]) translate([x,s*(mq_w/2-1.4)-1.2,zm+pcb+0.2]) cube([2.4,2.4,H-(zm+pcb)]);  // กดมุมโมดูล
    }
    translate([cx,0,0]) cylinder(d=hole_d,h=99);
    for(i=[0:3]) translate([ex+9+i*3.6,-5,H-1]) slab(0,0,1.6,10,LT+2,0.7);         // ช่องลมและแสงไฟ LED
    translate([bx+14.6,0,H+LT-0.5]) linear_extrude(1) text("PaoDi",size=6.6,font="Liberation Sans:style=Bold",halign="center",valign="center");
  }
}

module cap(){                     // ฝาครอบเป่า ถอดล้างได้ เปลี่ยนหลอดทุกคน
  zt = cap_z; top = H+LT; sz = zt-1.8-straw_d/2-0.6;
  difference(){
    union(){
      hull() for(p=[[0,hole_d+6],[19,straw_d+7]]) translate([cx+p[0],0,0]){           // ทรงหยดน้ำ ปลายเรียวเป็นก้านเสียบหลอด
        translate([0,0,top+0.05]) cylinder(d=p[1],h=zt-top-1.65);
        translate([0,0,top+0.05]) cylinder(d=p[1]-3.2,h=zt-top-0.05); }
      translate([cx,0,top-3.6]) cylinder(d=hole_d-2*fit,h=4);
    }
    translate([cx,0,0]) cylinder(d=sensor_d+1.5,h=top+1);
    translate([cx,0,top+0.9]) cylinder(d1=sensor_d+1.5,d2=hole_d+2,h=1.2);
    translate([cx,0,top+2]) cylinder(d=hole_d+2,h=zt-1.8-top-2);
    translate([cx,0,sz]) rotate([0,90,0]) cylinder(d=straw_d-1.6,h=60);
    translate([cx+hole_d/2+2.6,0,sz]) rotate([0,90,0]) cylinder(d=straw_d+0.4,h=60);       // บ่ากันหลอดดันไปชนเซนเซอร์
    for(a=[120:20:240]) rotate_about(a) translate([hole_d/2-2,-1.1,top+4]) cube([8,2.2,4.2]);   // ลมออก
  }
}
module rotate_about(a){ translate([cx,0,0]) rotate([0,0,a]) children(); }

// ชิ้นส่วนจำลอง ใช้ตรวจว่าไม่ชนเคส
module parts(){
  translate([ex,-esp_w/2,ze+0.02]) cube([esp_l,esp_w,esp_pcb]);
  translate([ex-1,-4.5,ze+esp_pcb]) cube([7.4,9,3.2]);
  for(s=[-1,1]) translate([ex+1.1,s*7.62-1.27,ze-8.6]) cube([20.4,2.54,8.6]);
  translate([ex-1-12,-6,ze+esp_pcb+1.6-3.25]) cube([12,12,6.5]);
  translate([bx+2.2,-9.3,fl+2.65]) cube([21,18.6,1.6]);
  translate([mx,-mq_w/2,zm+0.02]) cube([mq_l,mq_w,pcb]);
  translate([cx,0,zm+pcb]) cylinder(d=sensor_d,h=sensor_h);
  translate([mx-8.5,-5.1,zm+pcb/2-1.3]) cube([8.5,10.2,2.6]);
  translate([mx+3.6,2,zm-7]) cube([9.5,6,7]);
}
part="all";
if(part=="base") base();
if(part=="lid") lid();
if(part=="cap") cap();
if(part=="hit") intersection(){ union(){base();lid();cap();} parts(); }
if(part=="hit2") union(){ intersection(){base();lid();} intersection(){lid();cap();} intersection(){base();cap();} }
if(part=="all"){ base(); translate([0,0,25]) lid(); translate([0,0,45]) cap(); }
if(part=="info") echo(L=L,W=W,cx=cx,mx=mx,bx=bx,ex=ex,ze=ze,zm=zm,cap_z=cap_z,sz=cap_z-1.8-straw_d/2-0.6);
