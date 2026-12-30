"""Compile and verify esp32_kiosk fullscreen QR-only layout & camera-free invariants."""
import os
from pathlib import Path
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
ino_source = (ROOT / 'esp32_kiosk/esp32_kiosk.ino').read_text(encoding='utf-8')
qr_header = (ROOT / 'esp32_kiosk/qr_display.h').read_text(encoding='utf-8')

# 1. Static invariants on executable code (strip C++ comments first): no split-screen camera worker or ESP32-CAM stream polling
strip_comments = lambda s: re.sub(r'//[^\n]*|/\*.*?\*/', '', s, flags=re.S)
ino_code = strip_comments(ino_source)
qr_code = strip_comments(qr_header)
for forbidden in ('cameraCaptureWorker', 'drawSplitCameraLayout', 'drawSplitCameraFrame', ':82/stream', ':80/capture', 'SPLIT_CAM_W', 'SPLIT_QR_W'):
    assert forbidden not in ino_code, f'Forbidden split-camera symbol in esp32_kiosk.ino: {forbidden}'
    assert forbidden not in qr_code, f'Forbidden split-camera symbol in qr_display.h: {forbidden}'

assert 'drawFullscreenQRCode' in ino_source
assert '/checkin.html?t=' in ino_source
assert 'vTaskDelay(pdMS_TO_TICKS(1000))' in ino_source

# 2. Extract and compile production computeFullscreenQrLayout with MSVC
struct_match = re.search(r'struct QrFullscreenLayout \{.*?\};', qr_header, re.S).group()
func_match = re.search(r'inline QrFullscreenLayout computeFullscreenQrLayout\(.*?^}', qr_header, re.M | re.S).group()

cpp_src = f"""
#include <cassert>
#include <cstdio>

#define KIOSK_LCD_W 320
#define KIOSK_LCD_H 240
#define KIOSK_QR_QUIET_MARGIN 8

{struct_match}
{func_match}

int main() {{
  // Version 6 QR (41x41 modules, typical for 89-char checkin.html?t=<uuid>)
  auto v6 = computeFullscreenQrLayout(41, 320, 240);
  assert(v6.scale == 5);
  assert(v6.qrPixelSize == 205);
  assert(v6.offsetX == (320 - 205) / 2);
  assert(v6.offsetY == (240 - 205) / 2);
  assert(v6.offsetY >= KIOSK_QR_QUIET_MARGIN);
  assert(v6.offsetX >= KIOSK_QR_QUIET_MARGIN);

  // Version 5 QR (37x37 modules)
  auto v5 = computeFullscreenQrLayout(37, 320, 240);
  assert(v5.scale == 6);
  assert(v5.qrPixelSize == 222);
  assert(v5.offsetX == (320 - 222) / 2);
  assert(v5.offsetY == (240 - 222) / 2);

  // Version 4 QR (33x33 modules)
  auto v4 = computeFullscreenQrLayout(33, 320, 240);
  assert(v4.scale == 6);
  assert(v4.qrPixelSize == 198);
  assert(v4.offsetX == 61 && v4.offsetY == 21);

  puts("PASS fullscreen QR layout centered on 320x240 with integer module scaling & quiet zone");
  return 0;
}}
"""

vswhere = Path(os.environ.get('ProgramFiles(x86)', 'C:/Program Files (x86)')) / 'Microsoft Visual Studio/Installer/vswhere.exe'
vs = subprocess.check_output([
    str(vswhere), '-latest', '-products', '*', '-requires',
    'Microsoft.VisualStudio.Component.VC.Tools.x86.x64', '-property', 'installationPath'
], text=True).strip()
assert vs, 'MSVC tools required'

with tempfile.TemporaryDirectory(prefix='kiosk-qr-layout-') as temp:
    work = Path(temp)
    (work / 'qr_layout.cpp').write_text(cpp_src, encoding='utf-8')
    script = work / 'check.cmd'
    script.write_text(
        f'@echo off\ncall "{vs}\\Common7\\Tools\\VsDevCmd.bat" -arch=x64 >nul\n'
        'cl /nologo /std:c++17 /EHsc qr_layout.cpp /Fe:qr_layout.exe\n'
        'if errorlevel 1 exit /b 1\nqr_layout.exe\n',
        encoding='utf-8'
    )
    subprocess.run(['cmd.exe', '/d', '/c', str(script)], cwd=work, check=True)
print('PASS static camera-free & 1000ms Supabase QR sync invariants')
