#pragma once
#include <Arduino.h>
#include <TFT_eSPI.h>
#include "qrcode.h"

extern TFT_eSPI tft;

// Man hinh LCD Kiosk 320x240 (nam ngang - Rotation 1):
// Hien thi DUY NHAT ma QR can chinh giua toan man hinh tren nen trang sach se,
// bo vach chia doi va bo khung Camera AI.
#define KIOSK_LCD_W 320
#define KIOSK_LCD_H 240
#define KIOSK_QR_QUIET_MARGIN 8 // Vien trang toi thieu 8px moi canh

struct QrFullscreenLayout {
  int scale;
  int qrPixelSize;
  int offsetX;
  int offsetY;
};

inline QrFullscreenLayout computeFullscreenQrLayout(int moduleCount, int screenW = KIOSK_LCD_W, int screenH = KIOSK_LCD_H) {
  QrFullscreenLayout out = {1, moduleCount, 0, 0};
  if (moduleCount <= 0) return out;

  int usableW = screenW - KIOSK_QR_QUIET_MARGIN * 2;
  int usableH = screenH - KIOSK_QR_QUIET_MARGIN * 2;
  int scaleW = usableW / moduleCount;
  int scaleH = usableH / moduleCount;
  int scale = (scaleH < scaleW) ? scaleH : scaleW;
  if (scale < 1) scale = 1;

  int qrPixelSize = moduleCount * scale;
  out.scale = scale;
  out.qrPixelSize = qrPixelSize;
  out.offsetX = (screenW - qrPixelSize) / 2;
  out.offsetY = (screenH - qrPixelSize) / 2;
  return out;
}

// Callback ve duy nhat ma QR can giua toan man hinh 320x240 (Integer Scaling)
inline void displayFullscreenQrCallback(esp_qrcode_handle_t qrcode) {
  int size = esp_qrcode_get_size(qrcode);
  QrFullscreenLayout layout = computeFullscreenQrLayout(size, tft.width(), tft.height());

  tft.startWrite();
  tft.fillScreen(TFT_WHITE);

  for (int y = 0; y < size; y++) {
    int py = layout.offsetY + y * layout.scale;
    for (int x = 0; x < size; x++) {
      if (esp_qrcode_get_module(qrcode, x, y)) {
        tft.fillRect(layout.offsetX + x * layout.scale, py, layout.scale, layout.scale, TFT_BLACK);
      }
    }
  }
  tft.endWrite();
}

inline void drawFullscreenQRCode(const String& text) {
  esp_qrcode_config_t cfg = {
    .display_func = displayFullscreenQrCallback,
    .max_qrcode_version = 10,
    .qrcode_ecc_level = ESP_QRCODE_ECC_MED
  };
  esp_qrcode_generate(&cfg, text.c_str());
}
