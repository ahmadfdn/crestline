const mkRefit = (id, code, name, icon, desc, family, costMin, mods) => ({ id, code, name, icon, desc, family, costMin, mods });
export const REFITS = [
mkRefit('lean_mix', 'LNX', 'LEAN MIXTURE', 'fuel', 'Burn 8% less fuel', 'LONG LEGS', 5, { burnMult: 0.92 }),
mkRefit('aux_tank', 'AUX', 'WING AUX TANK', 'fuel', '+45 kg fuel cap', 'LONG LEGS', 7, { fuelCapAdd: 45 }),
mkRefit('carb_shield', 'CRB', 'HEATED CARB COWL', 'ice', 'Ice builds 28% slower', 'ANTI-ICE', 5, { iceMult: 0.72 }),
mkRefit('deice_boots', 'DIB', 'DE-ICE BOOTS', 'ice', 'Heat costs -6% pwr', 'ANTI-ICE', 6, { heatPenalty: 0.06 }),
mkRefit('vortex_gen', 'VTX', 'VORTEX GENERATORS', 'wing', 'Stall -4 kt', 'STOL WING', 5, { stallAddKt: -4 }),
mkRefit('slotted_flap', 'SLF', 'SLOTTED FLAPS', 'wing', '+18% flap lift', 'STOL WING', 6, { liftMult: 1.18 }),
mkRefit('carbon_prop', 'CPR', 'CARBON PROP', 'air', '+10% hi-alt thrust', 'HIGH AIR', 6, { thrustMult: 1.1 }),
mkRefit('turbo_waste', 'WST', 'WASTEGATE', 'air', 'Density loss halved', 'HIGH AIR', 8, { densityMitigation: 0.45 }),
mkRefit('tundra_bush', 'TND', 'TUNDRA STRUTS', 'gear', 'Gear shock -30%', 'TOUGH GEAR', 5, { gearArmor: 0.7 }),
mkRefit('ski_runners', 'SKD', 'COMPOSITE SKIDS', 'gear', '+80 fpm sink cushion', 'TOUGH GEAR', 4, { sinkBonusFpm: 80 }),
mkRefit('gust_vane', 'GVN', 'RIDGE TRIM VANE', 'storm', 'Gusts -18%', 'STORM EYE', 5, { gustMult: 0.82 }),
mkRefit('yaw_damp', 'YDM', 'YAW DAMPER', 'storm', 'Score bonus +20%', 'STORM EYE', 6, { scoreMult: 1.2 }),
mkRefit('oil_cooler', 'OIL', 'OIL COOLER', 'eng', 'Engine runs cooler', 'ENGINE', 4, { heatRateMult: 0.78 }),
mkRefit('mag_shield', 'MAG', 'SEALED MAGNETOS', 'eng', 'Eng hits -25%', 'ENGINE', 6, { engArmor: 0.75 }),
mkRefit('kevlar_skin', 'SPR', 'REINFORCED SPAR', 'armor', 'Frame hits -20%', 'ARMOR', 6, { frameArmor: 0.8 }),
mkRefit('flare_pods', 'STR', 'BRIGHT STROBES', 'approach', '+5m ring tolerance', 'APPROACH', 4, { ringPadM: 5 }),
mkRefit('papi_sync', 'GLD', 'GLIDE DIRECTOR', 'approach', '+6 kt speed window', 'APPROACH', 5, { speedPadKt: 6 }),
mkRefit('light_seats', 'LGT', 'STRIPPED CABIN', 'wing', '-45 kg empty mass', 'STOL WING', 7, { emptyMassAdd: -45 }),
mkRefit('oxygen_mask', 'OXY', 'OXYGEN RIG', 'air', '-3 kt hi-alt stall', 'HIGH AIR', 5, { stallAddKt: -3, densityMitigation: 0.2 }),
mkRefit('brake_chute', 'CHT', 'DROGUE CHUTE', 'gear', '+110 fpm landing pad', 'TOUGH GEAR', 6, { sinkBonusFpm: 110, gearArmor: 0.85 }),
];
export function computeRefitMods(ids = []) {
const mods = { burnMult: 1, fuelCapAdd: 0, iceMult: 1, heatPenalty: 0.12, stallAddKt: 0, liftMult: 1, thrustMult: 1, densityMitigation: 0, gearArmor: 1, sinkBonusFpm: 0, gustMult: 1, scoreMult: 1, heatRateMult: 1, engArmor: 1, frameArmor: 1, ringPadM: 0, speedPadKt: 0, emptyMassAdd: 0 };
for (const id of ids) {
const refit = REFITS.find((item) => item.id === id);
if (!refit?.mods) continue;
for (const [key, val] of Object.entries(refit.mods)) {
if (key.endsWith('Mult') || key.endsWith('Armor')) mods[key] *= val;
else if (key === 'heatPenalty') mods[key] = Math.min(mods[key], val);
else if (key === 'densityMitigation') mods[key] = Math.min(0.85, mods[key] + val);
else mods[key] += val;
}
}
return mods;
}