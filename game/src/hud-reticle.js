export function drawCockpitReticle(canvas, flight, sortie) {
if (!canvas) return;
const w = canvas.width, h = canvas.height, ctx = canvas.getContext('2d');
ctx.clearRect(0, 0, w, h);
const cx = w * 0.5, cy = h * 0.43;
ctx.save(); ctx.translate(cx, cy); ctx.rotate(-flight.rollRad * 0.55);
ctx.strokeStyle = 'rgba(128,255,190,0.82)'; ctx.lineWidth = 1.8;
const horizonY = flight.pitchRad * 260;
for (const deg of [-10, -5, 0, 5, 10]) {
const y = horizonY - deg * 5.2, halfW = deg ? 34 : 74, gap = deg ? 16 : 18;
ctx.beginPath(); ctx.moveTo(-halfW, y); ctx.lineTo(-gap, y); ctx.moveTo(gap, y); ctx.lineTo(halfW, y); ctx.stroke();
}
ctx.restore();
const vx = cx - flight.crosswindKt * 1.4, vy = cy + Math.max(-40, Math.min(40, -flight.vsFpm * 0.04));
ctx.strokeStyle = flight.stalling ? '#ff5945' : 'rgba(140,255,196,0.92)'; ctx.lineWidth = 2;
ctx.beginPath(); ctx.arc(vx, vy, 8, 0, Math.PI * 2);
ctx.moveTo(vx - 20, vy); ctx.lineTo(vx - 8, vy); ctx.moveTo(vx + 8, vy); ctx.lineTo(vx + 20, vy);
ctx.moveTo(vx, vy - 8); ctx.lineTo(vx, vy - 15); ctx.stroke();
const speed = Math.round(flight.speedKt), inBand = speed >= sortie.speedBand[0] && speed <= sortie.speedBand[1];
const label = `FPV ${speed}KT · ${flight.vsFpm >= 0 ? '+' : ''}${Math.round(flight.vsFpm)}`;
ctx.font = '800 10.5px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
const pillW = ctx.measureText(label).width + 12, pillY = vy + 28;
ctx.fillStyle = 'rgba(10,16,24,0.86)'; ctx.strokeStyle = inBand ? 'rgba(140,255,196,0.65)' : 'rgba(255,192,92,0.75)'; ctx.lineWidth = 1.2;
ctx.beginPath(); ctx.roundRect(vx - pillW / 2, pillY - 8, pillW, 16, 4); ctx.fill(); ctx.stroke();
ctx.fillStyle = inBand ? '#9effcc' : '#ffc864'; ctx.fillText(label, vx, pillY + 0.5);
}