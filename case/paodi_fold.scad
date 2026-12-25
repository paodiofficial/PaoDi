// เคส PaoDi แบบพับ: แขน USB-C อยู่ปลายหนึ่ง ท่อเป่าอยู่อีกปลาย พับแล้วเรียบเสมอผิวเคส  หน่วย มม.
// แกน X = ความยาว (แขน USB ที่ x=0, ท่อเป่าที่ x=L)  Y = ความกว้าง  Z = ความสูง
part = "all";       // shell ฝาครอบ | tray ถาดล่าง | tube ท่อเป่า | usbarm แขน USB | usbcover ฝาแขน USB
fn=96;
aU=0; aT=0;         // องศาที่กาง 0-90 ใช้ดูและตรวจการชน

// *** วัดของจริงก่อนพิมพ์ ***
esp_l=22.5; esp_w=18; esp_under=9;     // บอร์ด ESP32-C3 SuperMini และที่ว่างใต้บอร์ดสำหรับขา
usb_in=9;                              // ที่ว่างหน้าบอร์ดสำหรับหัว USB-C ด้านใน (นับจากปากช่องเสียบ)
con_l=14; con_w=10.6; con_h=5.2;       // แผ่นหัว USB-C ตัวผู้ในแขน: ยาว กว้าง สูง
plug_l=6.65; plug_w=8.34; plug_h=2.56; // ส่วนโลหะของหัว USB-C
mq_l=32; mq_w=20; mq_back=8;           // แผ่นโมดูล MQ-3 (บางร้านกว้าง 22)
sensor_d=20; sensor_u=20; sensor_h=14;
bore=5.2;                              // รูลมในท่อเป่า
fit=0.25;                              // ระยะเผื่อระหว่างฝาครอบกับถาด
hinge=0.3;                             // ระยะเผื่อบานพับ เพิ่มเป็น 0.4 ถ้าฝืด

// ---- ปกติไม่ต้องแก้ ----
wall=2; wi=2.6; fl=2; W=49.8; H=fl+mq_w+3; r=6; R=4; roof=2; pcb=1.6; esp_pcb=1.2;
RU=6.4; RT=5.2; ah=10;                                    // ครึ่งความกว้างของแขนและท่อ, ความสูง
yp=8.6;                                                   // แนวจุดหมุน = กึ่งกลางเซนเซอร์
x1=2*RU+hinge+0.2;  x2=x1+1.8;                            // ผนังหลังร่องแขน USB
ex=x2+usb_in+1; mn=ex+esp_l+2.2+mq_back; mu=yp-sensor_u;
x3=mn+pcb+sensor_h+2.4; x4=x3+1.6; L=x4+0.2+hinge+2*RT;   // ผนังหน้าเซนเซอร์และร่องท่อ
ze=fl+esp_under; zu=ze+esp_pcb+1.6; zs=fl+0.2; zc=zs+mq_w/2;
z0=zc-ah/2-hinge; z1=zc+ah/2+hinge;                       // พื้นและเพดานของร่อง
px=x2+1.5; py=-11.95;
$fn=fn;

module plan(o){ translate([r,-W/2+r]) offset(r=max(r-o,0.5)) offset(delta=min(0,r-o-0.5)) square([L-2*r,W-2*r]); }
module body(o,top,rr,foot=0){ hull(){
  if(foot>0) linear_extrude(0.01) plan(o+foot);
  translate([0,0,foot]) linear_extrude(0.01) plan(o);
  for(a=[0:5:45]) translate([0,0,top-rr*sin(45)+rr*sin(a)-0.01]) linear_extrude(0.01) plan(o+rr*(1-cos(a))); } }
module xr(a,b){ translate([a,-W]) square([b-a,2*W]); }
module mod(){ translate([mn,mu,0]) mirror([1,-1,0]) children(); }
module atU(){ translate([RU,yp,zc]) children(); }
module atT(){ translate([L-RT,yp,zc]) children(); }

