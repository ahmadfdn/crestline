import { AIRFRAMES, FEATS, REFITS, SECTORS, SORTIES } from './config.js';
import { evaluateSeasonGrade } from './mission.js';
import { drawFlightRecorderChart, drawTouchdownPlan } from './minimap-chart.js';
import { renderFamilyIconSvg } from './svg-illustrations.js';
import { fmtClock, fmtInt } from './math.js';
const OUT = {
victory: ['EVERYONE HOME', c => `WHITEOUT CLEARED WITH ${fmtClock(c.stormRemainingSec)} LEFT`],
sortie_clear: ['SORTIE COMPLETE', c => `PROCEED TO RAMP · ${fmtClock(c.stormRemainingSec)} LEFT`],
crash: ['AIRCRAFT LOST', () => 'COUNTERPLAY: keep speed above stall, lower gear & flare <500 fpm'],
whiteout: ['WHITEOUT SEALED PASS', () => 'COUNTERPLAY: spend fewer ramp minutes to beat the front'],
dry_tanks: ['DRY TANKS', () => 'COUNTERPLAY: refuel on ramp or lean cruise throttle'],
zero: ['SEASON LOG · NO SORTIES', () => 'LAUNCH SORTIE 1 FROM RAMP TO RECORD TELEMETRY'],
};
export function mountDebriefHud(root, st, h) {
const { campaign: c, flight: f } = st, grd = evaluateSeasonGrade(c), totS = SORTIES.length;
const td = f.touchdown || { grade: 'SMOOTH', sinkFpm: 164, speedKt: 58, offClM: 1.4, distPastThrM: 92, crabDeg: 3, rwyNum: '27' };
const best = Math.max(c.bestScore, c.totalScore), maxB = Math.max(10000, ...c.sortieResults.map(r => r.score));
const bars = SORTIES.map(s => { const r = c.sortieResults.find(x => x.id === s.id), p = r ? Math.max(8, Math.round((r.score / maxB) * 42)) : 4; return `<div class="bar-col"><div class="bar-fill ${r?.grade === 'S' ? 'top' : ''}" style="height:${p}px;opacity:${r ? 1 : .25}"></div><span class="bar-lbl">${s.code}</span></div>`; }).join('');
const feats = FEATS.map(ft => `<div class="feat-dot ${c.unlockedFeats.has(ft.id) ? 'unlocked' : ''}" title="${ft.label}: ${ft.desc}">${renderFamilyIconSvg(ft.icon, 9)}<span>${ft.id.replace(/_/g, '').slice(0, 3).toUpperCase()}</span></div>`).join('');
const sum = c.sortieResults.reduce((a, r) => a + r.score, 0), sCnt = Object.keys(SECTORS).length;
const [title, tagFn] = OUT[c.outcome] || (c.sortieResults.length >= totS ? OUT.victory : OUT.zero);
const log = c.incidentLog[c.incidentLog.length - 1] ?? (c.sortieResults.length ? `CLEAN ARRIVAL · RWY ${td.rwyNum} · ${td.sinkFpm} FPM` : 'No incidents recorded');
const tile = (cls, arr) => arr.map(([l, v]) => `<div class="${cls}"><small>${l}</small><strong>${v}</strong></div>`).join('');
const tds = tile('td-box', [['SINK', `${fmtInt(td.sinkFpm)} FPM`], ['SPEED', `${Math.round(td.speedKt)} KT`], ['OFF CL', `${Math.abs(td.offClM).toFixed(1)} M`], ['CRAB', `${Math.round(td.crabDeg)}°`]]);
const kpis = tile('kpi-tile', [['SORTIES', `${c.sortieResults.length}/${totS}`], ['DELIVERED', `${c.rescuedCount}/${totS}`], ['RINGS', fmtInt(c.totalRingsCleared)], ['REFITS', `${c.installedRefits.length}/${REFITS.length}`], ['CLEAN TURNS', fmtInt(c.totalCleanTurns)], ['FUEL LEFT', `${Math.round((f.fuelKg / f.maxFuelKg) * 100)}%`], ['DAMAGE', `${fmtInt(f.damageTakenTotal)}%`], ['DECISIONS', fmtInt(c.totalDecisionsMade)]]);
const led = c.sortieResults.map(r => `<div class="ledger-row"><span>${r.code} ${r.name}</span><span>${r.grade}</span><span>${fmtInt(r.score)}</span></div>`).join('') || '<div class="ledger-row"><span>No completed sorties yet</span><span>—</span><span>0</span></div>';
const cvSt = 'width:100%;height:auto;border:1.5px solid #1b222c;border-radius:6px';
root.innerHTML = `<div class="debrief-screen"><div class="debrief-head"><div class="debrief-title">${title}</div><div class="debrief-sub">${tagFn(c)} · ${c.sortieResults.length}/${totS} SORTIES · RECONCILED ${fmtInt(sum)} PTS</div></div><div class="debrief-grid"><section class="card-cream debrief-panel"><div class="rec-heading">FLIGHT RECORDER · WHAT HAPPENED</div><canvas id="cv-recorder" width="590" height="254" style="${cvSt}"></canvas><div class="card-head" style="margin-top:2px"><span>TOUCHDOWN PLAN · RWY ${td.rwyNum}</span><span>${td.grade}</span></div><canvas id="cv-tdplan" width="590" height="90" style="${cvSt}"></canvas><div class="td-metrics">${tds}</div></section><section class="card-cream debrief-panel"><div class="grade-score-row"><div class="grade-stamp">${grd}</div><div><div style="font-size:10px;font-weight:800;color:#4f463a">FINAL SEASON SCORE</div><div class="score-huge" id="debrief-total">${fmtInt(c.totalScore)}</div><div style="font-size:10px;font-weight:700;color:#1b6b3a">BEST ${fmtInt(best)} · SEED ${c.seed}</div></div></div><div class="kpi-grid">${kpis}</div><div class="card-head"><span>SCORE BY SORTIE</span><span>VERIFIED ${fmtInt(sum)}</span></div><div class="sortie-bars">${bars}</div><div class="card-head"><span>FEATS ${c.unlockedFeats.size}/${FEATS.length}</span><span>${sCnt} SECTORS · ${AIRFRAMES.length} AIRFRAMES</span></div><div class="feat-grid">${feats}</div><div class="ledger-table">${led}</div><div class="scope-strip">${totS} SORTIES · ${sCnt} SECTORS · ${AIRFRAMES.length} AIRFRAMES · ${REFITS.length} REFITS · ${FEATS.length} FEATS</div><div class="incident-line">INCIDENT LOG: ${log}</div></section></div><div class="debrief-actions"><button class="btn-action primary" id="btn-replay">FLY AGAIN [R]</button><button class="btn-action" id="btn-seed">SAME SEED [S]</button><button class="btn-action" id="btn-hangar">RAMP / HANGAR [ESC]</button></div></div>`;
drawFlightRecorderChart(document.getElementById('cv-recorder'), c.recorderSamples, c.recorderEvents);
drawTouchdownPlan(document.getElementById('cv-tdplan'), td);
root.querySelector('#btn-replay')?.addEventListener('click', () => h.onReplay(false));
root.querySelector('#btn-seed')?.addEventListener('click', () => h.onReplay(true));
root.querySelector('#btn-hangar')?.addEventListener('click', () => h.onOpenRamp());
}
