export const REFITS=[
{id:'lean_mix',code:'LNX',name:'LEAN MIXTURE',icon:'fuel',rarity:'COMMON',desc:'Burn 8% less fuel at cruise',family:'LONG LEGS',costMin:5,mods:{burnMult:0.92}},
{id:'aux_tank',code:'AUX',name:'WING AUX TANK',icon:'fuel',rarity:'RARE',desc:'+45 kg fuel capacity',family:'LONG LEGS',costMin:7,mods:{fuelCapAdd:45}},
{id:'carb_shield',code:'CRB',name:'HEATED CARB COWL',icon:'ice',rarity:'COMMON',desc:'Ice builds 28% slower',family:'ANTI-ICE',costMin:5,mods:{iceMult:0.72}},
{id:'deice_boots',code:'DIB',name:'DE-ICE BOOTS',icon:'ice',rarity:'RARE',desc:'Carb heat costs only -6% power',family:'ANTI-ICE',costMin:6,mods:{heatPenalty:0.06}},
{id:'vortex_gen',code:'VTX',name:'VORTEX GENERATORS',icon:'wing',rarity:'COMMON',desc:'Stall speed -4 kt across altitude',family:'STOL WING',costMin:5,mods:{stallAddKt:-4}},
{id:'slotted_flap',code:'SLF',name:'SLOTTED FLAPS',icon:'wing',rarity:'RARE',desc:'+18% flap lift at low speed',family:'STOL WING',costMin:6,mods:{liftMult:1.18}},
{id:'carbon_prop',code:'CPR',name:'CARBON CONSTANT PROP',icon:'air',rarity:'RARE',desc:'+10% high-altitude thrust',family:'HIGH AIR',costMin:6,mods:{thrustMult:1.1}},
{id:'turbo_waste',code:'WST',name:'ALTITUDE WASTEGATE',icon:'air',rarity:'EPIC',desc:'Density thrust loss halved',family:'HIGH AIR',costMin:8,mods:{densityMitigation:0.45}},
{id:'tundra_bush',code:'TND',name:'TUNDRA STRUTS',icon:'gear',rarity:'COMMON',desc:'Landing gear takes 30% less shock',family:'TOUGH GEAR',costMin:5,mods:{gearArmor:0.7}},
{id:'ski_runners',code:'SKD',name:'COMPOSITE SKIDS',icon:'gear',rarity:'COMMON',desc:'Softens sloped snow touchdowns',family:'TOUGH GEAR',costMin:4,mods:{sinkBonusFpm:80}},
{id:'gust_vane',code:'GVN',name:'RIDGE TRIM VANE',icon:'storm',rarity:'COMMON',desc:'Crosswind gusts 18% softer',family:'STORM EYE',costMin:5,mods:{gustMult:0.82}},
{id:'yaw_damp',code:'YDM',name:'YAW DAMPER',icon:'storm',rarity:'RARE',desc:'Turn coordination bonus +20%',family:'STORM EYE',costMin:6,mods:{scoreMult:1.2}},
{id:'oil_cooler',code:'OIL',name:'ALPINE OIL COOLER',icon:'eng',rarity:'COMMON',desc:'Engine runs 18°C cooler',family:'ENGINE',costMin:4,mods:{heatRateMult:0.78}},
{id:'mag_shield',code:'MAG',name:'SEALED MAGNETOS',icon:'eng',rarity:'RARE',desc:'Bird/ice engine hits reduced 25%',family:'ENGINE',costMin:6,mods:{engArmor:0.75}},
{id:'kevlar_skin',code:'SPR',name:'REINFORCED SPAR',icon:'armor',rarity:'RARE',desc:'Airframe damage reduced 20%',family:'ARMOR',costMin:6,mods:{frameArmor:0.8}},
{id:'flare_pods',code:'STR',name:'BRIGHT STROBES',icon:'approach',rarity:'COMMON',desc:'+10% ring detection tolerance',family:'APPROACH',costMin:4,mods:{ringPadM:5}},
{id:'papi_sync',code:'GLD',name:'GLIDE DIRECTOR',icon:'approach',rarity:'RARE',desc:'Wider on-speed bonus window',family:'APPROACH',costMin:5,mods:{speedPadKt:6}},
{id:'light_seats',code:'LGT',name:'STRIPPED CABIN',icon:'wing',rarity:'EPIC',desc:'-45 kg empty mass',family:'STOL WING',costMin:7,mods:{emptyMassAdd:-45}},
];
export function computeRefitMods(refitIds=[]){
const mods={burnMult:1,fuelCapAdd:0,iceMult:1,heatPenalty:0.12,stallAddKt:0,liftMult:1,thrustMult:1,densityMitigation:0,gearArmor:1,sinkBonusFpm:0,gustMult:1,scoreMult:1,heatRateMult:1,engArmor:1,frameArmor:1,ringPadM:0,speedPadKt:0,emptyMassAdd:0};
for(const id of refitIds){
const r=REFITS.find((item)=>item.id===id);
if(!r?.mods)continue;
for(const [k,v] of Object.entries(r.mods)){
if(k.endsWith('Mult')||k.endsWith('Armor'))mods[k]*=v;
else if(k==='heatPenalty')mods[k]=Math.min(mods[k],v);
else if(k==='densityMitigation')mods[k]=Math.min(0.85,mods[k]+v);
else mods[k]+=v;
}
}
return mods;
}
