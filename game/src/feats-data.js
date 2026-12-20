export const FEATS = [
{ id: 'first_touch', icon: 'wing', label: 'First Strip', desc: 'First cliff landing' },
{ id: 'greaser', icon: 'gear', label: 'Greaser', desc: 'Touchdown <180 fpm' },
{ id: 'on_rails', icon: 'approach', label: 'On Rails', desc: 'Reach x8 streak' },
{ id: 'centerline', icon: 'approach', label: 'Centerline', desc: 'Within 2 m of CL' },
{ id: 'thin_air', icon: 'air', label: 'Thin Air Ace', desc: 'Above 11,000 ft' },
{ id: 'ice_breaker', icon: 'ice', label: 'Ice Breaker', desc: 'Clear carb ice' },
{ id: 'bingo_safe', icon: 'fuel', label: 'Bingo Hero', desc: 'Land <15% fuel' },
{ id: 'full_pack', icon: 'storm', label: 'Six-Pack Pro', desc: '10 clean turns' },
{ id: 'gust_rider', icon: 'storm', label: 'Gust Rider', desc: '30 kt whiteout' },
{ id: 'clean_bird', icon: 'armor', label: 'Clean Bird', desc: 'Zero dmg sortie' },
{ id: 'drop_zone', icon: 'fuel', label: 'Bullseye Drop', desc: 'Crate on target' },
{ id: 'medevac_pro', icon: 'wing', label: 'Steady Hands', desc: 'Soft medevac' },
{ id: 'dead_stick', icon: 'air', label: 'Silent Glide', desc: 'Pass glide sortie' },
{ id: 'half_campaign', icon: 'armor', label: 'Ridge Veteran', desc: 'Clear 6 sorties' },
{ id: 'all_sorties', icon: 'approach', label: 'Everyone Home', desc: 'Clear all 12' },
{ id: 'refit_nerd', icon: 'eng', label: 'Hangar Chief', desc: '3+ refits fitted' },
{ id: 'low_scud', icon: 'storm', label: 'Gorge Runner', desc: 'Sera on speed' },
{ id: 'divert_wise', icon: 'eng', label: 'Sound Call', desc: '3 flight calls' },
{ id: 'crab_master', icon: 'gear', label: 'Crab Master', desc: '12+ kt crosswind' },
{ id: 'gold_season', icon: 'air', label: 'S-Grade Wing', desc: 'Season grade S' },
{ id: 'chomo_ace', icon: 'approach', label: 'Chomo Ace', desc: 'Land Chomo 36' },
{ id: 'yeti_pilot', icon: 'wing', label: 'Yeti Pilot', desc: 'Fly Yeti V4' },
{ id: 'twin_crew', icon: 'eng', label: 'Twin Crew', desc: 'Fly twin-prop' },
{ id: 'storm_runner', icon: 'storm', label: 'Storm Runner', desc: 'Beat front <5m' },
];
export function evaluateSortieFeats(c, fl, srt, sct, m, rings, td, af) {
const u = c.unlockedFeats;
if (td.grade === 'GREASER') u.add('greaser');
if (Math.abs(td.offClM) <= 2) u.add('centerline');
if (fl.maxMslFtReached >= 11000) u.add('thin_air');
if (fl.carbIceCleared) u.add('ice_breaker');
if (c.sortieResults.length === 1) u.add('first_touch');
if (m.bestTierIndex >= 3) u.add('on_rails');
if (fl.fuelKg / fl.maxFuelKg < 0.15) u.add('bingo_safe');
if (c.totalCleanTurns >= 10) u.add('full_pack');
if (fl.maxWindSeenKt >= 30) u.add('gust_rider');
if (fl.damageTakenTotal === 0) u.add('clean_bird');
if (srt.type === 'glide') u.add('dead_stick');
if (sct.id === 'sera' && m.ringsOnSpeed >= Math.ceil(rings.length * 0.7)) u.add('low_scud');
if (sct.id === 'chomo') u.add('chomo_ace');
if (af?.id === 'yeti') u.add('yeti_pilot');
if (af?.engines === 2) u.add('twin_crew');
if (Math.abs(fl.crosswindKt) >= 12) u.add('crab_master');
if (c.sortieResults.length >= 6) u.add('half_campaign');
if (c.sortieResults.length >= 12) { u.add('all_sorties'); if (c.stormRemainingSec < 300) u.add('storm_runner'); }
}