// ร่องเก็บแขน: ก้นโค้งตามจุดหมุน และมีที่ว่างให้แขนกางออกจนสุดที่ 90 องศา
module groove(end){ RR=end?RT:RU; xc=end?L-RT:RU; q=RR+hinge;
  translate([xc,yp]) circle(q);
  if(end) translate([x4,-W]) square([L-x4+1,W+yp]); else translate([-1,tipU-plug_l-0.85]) square([x1+1,yp-tipU+plug_l+0.85]);   // มุมเคสปิดปลายหัวโลหะไว้
  if(end) translate([xc,yp-1]) square([RT+1,q+1]); else translate([-1,yp-1]) square([RU+1,q+1]); }
module rails(o){ offset(delta=o) for(e=[0,1]) intersection(){ plan(0); groove(e); } }
module plate(o){ intersection(){ plan(wall+fit-o); xr(x2-0.6-o,x3+0.6+o); } offset(delta=o) intersection(){ plan(wall+fit); union(){ translate([x1-3,-20]) square([6,22]); translate([x3-2,-20]) square([6,22]); } } rails(o); }
module ring(a,b,h){ linear_extrude(h) intersection(){ difference(){ plan(a); plan(b); } xr(x2+1,x3-1); } }
module pick(){ translate([ex+5,0,0]) cube([12,W,30]); translate([mn+pcb+4,0,0]) cube([8,W,30]); translate([mn-4,-W,0]) cube([13,W,30]); }
module slots(n,p,w,h){ for(i=[0:n-1]) translate([(i-(n-1)/2)*p,0,0]) hull() for(s=[-1,1]) translate([0,0,s*(h-w)/2]) rotate([90,0,0]) cylinder(d=w,h=12,center=true,$fn=24); }
module bump(){ sphere(d=1.6,$fn=24); }

module shell(){
  difference(){
    union(){
      difference(){ body(0,H,R,0.6);
        intersection(){ translate([0,0,fl]) body(wi,H-roof-fl,1.4); linear_extrude(H) xr(x2,x3); }      // โพรงใส่บอร์ด
        translate([0,0,-1]) linear_extrude(fl+1.01) plate(fit);
        translate([0,0,-1]) linear_extrude(z1+1) { groove(0); groove(1); }                             // ร่องเก็บแขนทั้งสอง
      }
      intersection(){ translate([0,0,1]) linear_extrude(H-2) plan(1); union(){
        mod() for(u=[0.5,27.8]) translate([u,-1.7,zs+mq_w-2.4]) cube([3.5,3.9,H]);                      // กดขอบบนโมดูล
        translate([ex+1.5,yp-4,ze+esp_pcb+3.45]) cube([3.5,8,H]); } }                                  // กดช่อง USB ไม่ให้บอร์ดยก
      for(p=[[RU,0],[L-RT,1]]) translate([p[0],yp,z1-1.8]) cylinder(d=4,h=2.5);                        // เดือยบานพับด้านบน
    }
    mod() translate([-0.3,-0.2,-1]) cube([mq_l+0.6,pcb+0.4,zs+mq_w+1.3]);
    translate([x1-1,yp-4.5,fl]) cube([x2-x1+2,9,zc+2.6-fl]);                                           // ช่องสายไฟจากแขน USB
    translate([x3-1,yp,zc]) rotate([0,90,0]) cylinder(d=bore+0.8,h=x4-x3+2);                           // ช่องลมเข้าหน้าเซนเซอร์
    for(s=[-1,1]) translate([mn+pcb+sensor_h/2+2,s*W/2,zc]) slots(3,3.2,1.4,10);                        // ช่องลมออก
    intersection(){ translate([0,0,fl+3.4]) ring(wi-0.55,wi+1,1.3); pick(); }
  }
  for(p=[RU,L-RT]) translate([p,yp,z1+0.35]) for(s=[45]) rotate(s) translate([3.6,0,0]) bump();         // ปุ่มล็อกจังหวะพับ/กาง
}

