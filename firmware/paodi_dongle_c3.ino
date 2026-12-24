/*
 * ============================================================================
 *  PaoDi Dongle - เฟิร์มแวร์สำหรับ ESP32-C3 SuperMini + โมดูล MQ-3
 *  เวอร์ชัน 1.0.0   (ใช้คู่กับแอป PaoDi บน Android)
 * ============================================================================
 *
 *  ตั้งค่าใน Arduino IDE (เมนู Tools)
 *    Board            : "Nologo ESP32C3 Super Mini"  หรือ  "ESP32C3 Dev Module"
 *    USB CDC On Boot  : Enabled      <-- สำคัญมาก
 *    Port             : พอร์ตที่โผล่ขึ้นมาตอนเสียบบอร์ด
 *
 *  การต่อสาย
 *    MQ-3 VCC  -> ขา 5V ของบอร์ด
 *    MQ-3 GND  -> ขา G (GND)
 *    MQ-3 AO   -> [R 15k] -> จุดร่วม -> ขา 3 (GPIO3)
 *                            จุดร่วม -> [R 10k]  -> GND
 *                            จุดร่วม -> [C 100nF] -> GND   (ลดสัญญาณรบกวน)
 *    MQ-3 DO   -> ไม่ต้องต่อ
 *
 *    ห้ามต่อ AO เข้า GPIO3 ตรงๆ เพราะ AO ออกได้ถึง 5V แต่ขาบอร์ดรับได้แค่ 3.3V
 *
 *  ข้อมูลที่ส่งออกทาง USB
 *    ADC:<0-4095>   ประมาณ 10 บรรทัดต่อวินาที  (แอปอ่านบรรทัดนี้)
 *    # ...          ข้อความสำหรับคนอ่าน         (แอปข้ามบรรทัดนี้)
 *
 *  พิมพ์คำสั่งใน Serial Monitor ได้
 *    i = ดูสถานะ     v = เปิด/ปิด การแสดงแรงดันทุก 1 วินาที
 *
 *  ไฟ LED บนบอร์ด
 *    กะพริบช้า = กำลังอุ่นเซนเซอร์ | ติดค้าง = พร้อมใช้ | กะพริบเร็ว = ต่อสายผิดปกติ
 *
 *  อุปกรณ์นี้ใช้คัดกรองเบื้องต้นเท่านั้น ห้ามใช้ตัดสินว่าขับรถได้
 *  การแปลงค่าเป็น mg% อยู่ในแอป (lib/config/calibration_config.dart)
 * ============================================================================
 */

#include <Arduino.h>
#include "driver/gpio.h"

#if !CONFIG_IDF_TARGET_ESP32C3
#error "เลือกบอร์ดผิด: ไปที่ Tools > Board แล้วเลือก Nologo ESP32C3 Super Mini หรือ ESP32C3 Dev Module"
#endif
#if !ARDUINO_USB_CDC_ON_BOOT
#error "ไปที่ Tools > USB CDC On Boot แล้วเลือก Enabled ไม่อย่างนั้นจะไม่มีข้อมูลออกทาง USB-C"
#endif

// ---------------------------------------------------------------------------
// ค่าที่ปรับได้
// ---------------------------------------------------------------------------
const char FW_VERSION[] = "1.0.0";

const int SENSOR_PIN = 3;   // GPIO3 = ADC1  (ใช้ได้เฉพาะ GPIO0, 1, 3, 4)
const int LED_PIN    = 8;   // LED บนบอร์ด SuperMini ติดเมื่อเป็น LOW

// ต้องตรงกับ calibration_config.dart ในแอป
const float APP_REFERENCE_MV = 2500.0f;                    // ADC 4095 = 2.5V
const float DIVIDER_RATIO    = 10.0f / (15.0f + 10.0f);    // 0.4

const uint32_t REPORT_MS  = 100;     // ส่งค่าทุก 100 ms
const uint32_t SAMPLE_MS  = 2;       // อ่านเซนเซอร์ทุก 2 ms แล้วเฉลี่ย
const uint32_t WARM_UP_MS = 60000;   // เวลาอุ่น (มีผลกับไฟ LED เท่านั้น แอปจับเวลาเอง)

