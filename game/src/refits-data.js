export const REFITS = [
{ id: 'lean_mix', code: 'LNX', name: 'LEAN MIXTURE', icon: 'fuel', desc: 'Burn 8% less fuel', family: 'LONG LEGS', costMin: 5, mods: { burnMult: 0.92 } },
{ id: 'aux_tank', code: 'AUX', name: 'WING AUX TANK', icon: 'fuel', desc: '+45 kg fuel cap', family: 'LONG LEGS', costMin: 7, mods: { fuelCapAdd: 45 } },
{ id: 'carb_shield', code: 'CRB', name: 'HEATED CARB COWL', icon: 'ice', desc: 'Ice builds 28% slower', family: 'ANTI-ICE', costMin: 5, mods: { iceMult: 0.72 } },
{ id: 'deice_boots', code: 'DIB', name: 'DE-ICE BOOTS', icon: 'ice', desc: 'Heat costs -6% pwr', family: 'ANTI-ICE', costMin: 6, mods: { heatPenalty: 0.06 } },
{ id: 'vortex_gen', code: 'VTX', name: 'VORTEX GENERATORS', icon: 'wing', desc: 'Stall -4 kt', family: 'STOL WING', costMin: 5, mods: { stallAddKt: -4 } },
{ id: 'slotted_flap', code: 'SLF', name: 'SLOTTED FLAPS', icon: 'wing', desc: '+18% flap lift', family: 'STOL WING', costMin: 6, mods: { liftMult: 1.18 } },
{ id: 'carbon_prop', code: 'CPR', name: 'CARBON PROP', icon: 'air', desc: '+10% hi-alt thrust', family: 'HIGH AIR', costMin: 6, mods: { thrustMult: 1.1 } },
{ id: 'turbo_waste', code: 'WST', name: 'WASTEGATE', icon: 'air', desc: 'Density loss halved', family: 'HIGH AIR', costMin: 8, mods: { densityMitigation: 0.45 } },
{ id: 'tundra_bush', code: 'TND', name: 'TUNDRA STRUTS', icon: 'gear', desc: 'Gear shock -30%', family: 'TOUGH GEAR', costMin: 5, mods: { gearArmor: 0.7 } },
{ id: 'ski_runners', code: 'SKD', name: 'COMPOSITE SKIDS', icon: 'gear', desc: '+80 fpm sink cushion', family: 'TOUGH GEAR', costMin: 4, mods: { sinkBonusFpm: 80 } },
{ id: 'gust_vane', code: 'GVN', name: 'RIDGE TRIM VANE', icon: 'storm', desc: 'Gusts -18%', family: 'STORM EYE', costMin: 5, mods: { gustMult: 0.82 } },
{ id: 'yaw_damp', code: 'YDM', name: 'YAW DAMPER', icon: 'storm', desc: 'Score bonus +20%', family: 'STORM EYE', costMin: 6, mods: { scoreMult: 1.2 } },
{ id: 'oil_cooler', code: 'OIL', name: 'OIL COOLER', icon: 'eng', desc: 'Engine runs cooler', family: 'ENGINE', costMin: 4, mods: { heatRateMult: 0.78 } },
{ id: 'mag_shield', code: 'MAG', name: 'SEALED MAGNETOS', icon: 'eng', desc: 'Eng hits -25%', family: 'ENGINE', costMin: 6, mods: { engArmor: 0.75 } },
{ id: 'kevlar_skin', code: 'SPR', name: 'REINFORCED SPAR', icon: 'armor', desc: 'Frame hits -20%', family: 'ARMOR', costMin: 6, mods: { frameArmor: 0.8 } },
{ id: 'flare_pods', code: 'STR', name: 'BRIGHT STROBES', icon: 'approach', desc: '+5m ring tolerance', family: 'APPROACH', costMin: 4, mods: { ringPadM: 5 } },
{ id: 'papi_sync', code: 'GLD', name: 'GLIDE DIRECTOR', icon: 'approach', desc: '+6 kt speed window', family: 'APPROACH', costMin: 5, mods: { speedPadKt: 6 } },
{ id: 'light_seats', code: 'LGT', name: 'STRIPPED CABIN', icon: 'wing', desc: '-45 kg empty mass', family: 'STOL WING', costMin: 7, mods: { emptyMassAdd: -45 } },
{ id: 'oxygen_mask', code: 'OXY', name: 'OXYGEN RIG', icon: 'air', desc: '-3 kt hi-alt stall', family: 'HIGH AIR', costMin: 5, mods: { stallAddKt: -3, densityMitigation: 0.2 } },
{ id: 'brake_chute', code: 'CHT', name: 'DROGUE CHUTE', icon: 'gear', desc: '+110 fpm landing pad', family: 'TOUGH GEAR', costMin: 6, mods: { sinkBonusFpm: 110, gearArmor: 0.85 } },
];
export function computeRefitMods(ids = []) {
const m = { burnMult: 1, fuelCapAdd: 0, iceMult: 1, heatPenalty: 0.12, stallAddKt: 0, liftMult: 1, thrustMult: 1, densityMitigation: 0, gearArmor: 1, sinkBonusFpm: 0, gustMult: 1, scoreMult: 1, heatRateMult: 1, engArmor: 1, frameArmor: 1, ringPadM: 0, speedPadKt: 0, emptyMassAdd: 0 };
for (const id of ids) {
const r = REFITS.find(x => x.id === id);
if (!r?.mods) continue;
for (const [k, v] of Object.entries(r.mods)) {
if (k.endsWith('Mult') || k.endsWith('Armor')) m[k] *= v;
else if (k === 'heatPenalty') m[k] = Math.min(m[k], v);
else if (k === 'densityMitigation') m[k] = Math.min(0.85, m[k] + v);
else m[k] += v;
}
}
return m;
}
