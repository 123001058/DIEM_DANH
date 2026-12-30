#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <TFT_eSPI.h>
#include "qrcode.h"
#include "qr_display.h"

// =============================================================================
// ESP32 KIOSK GOC - CHE DO CHI HIEN THI DUY NHAT MA QR TOAN MAN HINH (320x240)
// - Bo chia doi 2 man hinh (bo khung Camera AI & bo cot phu)
// - Tat ket noi ESP32-CAM (:82/stream, :80/capture) de khong nghen Wi-Fi
// - Can giua ma QR phong to toi da chieu cao 240px, dong bo Supabase moi 1000ms
// =============================================================================

// 1. Thong tin WiFi & Web
const char* ssid = "Robocon Sinh Vien";
const char* password = "tamsotam";
const char* web_domain = "https://123001058.github.io/DIEM_DANH";

// 2. Thong tin Supabase Cloud
const char* supabase_url = "https://nhjkpknhybenkxwadvzv.supabase.co/rest/v1/rpc/get_open_session";
const char* supabase_key = "sb_publishable_h1nRwciz_rOgnD88ZCnkIw_v0Czf1L8";

TFT_eSPI tft = TFT_eSPI();

// Trang thai hien thi tren LCD (chi Core 1 xu ly)
bool noOpenSessionVisible = false;

// Bien dong bo an toan giua Task Supabase (Core 0) va Loop ve LCD (Core 1)
portMUX_TYPE qrStateMux = portMUX_INITIALIZER_UNLOCKED;
volatile bool pendingQrFlag = false;
volatile bool pendingNoSessionFlag = false;
char pendingQrText[160] = "";
bool initialSessionChecked = false;

TaskHandle_t supaTaskHandle = NULL;

void drawNoOpenSession() {
  tft.fillScreen(TFT_BLACK);
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.drawCentreString("CHUA MO PHIEN", tft.width() / 2, 92, 2);
  tft.drawCentreString("DIEM DANH", tft.width() / 2, 120, 2);
}

// =============================================================================
// TASK (Core 0): Polling Supabase Cloud moi 1000ms (khong lam dung hinh LCD)
// =============================================================================
void supabasePollWorker(void* pvParameters) {
  WiFiClientSecure client;
  HTTPClient http;
  client.setInsecure();
  client.setTimeout(2500);

  String currentSessionId = "";
  String currentQrToken = "";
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

          if (sessionId != currentSessionId) {
            currentSessionId = sessionId;
            currentQrToken = "";
          }

          if (qrToken != currentQrToken) {
            currentQrToken = qrToken;
            String qrUrl = String(web_domain) + "/checkin.html?t=" + qrToken;
            Serial.println("[KIOSK QR] Cap nhat ma QR: " + qrUrl);

            portENTER_CRITICAL(&qrStateMux);
            snprintf(pendingQrText, sizeof(pendingQrText), "%s", qrUrl.c_str());
            pendingQrFlag = true;
            pendingNoSessionFlag = false;
            portEXIT_CRITICAL(&qrStateMux);
          }
        } else if (!err) {
          if (currentSessionId != "" || currentQrToken != "" || !initialSessionChecked) {
            initialSessionChecked = true;
            Serial.println("[KIOSK QR] Chua mo phien diem danh");
            currentSessionId = "";
            currentQrToken = "";

            portENTER_CRITICAL(&qrStateMux);
            pendingNoSessionFlag = true;
            pendingQrFlag = false;
            portEXIT_CRITICAL(&qrStateMux);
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
        Serial.println("[KIOSK QR] Mat WiFi -> Thu ket noi lai...");
        WiFi.reconnect();
      }
    }

    vTaskDelay(pdMS_TO_TICKS(1000));
  }
}

// =============================================================================
// SETUP & LOOP (Core 1 - Noi duy nhat ve TFT LCD)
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

  Serial.println("\n[KIOSK QR] WiFi OK! IP: " + WiFi.localIP().toString());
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
  bool shouldDrawQr = false;
  bool shouldDrawNoSession = false;
  char qrTextCopy[sizeof(pendingQrText)] = "";

  portENTER_CRITICAL(&qrStateMux);
  if (pendingQrFlag) {
    pendingQrFlag = false;
    shouldDrawQr = true;
    memcpy(qrTextCopy, pendingQrText, sizeof(qrTextCopy));
  }
  if (pendingNoSessionFlag) {
    pendingNoSessionFlag = false;
    shouldDrawNoSession = true;
  }
  portEXIT_CRITICAL(&qrStateMux);

  if (shouldDrawQr) {
    noOpenSessionVisible = false;
    drawFullscreenQRCode(String(qrTextCopy));
  } else if (shouldDrawNoSession && !noOpenSessionVisible) {
    noOpenSessionVisible = true;
    drawNoOpenSession();
  }

  delay(20);
}
