// Run with Node.js to generate PNG icons: node generate-icons.js
// Requires: npm install canvas
// Or just use any 16/48/128px PNG images you like.

const { createCanvas } = require('canvas');
const fs = require('fs');

function generateIcon(size) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Background circle
  const r = size / 2;
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, '#6366f1');
  gradient.addColorStop(1, '#4f46e5');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(r, r, r, 0, Math.PI * 2);
  ctx.fill();

  // Letter "W"
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${size * 0.52}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('W', r, r + size * 0.04);

  return canvas.toBuffer('image/png');
}

[16, 48, 128].forEach(size => {
  const buf = generateIcon(size);
  fs.writeFileSync(`icons/icon${size}.png`, buf);
  console.log(`Generated icons/icon${size}.png`);
});
