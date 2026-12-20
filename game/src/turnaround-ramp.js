import{REFITS}from'./config.js';
const PART_LABELS={engine:'ENGINE',leftFlap:'LEFT FLAP',rightFlap:'RIGHT FLAP',leftAileron:'L AILERON',gear:'TUNDRA GEAR',airframe:'AIRFRAME'};
const PART_NOTES={engine:'Restores full climb thrust',leftFlap:'Clears roll pull on flaps',rightFlap:'Clears roll pull on flaps',leftAileron:'Removes asymmetric drag',gear:'Restores landing shock pad',airframe:'Reinforces cliff load limit'};
export function buildTurnaroundOptions(campaign,airframe,damage){
const curFuel=Math.round(airframe.maxFuelKg*campaign.fuelCarryPct),avail=REFITS.filter(r=>!campaign.installedRefits.includes(r.id));
const refit=avail[campaign.sortieIndex%Math.max(1,avail.length)]??REFITS[0],worst=Object.entries(damage||{engine:100,leftFlap:100,gear:100,airframe:100}).sort((a,b)=>a[1]-b[1])[0];
return[
{key:'1',kind:'refuel',icon:'fuel',title:'REFUEL',stat:`${Math.round(campaign.fuelCarryPct*100)}% → 96%`,detail:`+${Math.max(0,Math.round(airframe.maxFuelKg*.96)-curFuel)} kg avgas (heavier climb)`,costMin:9},
{key:'2',kind:'repair',icon:'eng',title:'REPAIR',partKey:worst[0],stat:`${PART_LABELS[worst[0]]} ${Math.round(worst[1])}% → 94%`,detail:PART_NOTES[worst[0]]||'Restores airframe health',costMin:11},
{key:'3',kind:'refit',icon:refit.icon,title:'REFIT',refit,stat:refit.name,detail:`${refit.desc} · ${refit.family}`,costMin:refit.costMin},
];
}
export function applyTurnaroundChoice(campaign,flight,opt){
campaign.stormRemainingSec=Math.max(60,campaign.stormRemainingSec-opt.costMin*60);
if(opt.kind==='refuel')campaign.fuelCarryPct=.96;
else if(opt.kind==='repair'&&opt.partKey){if(!campaign.damageCarry)campaign.damageCarry={...flight.damage};campaign.damageCarry[opt.partKey]=94;}
else if(opt.kind==='refit'&&opt.refit&&!campaign.installedRefits.includes(opt.refit.id)){campaign.installedRefits.push(opt.refit.id);if(campaign.installedRefits.length>=3)campaign.unlockedFeats.add('refit_nerd');}
}