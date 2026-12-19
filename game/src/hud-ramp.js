import { AIRFRAMES, CREW, REFITS, SORTIES } from './config.js';
import { FAMILY_COLORS } from './palette.js';
import { getAirframeOverallPct } from './flight-model.js';
import { buildTurnaroundOptions } from './turnaround-ramp.js';
import { renderAirframeSvg, renderAirframeThumbSvg, renderCrewPortraitSvg, renderFamilyIconSvg } from './svg-illustrations.js';
import { fmtClock, fmtInt } from './math.js';
export function mountRampHud(root, st, ws, h) {
const { campaign: c, airframe: af, flight: f, sortie: srt } = st;
const opts = buildTurnaroundOptions(c, af, f.damage), mech = CREW.pemba, picked = Boolean(st.turnaroundPicked);
const rows = SORTIES.map((s, i) => {
const r = c.sortieResults.find(x => x.id === s.id), nx = i === c.sortieIndex;
return `<div class="sortie-row ${nx ? 'next' : ''}"><span>${s.code}</span><span>${s.name}</span><span class="grade-chip ${r ? (r.grade === 'S' ? 'done-s' : 'done-a') : ''}">${r ? r.grade : nx ? 'NEXT' : '·'}</span></div>`;
}).join('');
const afB = AIRFRAMES.map((a, i) => `<button class="af-btn ${i === c.airframeIndex ? 'active' : ''}" data-af="${i}">${renderAirframeThumbSvg(a)}<span>${a.name}<br/>${a.maxTakeoffKg} KG · ${a.cruiseKt} KT</span></button>`).join('');
const arm = REFITS.map(r => {
const on = c.installedRefits.includes(r.id);
return `<div class="arm-cell ${on ? 'on' : ''}" style="${on ? `background:${FAMILY_COLORS[r.icon] || '#1b6e3a'};border-color:#111822` : ''}" title="${r.name}: ${r.desc}">${renderFamilyIconSvg(r.icon, 11)}<span>${r.code}</span></div>`;
}).join('');
const cards = opts.map((o, i) => `<button class="card-cream turn-card" style="animation-delay:${i * 40}ms" data-turn="${o.kind}" ${picked ? 'disabled' : ''}><div class="turn-head"><span class="turn-ico" style="background:${FAMILY_COLORS[o.icon] || '#1b2636'}">${renderFamilyIconSvg(o.icon, 15)}</span><div><h3><span class="keycap">${o.key}</span>${o.title}</h3><div class="turn-stat">${o.stat}</div></div></div><div class="turn-desc">${o.detail}</div><div class="turn-cost">${picked ? 'LOCKED (1 PICK)' : `-${o.costMin} MIN WHITEOUT`}</div></button>`).join('');
const wtP = Math.min(100, Math.round((f.totalWeightKg / af.maxTakeoffKg) * 100));
root.innerHTML = `<div class="ramp-screen"><header class="ramp-header card-dark"><div><div class="ramp-title">TURNAROUND · ${af.name}</div><div class="premise-line">PICK 1 OF 3 — EVERY MINUTE ON THE RAMP BRINGS THE WHITEOUT CLOSER</div></div><div class="storm-clock">${fmtClock(c.stormRemainingSec)}</div></header><div class="ramp-mid"><aside class="ramp-col card-cream"><div class="card-head"><span>SORTIE BOARD</span><span>${c.sortieResults.length}/8</span></div>${rows}<div class="radio-card" style="padding:4px 0 0">${renderCrewPortraitSvg(mech)}<div class="radio-text"><small>${mech.name} · ${mech.role}</small><p>Top tanks or patch the strut — not both.</p></div></div></aside><aside class="ramp-col card-cream"><div class="card-head"><span>AIRFRAME</span><span>${getAirframeOverallPct(f.damage)}%</span></div><div class="dmg-svg-wrap">${renderAirframeSvg(f.damage)}</div><div class="dmg-notes"><div class="${f.damage.engine < 85 ? 'dmg-bad' : 'dmg-ok'}">ENGINE ${Math.round(f.damage.engine)}% · GEAR ${Math.round(f.damage.gear)}%</div><div class="${f.damage.leftFlap < 85 ? 'dmg-warn' : 'dmg-ok'}">L FLAP ${Math.round(f.damage.leftFlap)}%</div></div><div class="fuel-sub" style="margin-top:2px"><strong>WT ${fmtInt(f.totalWeightKg)} / ${fmtInt(af.maxTakeoffKg)} KG</strong><div class="fuel-bar"><div class="fuel-bar-fill" style="width:${wtP}%;background:${wtP > 88 ? '#e04a2b' : '#248a9c'}"></div></div>STALL ${Math.round(f.stallKt)} KT · ARMORY ${c.installedRefits.length}/${REFITS.length}<div class="armory-strip">${arm}</div></div><div class="airframe-pills">${afB}</div><button class="btn-launch" id="btn-launch">LAUNCH ${srt.code} [ENTER]</button></aside></div><div class="ramp-cards">${cards}</div></div><div class="proj-tag hud-interactive" id="pin-eng" style="display:none"></div><div class="proj-tag hud-interactive" id="pin-flap" style="display:none"></div><div class="proj-tag hud-interactive" id="pin-gear" style="display:none"></div>`;
root.querySelectorAll('[data-turn]').forEach(b => b.addEventListener('click', () => { const ch = opts.find(o => o.kind === b.dataset.turn); if (ch) h.onTurnaround(ch); }));
root.querySelectorAll('[data-af]').forEach(b => b.addEventListener('click', () => h.onSelectAirframe(Number(b.dataset.af))));
root.querySelector('#btn-launch')?.addEventListener('click', () => h.onLaunch());
updateRampPins(st, ws);
}
export function updateRampPins(st, ws) {
if (!ws?.aircraft) return;
const b = ws.aircraft.group.position;
const pins = [['pin-eng', [0, 4.1, -3.4], `ENGINE ${Math.round(st.flight.damage.engine)}%`, 'POWER CAP'], ['pin-flap', [-4.9, 3.2, .9], `L FLAP ${Math.round(st.flight.damage.leftFlap)}%`, 'TRIM CHECK'], ['pin-gear', [.6, -3.5, 1.5], `GEAR ${Math.round(st.flight.damage.gear)}%`, 'TUNDRA STRUT']];
for (const [id, off, ti, sb] of pins) {
const el = document.getElementById(id); if (!el) continue;
const sc = ws.projectToScreen({ x: b.x + off[0], y: b.y + off[1], z: b.z + off[2] });
if (sc && sc.x > 275 && sc.x < 1005 && sc.y > 95 && sc.y < 540) {
el.style.display = 'block'; el.style.left = `${Math.round(sc.x)}px`;
el.style.top = `${id === 'pin-gear' ? Math.max(Math.round(sc.y) + 28, 492) : Math.round(sc.y)}px`;
el.innerHTML = `<strong>${ti}</strong>${sb}`;
} else el.style.display = 'none';
}
}
