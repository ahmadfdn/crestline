export const DISCIPLINE_TIERS=[
{mult:1,label:'STEADY'},
{mult:2,label:'SMOOTH'},
{mult:4,label:'IN THE GROOVE'},
{mult:8,label:'ON RAILS'},
];
export const LANDING_POINTS={GREASER:5000,SMOOTH:3600,FIRM:2400,HARD:1000};
export function getDisciplineTier(streak){
if(streak>=10) return 3;
if(streak>=6) return 2;
if(streak>=3) return 1;
return 0;
}
export function reconcileSortieScore(m){
const sum=m.ringPoints+m.speedGateBonus+m.turnBonus+m.dropPoints+m.landingBonus;
m.sortieScore=sum;
return sum;
}
export function awardRingPoints(metrics,scoreMult,inBand){
const tier=getDisciplineTier(metrics.disciplineStreak);
const mult=DISCIPLINE_TIERS[tier].mult;
const basePts=Math.round(500*mult*scoreMult);
metrics.ringPoints+=basePts;
metrics.ringsCleared+=1;
const bonusPts=inBand?Math.round(250*scoreMult):0;
if(inBand){
metrics.ringsOnSpeed+=1;
metrics.speedGateBonus+=bonusPts;
metrics.disciplineStreak+=2;
} else {
metrics.disciplineStreak+=1;
}
metrics.bestTierIndex=Math.max(metrics.bestTierIndex,getDisciplineTier(metrics.disciplineStreak));
reconcileSortieScore(metrics);
return {gained:basePts+bonusPts,nextMult:DISCIPLINE_TIERS[getDisciplineTier(metrics.disciplineStreak)].mult};
}
