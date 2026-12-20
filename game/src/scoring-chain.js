export const DISCIPLINE_TIERS=[{mult:1,label:'STEADY'},{mult:2,label:'SMOOTH'},{mult:4,label:'IN THE GROOVE'},{mult:8,label:'ON RAILS'}];
export const LANDING_POINTS={GREASER:5000,SMOOTH:3600,FIRM:2400,HARD:1000};
export const getDisciplineTier=streak=>streak>=10?3:streak>=6?2:streak>=3?1:0;
export const reconcileSortieScore=metrics=>(metrics.sortieScore=metrics.ringPoints+metrics.speedGateBonus+metrics.turnBonus+metrics.dropPoints+metrics.landingBonus);
export function awardRingPoints(metrics,scoreMult,inBand){
const mult=DISCIPLINE_TIERS[getDisciplineTier(metrics.disciplineStreak)].mult,basePts=Math.round(500*mult*scoreMult),bonusPts=inBand?Math.round(250*scoreMult):0;
metrics.ringPoints+=basePts;metrics.ringsCleared++;
if(inBand){metrics.ringsOnSpeed++;metrics.speedGateBonus+=bonusPts;metrics.disciplineStreak+=2;}else metrics.disciplineStreak++;
metrics.bestTierIndex=Math.max(metrics.bestTierIndex,getDisciplineTier(metrics.disciplineStreak));reconcileSortieScore(metrics);
return{gained:basePts+bonusPts,nextMult:DISCIPLINE_TIERS[getDisciplineTier(metrics.disciplineStreak)].mult};
}