module tray(){
  difference(){
    union(){ linear_extrude(fl) plate(0);
      intersection(){ body(0,H,R,0.6); linear_extrude(z0) rails(0); }                                  // ขอบล่างใต้ร่องแขน
      for(p=[RU,L-RT]) translate([p,yp,z0-1]) cylinder(d=4,h=2.8); }                                   // เดือยบานพับด้านล่าง
    mod() for(i=[0:3]) translate([sensor_u-7+i*4.5-0.9,pcb+2,-1]) cube([1.8,sensor_h-3,fl+2]);
    translate([ex+12,yp,-0.01]) linear_extrude(0.5) mirror([0,1]) text("PaoDi",size=6,font="Liberation Sans:style=Bold",halign="center",valign="center");
  }
  intersection(){ pick(); union(){ ring(wi+fit,wi+fit+1.3,fl+4.6); translate([0,0,fl+3.6]) ring(wi-0.3,wi+fit+1,0.8); } }
  translate([0,yp,0]){
    translate([ex+2,-5.4,1]) cube([esp_l-2,10.8,ze-1]);
    translate([ex+esp_l+0.3,-5.4,1]) cube([1.4,10.8,ze+1]);
    for(s=[-1,1]){ for(x=[ex+3,ex+esp_l-6]) translate([x,s>0?esp_w/2+0.3:-esp_w/2-1.8,0]) cube([3,1.5,ze+esp_pcb]);
      translate([ex-1.5,s*7.7-1.4,0]) cube([1.3,2.8,ze+esp_pcb]); } }
  for(x=[px+0.6,px+17.6],s=[-1,1]) translate([x,py+s*7.5-1.5,0]) cube([2.4,3,fl+2.6]);
  mod() difference(){
    union(){ translate([30.7,-1.7,0]) cube([2.8,3.9,fl+12]); translate([-0.9,-1.7,0]) cube([2.2,3.9,fl+4.4]); }
    translate([-0.2,-0.15,zs]) cube([mq_l+0.4,pcb+0.3,50]); }
}

// รูปร่างแขนตอนพับ ตัดตามผิวเคสจึงเรียบเสมอกัน   end: 0 = USB, 1 = ท่อ
module armshape(end,tip){ RR=end?RT:RU; xc=end?L-RT:RU;
  intersection(){ translate([0,0,zc-ah/2]) linear_extrude(ah) intersection(){ plan(0.05); union(){ translate([xc,yp]) circle(RR); translate([xc-RR,tip]) square([2*RR,yp-tip]); } } body(0.02,H,R,0.6); } }
module dimples(end){ xc=end?L-RT:RU; for(k=[0,end?-90:90]) translate([xc,yp,zc+ah/2+0.5]) rotate(45+k) translate([3.6,0,0]) bump(); }
module pinhole(end){ xc=end?L-RT:RU; for(s=[-1,1]) translate([xc,yp,zc+s*(ah/2-0.95+0.5)]) cylinder(d=4.4,h=2.9,center=true); }
module tube0(){ difference(){ armshape(1,-W/2-1); pinhole(1); dimples(1);
  translate([L-RT,yp+RT+1,zc]) rotate([90,0,0]) cylinder(d=bore,h=W+20);
  translate([L+0.45,-W/2+9,zc]) cube([1.8,7,3],center=true); } }                                       // ร่องเกี่ยวเล็บ
tipU=yp-RU-con_l-3;                                        // ปลายพลาสติกของแขน
module usbcav(){ translate([RU-con_w/2,tipU+1.6,zc-con_h/2]) cube([con_w,yp-tipU-1.6,30]);
  translate([RU,yp,zc-con_h/2]) cylinder(r=RU-1.1,h=30);
  translate([RU,yp,zc-con_h/2]) linear_extrude(con_h) polygon([[0,-4.5],[12,-4.5],[12,12],[-4.5,12],[-4.5,0],[0,0]]);  // ช่องสายไฟ ใช้ได้ทั้งตอนพับและกาง
  translate([RU-plug_w/2-0.15,tipU-1,zc-plug_h/2-0.15]) cube([plug_w+0.3,4,30]); }
