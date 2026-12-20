import{AIRFRAMES,FEATS,REFITS,SECTORS,SORTIES}from'./config.js';
import{evaluateSeasonGrade}from'./mission.js';
import{drawFlightRecorderChart,drawTouchdownPlan}from'./minimap-chart.js';
import{renderFamilyIconSvg}from'./svg-illustrations.js';
import{fmtClock,fmtInt}from'./math.js';
const OUTCOMES={
victory:['EVERYONE HOME',camp=>`WHITEOUT CLEARED · ${fmtClock(camp.stormRemainingSec)} LEFT`],
sortie_clear:['SORTIE COMPLETE',camp=>`PROCEED TO RAMP · ${fmtClock(camp.stormRemainingSec)} LEFT`],
crash:['AIRCRAFT LOST',()=>'COUNTERPLAY: keep speed above stall & flare <500 fpm'],
whiteout:['WHITEOUT SEALED PASS',()=>'COUNTERPLAY: spend fewer ramp minutes'],
dry_tanks:['DRY TANKS',()=>'COUNTERPLAY: refuel on ramp or lean throttle'],
zero:['SEASON LOG · NO SORTIES',()=>'LAUNCH SORTIE 1 FROM RAMP'],
};
const tiles=(cls,pairs)=>pairs.map(([lbl,val])=>`<div class="${cls}"><small>${lbl}</small><strong>${val}</strong></div>`).join('');
export function mountDebriefHud(root,state,handlers){
const{campaign,flight}=state,grade=evaluateSeasonGrade(campaign),total=SORTIES.length,sCnt=Object.keys(SECTORS).length;
const td=flight.touchdown||{grade:'SMOOTH',sinkFpm:164,speedKt:58,offClM:1.4,distPastThrM:92,crabDeg:3,rwyNum:'27'};
const maxBar=Math.max(10000,...campaign.sortieResults.map(row=>row.score));
const bars=SORTIES.map(srt=>{const res=campaign.sortieResults.find(row=>row.id===srt.id);return`<div class="bar-col"><div class="bar-fill ${res?.grade==='S'?'top':''}" style="height:${res?Math.max(8,Math.round(res.score/maxBar*42)):4}px;opacity:${res?1:.25}"></div><span class="bar-lbl">${srt.code}</span></div>`;}).join('');
const feats=FEATS.map(ft=>`<div class="feat-dot ${campaign.unlockedFeats.has(ft.id)?'unlocked':''}" title="${ft.label}: ${ft.desc}">${renderFamilyIconSvg(ft.icon,9)}<span>${ft.id.replace(/_/g,'').slice(0,3).toUpperCase()}</span></div>`).join('');
const sum=campaign.sortieResults.reduce((acc,row)=>acc+row.score,0);
const[title,tagFn]=OUTCOMES[campaign.outcome]||(campaign.sortieResults.length>=total?OUTCOMES.victory:OUTCOMES.zero);
const log=campaign.incidentLog[campaign.incidentLog.length-1]??(campaign.sortieResults.length?`CLEAN ARRIVAL · RWY ${td.rwyNum} · ${td.sinkFpm} FPM`:'No incidents recorded');
const tdTiles=tiles('td-box',[['SINK',`${fmtInt(td.sinkFpm)} FPM`],['SPEED',`${Math.round(td.speedKt)} KT`],['OFF CL',`${Math.abs(td.offClM).toFixed(1)} M`],['CRAB',`${Math.round(td.crabDeg)}°`]]);
const kpis=tiles('kpi-tile',[['SORTIES',`${campaign.sortieResults.length}/${total}`],['DELIVERED',`${campaign.rescuedCount}/${total}`],['RINGS',fmtInt(campaign.totalRingsCleared)],['REFITS',`${campaign.installedRefits.length}/${REFITS.length}`],['CLEAN TURNS',fmtInt(campaign.totalCleanTurns)],['FUEL LEFT',`${Math.round(flight.fuelKg/flight.maxFuelKg*100)}%`],['DAMAGE',`${fmtInt(flight.damageTakenTotal)}%`],['DECISIONS',fmtInt(campaign.totalDecisionsMade)]]);
const ledger=campaign.sortieResults.map(row=>`<div class="ledger-row"><span>${row.code} ${row.name}</span><span>${row.grade}</span><span>${fmtInt(row.score)}</span></div>`).join('')||'<div class="ledger-row"><span>No completed sorties yet</span><span>—</span><span>0</span></div>';
const cvSt='width:100%;height:auto;border:1.5px solid #1b222c;border-radius:6px';
root.innerHTML=`<div class="debrief-screen"><div class="debrief-head"><div class="debrief-title">${title}</div><div class="debrief-sub">${tagFn(campaign)} · ${campaign.sortieResults.length}/${total} SORTIES · RECONCILED ${fmtInt(sum)} PTS</div></div><div class="debrief-grid"><section class="card-cream debrief-panel debrief-left"><div class="rec-heading">FLIGHT RECORDER · WHAT HAPPENED</div><canvas id="cv-recorder" width="590" height="328" style="${cvSt}"></canvas><div class="card-head"><span>TOUCHDOWN PLAN · RWY ${td.rwyNum}</span><span>${td.grade}</span></div><canvas id="cv-tdplan" width="590" height="114" style="${cvSt}"></canvas><div class="td-metrics">${tdTiles}</div></section><section class="card-cream debrief-panel"><div class="grade-score-row"><div class="grade-stamp">${grade}</div><div><div class="score-label">FINAL SEASON SCORE</div><div class="score-huge" id="debrief-total">${fmtInt(campaign.totalScore)}</div><div class="score-best">BEST ${fmtInt(Math.max(campaign.bestScore,campaign.totalScore))} · SEED ${campaign.seed}</div></div></div><div class="kpi-grid">${kpis}</div><div class="card-head"><span>SCORE BY SORTIE</span><span>VERIFIED ${fmtInt(sum)}</span></div><div class="sortie-bars">${bars}</div><div class="card-head"><span>FEATS ${campaign.unlockedFeats.size}/${FEATS.length}</span><span>${sCnt} SECTORS · ${AIRFRAMES.length} AIRFRAMES</span></div><div class="feat-grid">${feats}</div><div class="ledger-table">${ledger}</div><div class="scope-strip">${total} SORTIES · ${sCnt} SECTORS · ${AIRFRAMES.length} AIRFRAMES · ${REFITS.length} REFITS · ${FEATS.length} FEATS</div><div class="incident-line">INCIDENT LOG: ${log}</div></section></div><div class="debrief-actions"><button class="btn-action primary" id="btn-replay">FLY AGAIN [R]</button><button class="btn-action" id="btn-seed">SAME SEED [S]</button><button class="btn-action" id="btn-hangar">RAMP / HANGAR [ESC]</button></div></div>`;
drawFlightRecorderChart(document.getElementById('cv-recorder'),campaign.recorderSamples,campaign.recorderEvents);
drawTouchdownPlan(document.getElementById('cv-tdplan'),td);
[['#btn-replay',()=>handlers.onReplay(false)],['#btn-seed',()=>handlers.onReplay(true)],['#btn-hangar',()=>handlers.onOpenRamp()]].forEach(([sel,fn])=>root.querySelector(sel)?.addEventListener('click',fn));
}