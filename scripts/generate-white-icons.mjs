import { writeFileSync } from "node:fs";
import { join } from "node:path";

function clamp(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function setPixel(buffer, width, x, y, r, g, b) {
  if (x < 0 || y < 0 || x >= width || y >= width) return;
  const index = (y * width + x) * 3;
  buffer[index] = clamp(r);
  buffer[index + 1] = clamp(g);
  buffer[index + 2] = clamp(b);
}

function fillCircle(buffer, width, cx, cy, radius, color) {
  const [r, g, b] = color;
  const r2 = radius * radius;
  for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y++) {
    for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) setPixel(buffer, width, x, y, r, g, b);
    }
  }
}

function fillEllipse(buffer, width, cx, cy, rx, ry, color) {
  const [r, g, b] = color;
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) setPixel(buffer, width, x, y, r, g, b);
    }
  }
}

function fillHeart(buffer, width, cx, cy, scale, color) {
  const [r, g, b] = color;
  const size = Math.floor(18 * scale);
  for (let y = -size; y <= size; y++) {
    for (let x = -size; x <= size; x++) {
      const nx = x / (9.5 * scale);
      const ny = y / (9.5 * scale);
      const value = (nx * nx + ny * ny - 1) ** 3 - nx * nx * ny ** 3;
      if (value <= 0) setPixel(buffer, width, Math.round(cx + x), Math.round(cy - y), r, g, b);
    }
  }
}

function drawLine(buffer, width, x1, y1, x2, y2, thickness, color) {
  const [r, g, b] = color;
  const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1));
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : i / steps;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    fillCircle(buffer, width, x, y, thickness, [r, g, b]);
  }
}

function generate(size, output) {
  const buffer = Buffer.alloc(size * size * 3);
  const white = [255, 255, 255];
  const edge = [255, 236, 243];
  const blush = [255, 225, 235];
  const pink = [239, 111, 154];
  const dark = [86, 50, 67];
  const nose = [246, 168, 78];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = Math.min(x, size - 1 - x);
      const dy = Math.min(y, size - 1 - y);
      const border = Math.min(dx, dy);
      const shade = 255 - Math.max(0, 18 - border) * 1.6;
      setPixel(buffer, size, x, y, shade, shade, shade);
    }
  }

  fillCircle(buffer, size, size * 0.23, size * 0.18, size * 0.08, edge);
  fillCircle(buffer, size, size * 0.80, size * 0.16, size * 0.10, edge);
  fillEllipse(buffer, size, size * 0.5, size * 0.52, size * 0.30, size * 0.28, white);
  fillEllipse(buffer, size, size * 0.31, size * 0.34, size * 0.09, size * 0.13, white);
  fillEllipse(buffer, size, size * 0.69, size * 0.34, size * 0.09, size * 0.13, white);
  fillCircle(buffer, size, size * 0.38, size * 0.50, size * 0.022, dark);
  fillCircle(buffer, size, size * 0.62, size * 0.50, size * 0.022, dark);
  fillCircle(buffer, size, size * 0.50, size * 0.57, size * 0.018, nose);
  fillEllipse(buffer, size, size * 0.36, size * 0.61, size * 0.045, size * 0.024, blush);
  fillEllipse(buffer, size, size * 0.64, size * 0.61, size * 0.045, size * 0.024, blush);
  fillHeart(buffer, size, size * 0.5, size * 0.75, size / 48, pink);
  drawLine(buffer, size, size * 0.22, size * 0.54, size * 0.10, size * 0.52, size * 0.006, dark);
  drawLine(buffer, size, size * 0.22, size * 0.59, size * 0.11, size * 0.61, size * 0.006, dark);
  drawLine(buffer, size, size * 0.78, size * 0.54, size * 0.90, size * 0.52, size * 0.006, dark);
  drawLine(buffer, size, size * 0.78, size * 0.59, size * 0.89, size * 0.61, size * 0.006, dark);

  const header = Buffer.from(`P6\n${size} ${size}\n255\n`, "ascii");
  writeFileSync(output, Buffer.concat([header, buffer]));
}

const root = new URL("..", import.meta.url).pathname;
generate(512, join(root, "public/icons/white-icon-512.ppm"));
generate(192, join(root, "public/icons/white-icon-192.ppm"));
generate(180, join(root, "public/icons/white-apple-touch-icon.ppm"));