module usbfull(){ difference(){ armshape(0,tipU); pinhole(0); dimples(0); translate([-0.45,tipU+9,zc]) cube([1.8,7,3],center=true); } }
module usbarm0(){ difference(){ usbfull(); usbcav(); translate([0,0,zc+con_h/2]) linear_extrude(30) square([200,200],center=true); } }
module usbcover0(){ difference(){ union(){ intersection(){ usbfull(); translate([-50,-50,zc+con_h/2]) cube([200,200,30]); }
    translate([RU-con_w/2+0.15,tipU+1.8,zc+con_h/2-0.8]) cube([con_w-0.3,con_l-1,1]);                   // ลิ้นกดหัว USB
    translate([RU-plug_w/2,tipU+0.05,zc+plug_h/2+0.1]) cube([plug_w,1.4,con_h/2-plug_h/2]); }
    pinhole(0); } }
module turnU(a){ translate([RU,yp,0]) rotate(-a) translate([-RU,-yp,0]) children(); }
module turnT(a){ translate([L-RT,yp,0]) rotate(a) translate([-L+RT,-yp,0]) children(); }
module metal(){ translate([RU,tipU+1,zc]) rotate([90,0,0]) hull() for(s=[-1,1]) translate([s*(plug_w-plug_h)/2,0,0]) cylinder(d=plug_h,h=plug_l+1); }

module parts(){
  translate([ex,yp-esp_w/2,ze+0.02]) cube([esp_l,esp_w,esp_pcb]);
  translate([ex-1,yp-4.5,ze+esp_pcb]) cube([7.4,9,3.2]);
  for(s=[-1,1]) translate([ex+1.1,yp+s*7.62-1.27,ze-8.6]) cube([20.4,2.54,8.6]);
  translate([ex-1-usb_in+0.3,yp-5.5,zu-3]) cube([usb_in-0.4,11,6]);                                     // หัว USB ด้านใน
  translate([px,py-9.3,fl+2.65]) cube([21,18.6,1.6]);
  mod(){ translate([0,0.01,zs+0.02]) cube([mq_l,pcb,mq_w]);
    translate([sensor_u,pcb,zc]) rotate([-90,0,0]) cylinder(d=sensor_d,h=sensor_h);
    translate([-8.5,pcb/2-1.3,zc-5.1]) cube([8.5,2.6,10.2]);
    translate([3.6,-7,zc+1]) cube([9.5,7,6]); }
}
module arms(){ turnU(aU){ usbarm0(); usbcover0(); metal(); } turnT(aT) tube0(); }
up=0;
if(part=="shell") translate([0,0,H]) mirror([0,0,1]) mirror([0,1,0]) shell();
if(part=="tray") tray();
if(part=="tube") translate([0,0,-zc+ah/2]) tube0();
if(part=="usbarm") translate([0,0,-zc+ah/2]) usbarm0();
if(part=="usbcover") translate([0,0,zc+ah/2]) mirror([0,0,1]) mirror([0,1,0]) usbcover0();
if(part=="hit") intersection(){ union(){ shell(); tray(); } parts(); }
if(part=="hit2") intersection(){ shell(); tray(); }
if(part=="arms") intersection(){ union(){ shell(); tray(); } arms(); }
if(part=="armparts") intersection(){ parts(); arms(); }
if(part=="slide") intersection(){ translate([0,0,up]) shell(); union(){ parts(); tray(); arms(); } }
if(part=="cov") intersection(){ usbarm0(); union(){ usbcover0(); metal(); } }
if(part=="proud") difference(){ arms(); translate([0,0,-0.01]) body(0,H+0.02,R,0.6); }                  // แขนพับแล้วยื่นเลยผิวไหม
if(part=="all"){ tray(); arms(); translate([0,0,25]) shell(); }
echo(DIM=[L,W,H],ex=ex,mn=mn,mu=mu,px=px,zc=zc,z0=z0,z1=z1,x1=x1,x2=x2,x3=x3,x4=x4,tipU=tipU,plugtip=tipU-plug_l);
