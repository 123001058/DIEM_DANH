#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <TFT_eSPI.h>
#include "qrcode.h"

// =============================================================================
// ESP32 KIOSK - CHI HIEN MA QR (CON THU 2, KHONG KET NOI ESP32-CAM)
// - Dung cung Supabase Cloud voi con 1 -> Tu dong dong bo ma QR & ten diem danh
// - Khong keo anh tu ESP32-CAM -> Khong xung dot cong :82/stream voi con 1
// - Phong to ma QR het chieu cao man hinh 320x240 (vung trai 224x240)
// =============================================================================

// 1. Thong tin WiFi & Web
const char* ssid = "Robocon Sinh Vien";
const char* password = "tamsotam";
const char* web_domain = "https://123001058.github.io/DIEM_DANH";

// 2. Thong tin Supabase Cloud (chi doc get_open_session, khong ghi de)
const char* supabase_url = "https://nhjkpknhybenkxwadvzv.supabase.co/rest/v1/rpc/get_open_session";
const char* supabase_key = "sb_publishable_h1nRwciz_rOgnD88ZCnkIw_v0Czf1L8";

// 3. Phan vung man hinh LCD 320x240 (Rotation 1 - nam ngang)
// Ben trai: Vung QR to (224x240) | Ben phai: Trang thai & thong bao diem danh (96x240)
#define QR_ZONE_X 0
#define QR_ZONE_Y 0
#define QR_ZONE_W 224
#define QR_ZONE_H 240

#define NOTICE_ZONE_X 224
#define NOTICE_ZONE_Y 0
#define NOTICE_ZONE_W (320 - NOTICE_ZONE_X) // 96 px
#define NOTICE_ZONE_H 240

TFT_eSPI tft = TFT_eSPI();

// Trang thai hien thi (chi Core 1 dung)
bool layoutInitialized = false;
bool noOpenSessionVisible = false;
bool checkinNoticeActive = false;
uint32_t checkinNoticeUntil = 0;

// Bien dong bo giua Task Supabase (Core 0) va Loop ve LCD (Core 1)
volatile bool pendingQrFlag = false;
char pendingQrText[160] = "";

volatile bool pendingCheckinFlag = false;
char pendingCheckinName[64] = "";
char pendingCheckinMssv[16] = "";

volatile bool pendingNoSessionFlag = false;
bool initialSessionChecked = false;

TaskHandle_t supaTaskHandle = NULL;

// =============================================================================
// XU LY CHU TIENG VIET KHONG DAU CHO FONT TFT
// =============================================================================
static char vietnameseBaseLetter(uint32_t cp) {
  if (cp == 0x0110) return 'D';
  if (cp == 0x0111) return 'd';
  if ((cp >= 0x00C0 && cp <= 0x00C5) || cp == 0x0102 || (cp >= 0x1EA0 && cp <= 0x1EB7 && (cp % 2 == 0))) return 'A';
  if ((cp >= 0x00E0 && cp <= 0x00E5) || cp == 0x0103 || (cp >= 0x1EA0 && cp <= 0x1EB7)) return 'a';
  if ((cp >= 0x00C8 && cp <= 0x00CB) || (cp >= 0x1EB8 && cp <= 0x1EC7 && (cp % 2 == 0))) return 'E';
  if ((cp >= 0x00E8 && cp <= 0x00EB) || (cp >= 0x1EB8 && cp <= 0x1EC7)) return 'e';
  if ((cp >= 0x00CC && cp <= 0x00CF) || cp == 0x0128 || (cp >= 0x1EC8 && cp <= 0x1ECB && (cp % 2 == 0))) return 'I';
  if ((cp >= 0x00EC && cp <= 0x00EF) || cp == 0x0129 || (cp >= 0x1EC8 && cp <= 0x1ECB)) return 'i';
  if ((cp >= 0x00D2 && cp <= 0x00D6) || cp == 0x01A0 || (cp >= 0x1ECC && cp <= 0x1EE3 && (cp % 2 == 0))) return 'O';
  if ((cp >= 0x00F2 && cp <= 0x00F6) || cp == 0x01A1 || (cp >= 0x1ECC && cp <= 0x1EE3)) return 'o';
  if ((cp >= 0x00D9 && cp <= 0x00DC) || cp == 0x0168 || cp == 0x01AF || (cp >= 0x1EE4 && cp <= 0x1EF1 && (cp % 2 == 0))) return 'U';
  if ((cp >= 0x00F9 && cp <= 0x00FC) || cp == 0x0169 || cp == 0x01B0 || (cp >= 0x1EE4 && cp <= 0x1EF1)) return 'u';
  if (cp == 0x00DD || (cp >= 0x1EF2 && cp <= 0x1EF9 && (cp % 2 == 0))) return 'Y';
  if (cp == 0x00FD || (cp >= 0x1EF2 && cp <= 0x1EF9)) return 'y';
  return 0;
}

