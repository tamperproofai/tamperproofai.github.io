const canvas = document.querySelector("#field");
const context = canvas.getContext("2d");

function drawField() {
  if (!context) return;
  const {width, height} = canvas.getBoundingClientRect();
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  const unit = Math.min(width, height);
  const centerX = width * 0.63;
  const centerY = height * 0.50;
  const step = unit / 73;
  for (let x = step / 2; x < width; x += step) {
    for (let y = step / 2; y < height; y += step) {
      const u = (x - centerX) / unit;
      const v = (y - centerY) / unit;
      const angle = Math.atan2(v, u);
      const radius = Math.hypot(u, v);
      const hex = Math.max(Math.abs(u), Math.abs(0.5 * u + 0.866 * v), Math.abs(0.5 * u - 0.866 * v));
      const outer = Math.exp(-((hex - 0.296) ** 2) / 0.0011);
      const inner = Math.exp(-((hex - 0.212) ** 2) / 0.00045);
      const waves = 0.30 + 0.70 * Math.sin(12 * angle + 117 * radius + 0.3 * Math.sin(7 * angle)) ** 2;
      const glow = Math.max(0, 1 - radius / 0.59) * 0.14;
      const fade = Math.min(1, x / (width * 0.28), (width - x) / (width * 0.10), y / (height * 0.10), (height - y) / (height * 0.10));
      const strength = (glow + waves * (outer * 0.82 + inner * 0.48)) * fade;
      if (strength < 0.02) continue;
      context.fillStyle = outer > inner ? `rgba(209,245,144,${strength})` : `rgba(161,178,240,${strength})`;
      const size = Math.max(0.65, step * (0.14 + 0.43 * strength));
      context.fillRect(x, y, size, size);
    }
  }
}
if (context) new ResizeObserver(drawField).observe(canvas);
