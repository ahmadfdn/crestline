export const GAME_TITLE = 'CRESTLINE';
export const BASE_ELEVATION_FT = 8600;
export const METERS_TO_FEET = 3.28084;
export const MS_TO_KNOTS = 1.94384;
export const METERS_TO_NM = 0.000539957;
export const AIRFRAMES = [
{id:'kestrel',code:'CL-07',name:'KESTREL ST-4',role:'Single-Prop Bush STOL',emptyMassKg:760,maxTakeoffKg:1380,maxFuelKg:260,burnRateKgMin:2.15,cruiseKt:92,stallCleanKt:52,stallFlap2Kt:40,maxPowerKw:290,wingArea:17.5,engines:1,hasSkis:false,livery:{primary:'#f4ecda',accent:'#d94826',stripe:'#1d2b3e',metal:'#6a7888'}},
{id:'ibex',code:'CL-12',name:'IBEX TWIN-8',role:'Twin-Prop Cargo STOL',emptyMassKg:1420,maxTakeoffKg:2450,maxFuelKg:420,burnRateKgMin:3.4,cruiseKt:112,stallCleanKt:60,stallFlap2Kt:46,maxPowerKw:510,wingArea:26,engines:2,hasSkis:false,livery:{primary:'#edf1f4',accent:'#235e9c',stripe:'#e89d28',metal:'#5c6b78'}},
{id:'lammergeier',code:'CL-03',name:'LAMMERGEIER S-2',role:'Alpine Ski-Scout',emptyMassKg:640,maxTakeoffKg:1120,maxFuelKg:210,burnRateKgMin:1.75,cruiseKt:86,stallCleanKt:46,stallFlap2Kt:35,maxPowerKw:240,wingArea:15.8,engines:1,hasSkis:true,livery:{primary:'#f5efe0',accent:'#1f7a5a',stripe:'#e08b24',metal:'#566470'}},
];
export const SECTORS = {
khangri:{id:'khangri',label:'KHANGRI VALLEY',airfieldId:'khangri_27',skyZenith:'#1d528f',skyMid:'#4f96c4',skyHorizon:'#f8c582',fogColor:'#e8d0b0',fogDensity:0.00038,sunColor:'#fff0be',sunPos:[-420,210,-1450],snowTint:'#fbfaf5',rockTint:'#5c6b7a',valleyTint:'#2d5248',stormTint:'#2d2450',stormGlow:'#65519c',ambientColor:'#c8def2',windDirDeg:310,baseWindKt:16,iceAltFt:10200,precip:'light'},
sera:{id:'sera',label:'SERA GORGE',airfieldId:'sera_09',skyZenith:'#21385c',skyMid:'#46698e',skyHorizon:'#deb182',fogColor:'#9eb2c4',fogDensity:0.00062,sunColor:'#ffdfb0',sunPos:[380,145,-1350],snowTint:'#edf4fa',rockTint:'#4c5a6a',valleyTint:'#2f494f',stormTint:'#26314f',stormGlow:'#526596',ambientColor:'#9ab3cc',windDirDeg:345,baseWindKt:24,iceAltFt:9400,precip:'snow'},
nubra:{id:'nubra',label:'NUBRA GLACIER',airfieldId:'nubra_18',skyZenith:'#133460',skyMid:'#3e7ab5',skyHorizon:'#bddcef',fogColor:'#bad3e3',fogDensity:0.00062,sunColor:'#fff5d6',sunPos:[-520,260,-1200],snowTint:'#f2f7fb',rockTint:'#4a5568',valleyTint:'#355469',stormTint:'#253152',stormGlow:'#4a6494',ambientColor:'#b0cae0',windDirDeg:275,baseWindKt:20,iceAltFt:9100,precip:'flurries'},
};
export const SORTIES = [
{id:1,code:'S1',name:'CHECK RIDE',subtitle:'Valley circuit & cliff strip',sector:'khangri',type:'rings',cargoKg:80,ringCount:6,parSec:150,speedBand:[68,98],stormStartMin:64,gustKt:18,icingRate:0.25,stages:['Thread 6 canyon rings','Hold speed gate','Land Khangri RWY 27'],radioBrief:'Clear alpenglow on Khangri 27. Mind the thin air above 9,500 ft.'},
{id:2,code:'S2',name:'RIDGE CORRIDOR',subtitle:'High-pass rings & updrafts',sector:'khangri',type:'rings',cargoKg:140,ringCount:8,parSec:185,speedBand:[72,102],stormStartMin:56,gustKt:22,icingRate:0.45,stages:['Climb over East Spur','Thread 8 ridge rings','Land Khangri RWY 27'],radioBrief:'Wave lift builds along the sunlit face. Watch leeward sink near final.'},
{id:3,code:'S3',name:'BASECAMP MEDEVAC',subtitle:'Heavy patient lift at altitude',sector:'sera',type:'medevac',cargoKg:210,ringCount:6,parSec:210,speedBand:[66,94],stormStartMin:48,gustKt:26,icingRate:0.72,stages:['Reach Sera ridge gate','Stabilize final 09','Soft touchdown (<280 fpm)'],radioBrief:'Patient aboard is fragile. Keep sink under 280 fpm on Sera 09.'},
{id:4,code:'S4',name:'GORGE AIRDROP',subtitle:'Low, slow crate drops',sector:'sera',type:'drop',cargoKg:240,ringCount:5,parSec:195,speedBand:[62,88],stormStartMin:41,gustKt:25,icingRate:0.65,stages:['Drop 3 supply crates','Keep altitude <350 ft AGL','Return to Sera RWY 09'],radioBrief:'Orange smoke marks each camp. Slow to flaps-2 before hitting SPACE.'},
{id:5,code:'S5',name:'GLACIAL BEACONS',subtitle:'Icing layer sensor run',sector:'nubra',type:'drop',cargoKg:170,ringCount:7,parSec:205,speedBand:[70,98],stormStartMin:34,gustKt:28,icingRate:0.9,stages:['Deploy 3 ice probes','Clear carb icing (H)','Land Nubra RWY 18'],radioBrief:'Sub-zero cloud deck over Nubra. Cycle carb heat before RPM sags.'},
{id:6,code:'S6',name:'CROSSWIND RELIEF',subtitle:'Gusting ridge approach',sector:'sera',type:'rings',cargoKg:220,ringCount:8,parSec:200,speedBand:[68,96],stormStartMin:26,gustKt:31,icingRate:0.8,stages:['Thread 8 gorge gates','Hold crab into 31 kt wind','Land Sera RWY 09'],radioBrief:'Katabatic gusts rolling off the spire. Kick straight just before flare.'},
{id:7,code:'S7',name:'DEAD-STICK GLIDE',subtitle:'Engine idle pass recovery',sector:'nubra',type:'glide',cargoKg:110,ringCount:6,parSec:170,speedBand:[60,86],stormStartMin:18,gustKt:24,icingRate:0.6,stages:['Manage energy on idle','Cross 6 glide gates','Land Nubra RWY 18'],radioBrief:'Compressor surge! Power capped low — trade altitude for airspeed.'},
{id:8,code:'S8',name:'LAST WHITEOUT',subtitle:'Final evacuation before wall',sector:'khangri',type:'final',cargoKg:230,ringCount:10,parSec:230,speedBand:[72,96],stormStartMin:11,gustKt:34,icingRate:0.85,stages:['Thread 10 storm rings','Hold speed gates','Beat wall to RWY 27'],radioBrief:'Flare path lit on 27, gusts 34 kt. Bring the last crew home, Seven.'},
];
export const REFITS = [
{id:'lean_mix',name:'LEAN MIXTURE',rarity:'COMMON',desc:'Burn 8% less fuel at cruise',family:'LONG LEGS',costMin:5,mods:{burnMult:0.92}},
{id:'aux_tank',name:'WING AUX TANK',rarity:'RARE',desc:'+45 kg fuel capacity',family:'LONG LEGS',costMin:7,mods:{fuelCapAdd:45}},
{id:'carb_shield',name:'HEATED CARB COWL',rarity:'COMMON',desc:'Ice builds 28% slower',family:'ANTI-ICE',costMin:5,mods:{iceMult:0.72}},
{id:'deice_boots',name:'DE-ICE BOOTS',rarity:'RARE',desc:'Carb heat costs only -6% power',family:'ANTI-ICE',costMin:6,mods:{heatPenalty:0.06}},
{id:'vortex_gen',name:'VORTEX GENERATORS',rarity:'COMMON',desc:'Stall speed -4 kt across altitude',family:'STOL WING',costMin:5,mods:{stallAddKt:-4}},
{id:'slotted_flap',name:'SLOTTED FLAPS',rarity:'RARE',desc:'+18% flap lift at low speed',family:'STOL WING',costMin:6,mods:{liftMult:1.18}},
{id:'carbon_prop',name:'CARBON CONSTANT PROP',rarity:'RARE',desc:'+10% high-altitude thrust',family:'HIGH AIR',costMin:6,mods:{thrustMult:1.1}},
{id:'turbo_waste',name:'ALTITUDE WASTEGATE',rarity:'EPIC',desc:'Density thrust loss halved',family:'HIGH AIR',costMin:8,mods:{densityMitigation:0.45}},
{id:'tundra_bush',name:'TUNDRA STRUTS',rarity:'COMMON',desc:'Landing gear takes 30% less shock',family:'TOUGH GEAR',costMin:5,mods:{gearArmor:0.7}},
{id:'ski_runners',name:'COMPOSITE SKIDS',rarity:'COMMON',desc:'Softens sloped snow touchdowns',family:'TOUGH GEAR',costMin:4,mods:{sinkBonusFpm:80}},
{id:'gust_vane',name:'RIDGE TRIM VANE',rarity:'COMMON',desc:'Crosswind gusts 18% softer',family:'STORM EYE',costMin:5,mods:{gustMult:0.82}},
{id:'yaw_damp',name:'YAW DAMPER',rarity:'RARE',desc:'Turn coordination bonus +20%',family:'STORM EYE',costMin:6,mods:{scoreMult:1.2}},
{id:'oil_cooler',name:'ALPINE OIL COOLER',rarity:'COMMON',desc:'Engine runs 18°C cooler',family:'ENGINE',costMin:4,mods:{heatRateMult:0.78}},
{id:'mag_shield',name:'SEALED MAGNETOS',rarity:'RARE',desc:'Bird/ice engine hits reduced 25%',family:'ENGINE',costMin:6,mods:{engArmor:0.75}},
{id:'kevlar_skin',name:'REINFORCED SPAR',rarity:'RARE',desc:'Airframe damage reduced 20%',family:'ARMOR',costMin:6,mods:{frameArmor:0.8}},
{id:'flare_pods',name:'BRIGHT STROBES',rarity:'COMMON',desc:'+10% ring detection tolerance',family:'APPROACH',costMin:4,mods:{ringPadM:5}},
{id:'papi_sync',name:'GLIDE DIRECTOR',rarity:'RARE',desc:'Wider on-speed bonus window',family:'APPROACH',costMin:5,mods:{speedPadKt:6}},
{id:'light_seats',name:'STRIPPED CABIN',rarity:'EPIC',desc:'-45 kg empty mass',family:'STOL WING',costMin:7,mods:{emptyMassAdd:-45}},
];
export const FEATS = [
{id:'first_touch',label:'First Strip',desc:'Complete first cliff landing'},
{id:'greaser',label:'Greaser',desc:'Touchdown under 180 fpm'},
{id:'on_rails',label:'On Rails',desc:'Reach x8 discipline streak'},
{id:'centerline',label:'Centerline',desc:'Touch down within 2 m of CL'},
{id:'thin_air',label:'Thin Air Ace',desc:'Fly above 11,000 ft safely'},
{id:'ice_breaker',label:'Ice Breaker',desc:'Clear carb ice with heat'},
{id:'bingo_safe',label:'Bingo Hero',desc:'Land with <15% fuel reserve'},
{id:'full_pack',label:'Six-Pack Pro',desc:'10 coordinated turns'},
{id:'gust_rider',label:'Gust Rider',desc:'Survive 30 kt whiteout'},
{id:'clean_bird',label:'Clean Bird',desc:'Zero airframe damage sortie'},
{id:'drop_zone',label:'Bullseye Drop',desc:'Deliver crate on target'},
{id:'medevac_pro',label:'Steady Hands',desc:'Soft medevac landing'},
{id:'dead_stick',label:'Silent Glide',desc:'Pass idle-engine sortie'},
{id:'half_campaign',label:'Ridge Veteran',desc:'Clear 4 sorties'},
{id:'all_sorties',label:'Everyone Home',desc:'Clear all 8 sorties'},
{id:'refit_nerd',label:'Hangar Chief',desc:'Install 3+ refits'},
{id:'low_scud',label:'Gorge Runner',desc:'Thread Sera rings on speed'},
{id:'divert_wise',label:'Sound Call',desc:'Resolve 3 in-flight decisions'},
{id:'crab_master',label:'Crab Master',desc:'Land in 12+ kt crosswind'},
{id:'gold_season',label:'S-Grade Wing',desc:'Finish season with S grade'},
];
export const CREW = {
tenzin:{name:'TENZIN',role:'KHANGRI TOWER',color:'#2b6b84',hat:'#d94826'},
pemba:{name:'PEMBA',role:'CHIEF MECHANIC',color:'#b56e28',hat:'#3c4a59'},
lhamo:{name:'LHAMO',role:'ALPINE DISPATCH',color:'#5b4478',hat:'#e09d32'},
};