static String nameForTft(const String& utf8Name) {
  String result;
  result.reserve(utf8Name.length());
  for (size_t i = 0; i < utf8Name.length();) {
    uint8_t first = static_cast<uint8_t>(utf8Name[i++]);
    uint32_t cp = first;
    if ((first & 0xE0) == 0xC0 && i < utf8Name.length()) {
      cp = ((first & 0x1F) << 6) | (static_cast<uint8_t>(utf8Name[i++]) & 0x3F);
    } else if ((first & 0xF0) == 0xE0 && i + 1 < utf8Name.length()) {
      cp = ((first & 0x0F) << 12) |
           ((static_cast<uint8_t>(utf8Name[i++]) & 0x3F) << 6) |
           (static_cast<uint8_t>(utf8Name[i++]) & 0x3F);
    } else if (first >= 0x80) {
      result += '?';
      continue;
    }
    char base = vietnameseBaseLetter(cp);
    if (base) result += base;
    else if (cp < 0x80) result += static_cast<char>(cp);
    else result += '?';
  }
  result.trim();
  result.toUpperCase();
  return result;
}

// =============================================================================
// HAM VE GIAO DIEN (CHI GOI TU CORE 1)
// =============================================================================
static void displayLargeQrCallback(esp_qrcode_handle_t qrcode) {
  int size = esp_qrcode_get_size(qrcode);

  // De vien trang (Quiet Zone) toi thieu 12px moi ben cho dien thoai bat QR cuc nhanh
  int scale = (QR_ZONE_W - 16) / size;
  int scaleH = (QR_ZONE_H - 16) / size;
  if (scaleH < scale) scale = scaleH;
  if (scale < 1) scale = 1;

  int qrPixelSize = size * scale;
  int offsetX = QR_ZONE_X + (QR_ZONE_W - qrPixelSize) / 2;
  int offsetY = QR_ZONE_Y + (QR_ZONE_H - qrPixelSize) / 2;

  tft.fillRect(QR_ZONE_X, QR_ZONE_Y, QR_ZONE_W, QR_ZONE_H, TFT_WHITE);

  for (int y = 0; y < size; y++) {
    int py = offsetY + y * scale;
    for (int x = 0; x < size; x++) {
      if (esp_qrcode_get_module(qrcode, x, y)) {
        tft.fillRect(offsetX + x * scale, py, scale, scale, TFT_BLACK);
      }
    }
  }

  tft.drawFastVLine(QR_ZONE_W - 1, 0, 240, TFT_NAVY);
}

static void drawLargeQRCode(const String& text) {
  esp_qrcode_config_t cfg = {
    .display_func = displayLargeQrCallback,
    .max_qrcode_version = 10,
    .qrcode_ecc_level = ESP_QRCODE_ECC_MED
  };
  esp_qrcode_generate(&cfg, text.c_str());
}

static void drawIdleNoticePanel() {
  tft.fillRect(NOTICE_ZONE_X, NOTICE_ZONE_Y, NOTICE_ZONE_W, NOTICE_ZONE_H, TFT_BLACK);
  tft.drawFastVLine(NOTICE_ZONE_X - 1, 0, 240, TFT_NAVY);

  int cx = NOTICE_ZONE_X + NOTICE_ZONE_W / 2;

  tft.setTextColor(TFT_CYAN, TFT_BLACK);
  tft.drawCentreString("LH-NaviX", cx, 20, 2);

  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.drawCentreString("QR KIOSK", cx, 44, 2);

  tft.drawFastHLine(NOTICE_ZONE_X + 8, 72, NOTICE_ZONE_W - 16, TFT_DARKGREY);

  tft.setTextColor(TFT_GREEN, TFT_BLACK);
  tft.drawCentreString("SAN SANG", cx, 92, 2);

  tft.setTextColor(TFT_YELLOW, TFT_BLACK);
  tft.drawCentreString("QUET MA", cx, 128, 2);
  tft.drawCentreString("DIEM DANH", cx, 148, 2);

  tft.drawFastHLine(NOTICE_ZONE_X + 8, 184, NOTICE_ZONE_W - 16, TFT_DARKGREY);

  tft.setTextColor(TFT_LIGHTGREY, TFT_BLACK);
  tft.drawCentreString("Tram QR #2", cx, 204, 1);
}

