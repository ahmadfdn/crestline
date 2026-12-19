export const FEATS=[
{id:'first_touch',icon:'wing',label:'First Strip',desc:'Complete first cliff landing'},
{id:'greaser',icon:'gear',label:'Greaser',desc:'Touchdown under 180 fpm'},
{id:'on_rails',icon:'approach',label:'On Rails',desc:'Reach x8 discipline streak'},
{id:'centerline',icon:'approach',label:'Centerline',desc:'Touch down within 2 m of CL'},
{id:'thin_air',icon:'air',label:'Thin Air Ace',desc:'Fly above 11,000 ft safely'},
{id:'ice_breaker',icon:'ice',label:'Ice Breaker',desc:'Clear carb ice with heat'},
{id:'bingo_safe',icon:'fuel',label:'Bingo Hero',desc:'Land with <15% fuel reserve'},
{id:'full_pack',icon:'storm',label:'Six-Pack Pro',desc:'10 coordinated turns'},
{id:'gust_rider',icon:'storm',label:'Gust Rider',desc:'Survive 30 kt whiteout'},
{id:'clean_bird',icon:'armor',label:'Clean Bird',desc:'Zero airframe damage sortie'},
{id:'drop_zone',icon:'fuel',label:'Bullseye Drop',desc:'Deliver crate on target'},
{id:'medevac_pro',icon:'wing',label:'Steady Hands',desc:'Soft medevac landing'},
{id:'dead_stick',icon:'air',label:'Silent Glide',desc:'Pass idle-engine sortie'},
{id:'half_campaign',icon:'armor',label:'Ridge Veteran',desc:'Clear 4 sorties'},
{id:'all_sorties',icon:'approach',label:'Everyone Home',desc:'Clear all 8 sorties'},
{id:'refit_nerd',icon:'eng',label:'Hangar Chief',desc:'Install 3+ refits'},
{id:'low_scud',icon:'storm',label:'Gorge Runner',desc:'Thread Sera rings on speed'},
{id:'divert_wise',icon:'eng',label:'Sound Call',desc:'Resolve 3 in-flight decisions'},
{id:'crab_master',icon:'gear',label:'Crab Master',desc:'Land in 12+ kt crosswind'},
{id:'gold_season',icon:'air',label:'S-Grade Wing',desc:'Finish season with S grade'},
];
export function evaluateSortieFeats(campaign,flight,sortie,sector,metrics,rings,td){
if(td.grade==='GREASER')campaign.unlockedFeats.add('greaser');
if(Math.abs(td.offClM)<=2)campaign.unlockedFeats.add('centerline');
if(flight.maxMslFtReached>=11000)campaign.unlockedFeats.add('thin_air');
if(flight.carbIceCleared)campaign.unlockedFeats.add('ice_breaker');
if(campaign.sortieResults.length===1)campaign.unlockedFeats.add('first_touch');
if(metrics.bestTierIndex>=3)campaign.unlockedFeats.add('on_rails');
if(flight.fuelKg / flight.maxFuelKg<0.15)campaign.unlockedFeats.add('bingo_safe');
if(campaign.totalCleanTurns>=10)campaign.unlockedFeats.add('full_pack');
if(flight.maxWindSeenKt>=30)campaign.unlockedFeats.add('gust_rider');
if(flight.damageTakenTotal===0)campaign.unlockedFeats.add('clean_bird');
if(sortie.type==='glide')campaign.unlockedFeats.add('dead_stick');
if(sector.id==='sera'&&metrics.ringsOnSpeed>=Math.ceil(rings.length*0.7))campaign.unlockedFeats.add('low_scud');
if(Math.abs(flight.crosswindKt)>=12)campaign.unlockedFeats.add('crab_master');
if(campaign.sortieResults.length>=4)campaign.unlockedFeats.add('half_campaign');
if(campaign.sortieResults.length>=8)campaign.unlockedFeats.add('all_sorties');
}
