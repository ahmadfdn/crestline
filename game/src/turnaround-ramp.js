import {REFITS} from './config.js';
const PART_LABELS={engine:'ENGINE',leftFlap:'LEFT FLAP',rightFlap:'RIGHT FLAP',leftAileron:'L AILERON',gear:'TUNDRA GEAR',airframe:'AIRFRAME'};
export function buildTurnaroundOptions(campaign,airframe,damage){
const curFuel=Math.round(airframe.maxFuelKg*campaign.fuelCarryPct);
const availRefits=REFITS.filter((r)=>!campaign.installedRefits.includes(r.id));
const pickRefit=availRefits[campaign.sortieIndex % Math.max(1,availRefits.length)]??REFITS[0];
const parts=Object.entries(damage||{engine:100,leftFlap:100,gear:100,airframe:100}).sort((a,b)=>a[1]-b[1]);
const worstPart=parts[0];
return [
{key:'1',kind:'refuel',icon:'fuel',title:'REFUEL',stat:`${Math.round(campaign.fuelCarryPct * 100)}% → 96%`,detail:`+${Math.max(0, Math.round(airframe.maxFuelKg * 0.96) - curFuel)} kg avgas (heavier climb)`,costMin:9},
{key:'2',kind:'repair',icon:'eng',title:'REPAIR',partKey:worstPart[0],stat:`${PART_LABELS[worstPart[0]]} ${Math.round(worstPart[1])}% → 94%`,detail:'Clears roll pull & restores thrust',costMin:11},
{key:'3',kind:'refit',icon:pickRefit.icon,title:'REFIT',refit:pickRefit,stat:pickRefit.name,detail:`${pickRefit.desc} · ${pickRefit.family}`,costMin:pickRefit.costMin},
];
}
export function applyTurnaroundChoice(campaign,flight,opt){
campaign.stormRemainingSec=Math.max(60,campaign.stormRemainingSec-opt.costMin*60);
if(opt.kind==='refuel')campaign.fuelCarryPct=0.96;
else if(opt.kind==='repair'&&opt.partKey){
if(!campaign.damageCarry)campaign.damageCarry={...flight.damage};
campaign.damageCarry[opt.partKey]=94;
} else if(opt.kind==='refit'&&opt.refit&&!campaign.installedRefits.includes(opt.refit.id)){
campaign.installedRefits.push(opt.refit.id);
if(campaign.installedRefits.length>=3)campaign.unlockedFeats.add('refit_nerd');
}
}
