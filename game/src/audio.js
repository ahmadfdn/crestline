export class AudioSynth {
constructor() {
this.ctx = null;
this.muted = false;
this.propOsc = null;
this.propGain = null;
this.windGain = null;
}
unlock() {
if (this.ctx) {
if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
return;
}
const AudioCtx = window.AudioContext || window.webkitAudioContext;
if (!AudioCtx) return;
this.ctx = new AudioCtx();
this.propOsc = this.ctx.createOscillator();
this.propOsc.type = 'sawtooth';
this.propOsc.frequency.value = 62;
const filter = this.ctx.createBiquadFilter();
filter.type = 'lowpass';
filter.frequency.value = 210;
this.propGain = this.ctx.createGain();
this.propGain.gain.value = 0;
this.propOsc.connect(filter).connect(this.propGain).connect(this.ctx.destination);
this.propOsc.start();
const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
const data = buf.getChannelData(0);
for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
const noise = this.ctx.createBufferSource();
noise.buffer = buf;
noise.loop = true;
const band = this.ctx.createBiquadFilter();
band.type = 'bandpass';
band.frequency.value = 520;
this.windGain = this.ctx.createGain();
this.windGain.gain.value = 0;
noise.connect(band).connect(this.windGain).connect(this.ctx.destination);
noise.start();
}
updateFlight(throttle, speedKt, active) {
if (!this.ctx || !this.propGain || !this.windGain) return;
const now = this.ctx.currentTime;
const gainScale = this.muted || !active ? 0 : 1;
this.propOsc.frequency.setTargetAtTime(48 + throttle * 64, now, 0.08);
this.propGain.gain.setTargetAtTime(gainScale * (0.018 + throttle * 0.032), now, 0.08);
this.windGain.gain.setTargetAtTime(gainScale * Math.min(0.04, speedKt * 0.00028), now, 0.1);
}
playTone(freq, dur = 0.14, type = 'triangle', vol = 0.09) {
if (this.muted || !this.ctx) return;
const now = this.ctx.currentTime;
const osc = this.ctx.createOscillator();
const gain = this.ctx.createGain();
osc.type = type;
osc.frequency.setValueAtTime(freq, now);
gain.gain.setValueAtTime(vol, now);
gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
osc.connect(gain).connect(this.ctx.destination);
osc.start(now);
osc.stop(now + dur + 0.02);
}
playEvent(kind) {
if (kind === 'ring') {
this.playTone(587, 0.12, 'triangle', 0.09);
setTimeout(() => this.playTone(880, 0.18, 'triangle', 0.09), 65);
} else if (kind === 'drop') {
this.playTone(320, 0.18, 'sine', 0.08);
setTimeout(() => this.playTone(660, 0.14, 'triangle', 0.07), 90);
} else if (kind === 'touchdown') this.playTone(130, 0.12, 'sawtooth', 0.07);
else if (kind === 'decision') this.playTone(520, 0.08, 'square', 0.045);
else if (kind === 'stall') this.playTone(760, 0.1, 'square', 0.06);
}
toggleMute() {
this.muted = !this.muted;
return this.muted;
}
}