static void drawCheckinNoticePanel(const String& rawName, const String& rawMssv) {
  String studentName = nameForTft(rawName);
  String mssv = rawMssv;
  mssv.trim();

  tft.fillRect(NOTICE_ZONE_X, NOTICE_ZONE_Y, NOTICE_ZONE_W, NOTICE_ZONE_H, TFT_BLACK);
  tft.drawFastVLine(NOTICE_ZONE_X - 1, 0, 240, TFT_GREEN);

  int cx = NOTICE_ZONE_X + NOTICE_ZONE_W / 2;

  tft.fillRoundRect(NOTICE_ZONE_X + 4, 8, NOTICE_ZONE_W - 8, 38, 4, TFT_DARKGREEN);
  tft.setTextColor(TFT_WHITE, TFT_DARKGREEN);
  tft.drawCentreString("DA DIEM", cx, 12, 2);
  tft.drawCentreString("DANH", cx, 28, 2);

  // Tach tu va wrap vua khung 96px
  int font = 2;
  int maxLineW = NOTICE_ZONE_W - 8;
  String words[8];
  int wordCount = 0;
  int startIdx = 0;
  while (startIdx < (int)studentName.length() && wordCount < 8) {
    int spaceIdx = studentName.indexOf(' ', startIdx);
    if (spaceIdx == -1) {
      words[wordCount++] = studentName.substring(startIdx);
      break;
    }
    words[wordCount++] = studentName.substring(startIdx, spaceIdx);
    startIdx = spaceIdx + 1;
  }

  String lines[4];
  int lineCount = 0;
  for (int i = 0; i < wordCount; i++) {
    if (lineCount == 0 && lines[0].length() == 0) {
      lines[0] = words[i];
    } else if (lineCount < 4) {
      String testLine = lines[lineCount] + " " + words[i];
      if (tft.textWidth(testLine, font) <= maxLineW) {
        lines[lineCount] = testLine;
      } else {
        lineCount++;
        if (lineCount < 4) lines[lineCount] = words[i];
      }
    }
  }
  if (lineCount < 4 && lines[lineCount].length() > 0) lineCount++;

  tft.setTextColor(TFT_YELLOW, TFT_BLACK);
  int startY = 58 + (84 - lineCount * 20) / 2;
  if (startY < 54) startY = 54;
  for (int i = 0; i < lineCount; i++) {
    tft.drawCentreString(lines[i], cx, startY + i * 20, font);
  }

  if (mssv.length() > 0) {
    tft.setTextColor(TFT_CYAN, TFT_BLACK);
    tft.drawCentreString(mssv, cx, 150, 1);
  }

  tft.drawFastHLine(NOTICE_ZONE_X + 8, 170, NOTICE_ZONE_W - 16, TFT_DARKGREY);
  tft.setTextColor(TFT_GREEN, TFT_BLACK);
  tft.drawCentreString("HOP LE", cx, 184, 2);

  tft.setTextColor(TFT_LIGHTGREY, TFT_BLACK);
  tft.drawCentreString("Quet tiep...", cx, 214, 1);
}

static void drawNoOpenSession() {
  tft.fillScreen(TFT_BLACK);
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.drawCentreString("CHUA MO PHIEN", tft.width() / 2, 92, 2);
  tft.drawCentreString("DIEM DANH", tft.width() / 2, 120, 2);
  tft.setTextColor(TFT_DARKGREY, TFT_BLACK);
  tft.drawCentreString("LH-NaviX QR Kiosk #2", tft.width() / 2, 200, 1);
}