// ช่วงแรงดันที่ GPIO3 ที่ถือว่าปกติ
// ถ้าเซนเซอร์ของคุณให้ค่าในอากาศสะอาดต่ำกว่านี้จริงๆ ให้ลด PIN_MIN_MV ลง
const int PIN_MIN_MV = 15;     // ต่ำกว่านี้ = ไม่มีสัญญาณ (สายหลุด/ไม่มีไฟ 5V)
const int PIN_MAX_MV = 2350;   // สูงกว่านี้ = วงจรแบ่งแรงดันผิด (ปกติไม่เกิน 2000)

const uint32_t PROBE_MS     = 2000;  // ตรวจสายที่ GPIO3 ทุก 2 วินาที
const int      FLOATING_MV  = 2500;  // เปิด pull-up แล้วแรงดันสูงกว่านี้ = ไม่มีสายต่อ
const int      BAD_TO_FAULT = 10;    // ผิดปกติติดกัน 1 วินาที จึงแจ้งเตือน
const int      GOOD_TO_OK   = 5;     // ปกติติดกัน 0.5 วินาที จึงเริ่มส่งค่าใหม่

// ---------------------------------------------------------------------------
// ตัวแปรภายใน
// ---------------------------------------------------------------------------
enum Fault { FAULT_NONE, FAULT_NO_SIGNAL, FAULT_TOO_HIGH, FAULT_FLOATING };

const int MAX_SAMPLES = 64;
int samples[MAX_SAMPLES];
int sampleCount = 0;

Fault activeFault = FAULT_NONE;
bool  pinFloating = false;
int   badCount    = 0;
int   goodCount   = 0;

int  lastPinMv = 0;
int  lastAdc   = 0;
bool verbose   = false;

uint32_t lastSampleMs = 0, lastReportMs = 0, lastProbeMs = 0;
uint32_t lastVerboseMs = 0, lastFaultMsgMs = 0;

// ---------------------------------------------------------------------------
// อ่านเซนเซอร์
// ---------------------------------------------------------------------------

// เรียงค่าแล้วตัดค่าต่ำสุดและสูงสุดอย่างละ 1/4 ก่อนเฉลี่ย
// แอปใช้ "ค่าสูงสุด" ระหว่างเป่า จึงต้องกันไม่ให้สัญญาณกระชากหลุดไปเป็นผลวัด
int trimmedMean(int *v, int n) {
  if (n <= 0) return 0;
  for (int i = 1; i < n; i++) {
    int x = v[i], j = i - 1;
    while (j >= 0 && v[j] > x) { v[j + 1] = v[j]; j--; }
    v[j + 1] = x;
  }
  int cut = n / 4;
  long sum = 0;
  for (int i = cut; i < n - cut; i++) sum += v[i];
  return (int)(sum / (n - 2 * cut));
}

// แปลง mV ที่ผ่านการคาลิเบรตจากโรงงานของชิป เป็นสเกล 0-4095 ที่แอปใช้
int pinMvToAdc(int mv) {
  long adc = lroundf(mv * 4095.0f / APP_REFERENCE_MV);
  return (int)constrain(adc, 0L, 4095L);
}

// เปิด pull-up ในชิปชั่วครู่: ถ้ามี R 10k ลง GND แรงดันจะขยับเล็กน้อย
// ถ้าไม่มีอะไรต่ออยู่ แรงดันจะพุ่งขึ้นใกล้ 3.3V
bool probeFloating() {
  gpio_pullup_en((gpio_num_t)SENSOR_PIN);
  delay(15);
  int mv = analogReadMilliVolts(SENSOR_PIN);
  gpio_pullup_dis((gpio_num_t)SENSOR_PIN);
  delay(10);                       // รอให้แรงดันกลับมาเท่าเดิม
  return mv > FLOATING_MV;
}

// ---------------------------------------------------------------------------
// ข้อความ
// ---------------------------------------------------------------------------
const char *faultText(Fault f) {
  switch (f) {
    case FAULT_NO_SIGNAL: return "ERR no signal: check MQ-3 5V, GND, AO and the 15k resistor";
    case FAULT_TOO_HIGH:  return "ERR voltage too high at GPIO3: UNPLUG NOW, check the 15k/10k divider";
    case FAULT_FLOATING:  return "ERR nothing connected to GPIO3: check the wire and the 10k resistor to GND";
    default:              return "OK";
  }
}

void printStatus() {
  uint32_t up = millis();
  Serial.printf("# PaoDi dongle fw %s\n", FW_VERSION);
  Serial.printf("# status : %s\n", faultText(activeFault));
  Serial.printf("# GPIO3  : %d mV   MQ-3 AO: about %d mV   ADC: %d\n",
                lastPinMv, (int)lroundf(lastPinMv / DIVIDER_RATIO), lastAdc);
  Serial.printf("# warm-up: %s (%lu s since power on)\n",
                up >= WARM_UP_MS ? "done" : "heating", (unsigned long)(up / 1000));
}

