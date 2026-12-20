export function drawCockpitReticle(cv, fl, srt) {
  if (!cv) return;
  const w = cv.width, h = cv.height, x = cv.getContext('2d');
  x.clearRect(0, 0, w, h);
  const cx = w * 0.5, cy = h * 0.43;
  x.save(); x.translate(cx, cy); x.rotate(-fl.rollRad * 0.55);
  x.strokeStyle = 'rgba(128,255,190,0.82)'; x.lineWidth = 1.8;
  const hy = fl.pitchRad * 260;
  for (const d of [-10, -5, 0, 5, 10]) {
    const y = hy - d * 5.2, hw = d ? 34 : 74, gap = d ? 16 : 18;
    x.beginPath(); x.moveTo(-hw, y); x.lineTo(-gap, y); x.moveTo(gap, y); x.lineTo(hw, y); x.stroke();
  }
  x.restore();
  const vx = cx - fl.crosswindKt * 1.4, vy = cy + Math.max(-40, Math.min(40, -fl.vsFpm * 0.04));
  x.strokeStyle = fl.stalling ? '#ff5945' : 'rgba(140,255,196,0.92)'; x.lineWidth = 2;
  x.beginPath(); x.arc(vx, vy, 8, 0, Math.PI * 2);
  x.moveTo(vx - 20, vy); x.lineTo(vx - 8, vy); x.moveTo(vx + 8, vy); x.lineTo(vx + 20, vy);
  x.moveTo(vx, vy - 8); x.lineTo(vx, vy - 15); x.stroke();
  const sp = Math.round(fl.speedKt), inB = sp >= srt.speedBand[0] && sp <= srt.speedBand[1];
  const lbl = `FPV ${sp}KT · ${fl.vsFpm >= 0 ? '+' : ''}${Math.round(fl.vsFpm)}`;
  x.font = '800 10.5px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const tw = x.measureText(lbl).width + 12, py = vy + 28;
  x.fillStyle = 'rgba(10,16,24,0.86)'; x.strokeStyle = inB ? 'rgba(140,255,196,0.65)' : 'rgba(255,192,92,0.75)'; x.lineWidth = 1.2;
  x.beginPath(); x.roundRect(vx - tw / 2, py - 8, tw, 16, 4); x.fill(); x.stroke();
  x.fillStyle = inB ? '#9effcc' : '#ffc864'; x.fillText(lbl, vx, py + 0.5);
}