// =============================================================================
// TASK (Core 0): Polling Supabase Cloud moi 1 giay
// =============================================================================
void supabasePollWorker(void* pvParameters) {
  WiFiClientSecure client;
  HTTPClient http;
  client.setInsecure();
  client.setTimeout(2500);

  String currentSessionId = "";
  String currentQrToken = "";
  String lastCheckinId = "";
  uint32_t lastReconnectAttemptMs = 0;

  while (true) {
    if (WiFi.status() == WL_CONNECTED) {
      if (!http.connected()) {
        http.begin(client, supabase_url);
        http.setReuse(true);
        http.setTimeout(2500);
      }

      http.addHeader("apikey", supabase_key);
      http.addHeader("Authorization", String("Bearer ") + supabase_key);
      http.addHeader("Content-Type", "application/json");

      int httpCode = http.POST("{}");

      if (httpCode == HTTP_CODE_OK) {
        String payload = http.getString();
        JsonDocument doc;
        DeserializationError err = deserializeJson(doc, payload);

        if (!err && doc["id"].is<String>() && doc["qr_token"].is<String>()) {
          initialSessionChecked = true;
          String sessionId = doc["id"].as<String>();
          String qrToken = doc["qr_token"].as<String>();

          String latestCheckinId = "";
          String latestCheckinName = "";
          String latestCheckinMssv = "";
          if (doc["last_checkin"].is<JsonObjectConst>()) {
            JsonObjectConst latestCheckin = doc["last_checkin"];
            if (latestCheckin["id"].is<String>()) latestCheckinId = latestCheckin["id"].as<String>();
            if (latestCheckin["name"].is<String>()) latestCheckinName = latestCheckin["name"].as<String>();
            if (latestCheckin["mssv"].is<String>()) latestCheckinMssv = latestCheckin["mssv"].as<String>();
          }

          bool newSession = (sessionId != currentSessionId);
          if (newSession) {
            currentSessionId = sessionId;
            currentQrToken = "";
            lastCheckinId = latestCheckinId;
          }

          if (!newSession && latestCheckinId.length() > 0 && latestCheckinId != lastCheckinId) {
            lastCheckinId = latestCheckinId;
            if (latestCheckinName.length() > 0) {
              Serial.println("[QR #2] Vua diem danh: " + latestCheckinName + " (" + latestCheckinMssv + ")");
              snprintf(pendingCheckinName, sizeof(pendingCheckinName), "%s", latestCheckinName.c_str());
              snprintf(pendingCheckinMssv, sizeof(pendingCheckinMssv), "%s", latestCheckinMssv.c_str());
              asm volatile("" ::: "memory");
              pendingCheckinFlag = true;
            }
          }

          if (qrToken != currentQrToken) {
            currentQrToken = qrToken;
            String qrUrl = String(web_domain) + "/checkin.html?t=" + qrToken;
            Serial.println("[QR #2] Cap nhat ma QR: " + qrUrl);
            snprintf(pendingQrText, sizeof(pendingQrText), "%s", qrUrl.c_str());
            asm volatile("" ::: "memory");
            pendingQrFlag = true;
          }
        } else if (!err) {
          if (currentSessionId != "" || currentQrToken != "" || !initialSessionChecked) {
            initialSessionChecked = true;
            Serial.println("[QR #2] Chua mo phien diem danh");
            currentSessionId = "";
            currentQrToken = "";
            lastCheckinId = "";
            pendingNoSessionFlag = true;
          }
        }
      } else if (httpCode < 0) {
        http.end();
      }
    } else {
      http.end();
      uint32_t now = millis();
      if (now - lastReconnectAttemptMs >= 5000) {
        lastReconnectAttemptMs = now;
        Serial.println("[QR #2] Mat WiFi -> Thu ket noi lai...");
        WiFi.reconnect();
      }
    }

    vTaskDelay(pdMS_TO_TICKS(1000));
  }
}

// =============================================================================
// SETUP & LOOP (Core 1)
// =============================================================================
void setup() {
  Serial.begin(115200);

  tft.init();
  tft.setRotation(1);
  tft.invertDisplay(true); // Man hinh IPS
  tft.fillScreen(TFT_BLACK);
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.drawCentreString("Ket noi WiFi...", tft.width() / 2, 100, 2);

  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(400);
    Serial.print(".");
  }
  WiFi.setSleep(false);

  Serial.println("\n[QR #2] WiFi OK! IP: " + WiFi.localIP().toString());
  tft.fillScreen(TFT_BLACK);
  tft.drawCentreString("Dang tai ma QR...", tft.width() / 2, 100, 2);

  xTaskCreatePinnedToCore(
    supabasePollWorker,
    "SupaWorker",
    6144,
    NULL,
    1,
    &supaTaskHandle,
    0
  );
}

void loop() {
  uint32_t now = millis();

  if (pendingQrFlag) {
    pendingQrFlag = false;
    if (noOpenSessionVisible || !layoutInitialized) {
      noOpenSessionVisible = false;
      layoutInitialized = true;
      checkinNoticeActive = false;
      drawIdleNoticePanel();
    }
    drawLargeQRCode(String(pendingQrText));
  }

  if (pendingCheckinFlag) {
    pendingCheckinFlag = false;
    if (!noOpenSessionVisible && layoutInitialized) {
      drawCheckinNoticePanel(String(pendingCheckinName), String(pendingCheckinMssv));
      checkinNoticeActive = true;
      checkinNoticeUntil = now + 2500;
    }
  }

  if (checkinNoticeActive && static_cast<int32_t>(now - checkinNoticeUntil) >= 0) {
    checkinNoticeActive = false;
    drawIdleNoticePanel();
  }

  if (pendingNoSessionFlag) {
    pendingNoSessionFlag = false;
    if (!noOpenSessionVisible) {
      noOpenSessionVisible = true;
      layoutInitialized = false;
      checkinNoticeActive = false;
      drawNoOpenSession();
    }
  }

  delay(20);
}