void handleCommands() {
  while (Serial.available() > 0) {
    int c = Serial.read();
    if (c == 'i' || c == 'I') printStatus();
    if (c == 'v' || c == 'V') {
      verbose = !verbose;
      Serial.printf("# verbose %s\n", verbose ? "on" : "off");
    }
  }
}

// ---------------------------------------------------------------------------
// ตรวจความผิดปกติและส่งค่า
// ---------------------------------------------------------------------------
Fault classify(int mv) {
  if (pinFloating)     return FAULT_FLOATING;
  if (mv > PIN_MAX_MV) return FAULT_TOO_HIGH;
  if (mv < PIN_MIN_MV) return FAULT_NO_SIGNAL;
  return FAULT_NONE;
}

void report(uint32_t now) {
  lastPinMv = trimmedMean(samples, sampleCount);
  sampleCount = 0;
  lastAdc = pinMvToAdc(lastPinMv);

  Fault f = classify(lastPinMv);
  if (f == FAULT_NONE) {
    badCount = 0;
    if (activeFault != FAULT_NONE && ++goodCount >= GOOD_TO_OK) {
      activeFault = FAULT_NONE;
      Serial.print("# OK signal is back\n");
    }
  } else {
    goodCount = 0;
    if (badCount < BAD_TO_FAULT) badCount++;
    if (badCount >= BAD_TO_FAULT) {
      bool changed = (f != activeFault);
      activeFault = f;
      if (changed || now - lastFaultMsgMs >= 2000) {
        lastFaultMsgMs = now;
        Serial.printf("# %s (GPIO3 = %d mV)\n", faultText(f), lastPinMv);
      }
    }
  }

  // ตอนผิดปกติจะไม่ส่งค่าเลย แอปจะขึ้นว่าไม่มีข้อมูล
  // ถ้าส่ง ADC:0 แทน แอปจะเข้าใจว่า "ไม่มีแอลกอฮอล์" ซึ่งอันตราย
  if (f == FAULT_NONE && activeFault == FAULT_NONE) {
    Serial.printf("ADC:%d\n", lastAdc);
  }

  if (verbose && now - lastVerboseMs >= 1000) {
    lastVerboseMs = now;
    Serial.printf("# GPIO3 %d mV, AO about %d mV\n",
                  lastPinMv, (int)lroundf(lastPinMv / DIVIDER_RATIO));
  }
}

void updateLed(uint32_t now) {
  bool on;
  if (activeFault != FAULT_NONE) on = (now / 100) % 2;    // กะพริบเร็ว
  else if (now < WARM_UP_MS)     on = (now / 500) % 2;    // กะพริบช้า
  else                           on = true;               // พร้อมใช้
  digitalWrite(LED_PIN, on ? LOW : HIGH);
}

// ---------------------------------------------------------------------------
void setup() {
  setCpuFrequencyMhz(80);          // ลดกระแส เหลือไฟจากมือถือให้ฮีตเตอร์ MQ-3
  digitalWrite(LED_PIN, HIGH);
  pinMode(LED_PIN, OUTPUT);

  Serial.begin(115200);            // USB ในตัวของ C3 ไม่สนใจค่า baud
  // ไม่ใช้ while(!Serial) เพราะอาจค้างเมื่อเสียบกับมือถือ

  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);                  // วัดได้ประมาณ 0-2.5V
  analogReadMilliVolts(SENSOR_PIN);                // เปิดใช้ ADC ก่อนตรวจสาย
  pinFloating = probeFloating();

  printStatus();
  lastSampleMs = lastReportMs = lastProbeMs = millis();
}

void loop() {
  uint32_t now = millis();

  if (now - lastSampleMs >= SAMPLE_MS) {
    lastSampleMs = now;
    if (sampleCount < MAX_SAMPLES) {
      samples[sampleCount++] = analogReadMilliVolts(SENSOR_PIN);
    }
  }

  if (now - lastReportMs >= REPORT_MS && sampleCount > 0) {
    lastReportMs = now;
    report(now);
    if (now - lastProbeMs >= PROBE_MS) {
      lastProbeMs = now;
      pinFloating = probeFloating();
    }
  }

  handleCommands();
  updateLed(now);
  delay(1);
}
