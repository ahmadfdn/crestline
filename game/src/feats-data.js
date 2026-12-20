const mkFeat = (id, icon, label, desc) => ({ id, icon, label, desc });
export const FEATS = [
mkFeat('first_touch', 'wing', 'First Strip', 'First cliff landing'),
mkFeat('greaser', 'gear', 'Greaser', 'Touchdown <180 fpm'),
mkFeat('on_rails', 'approach', 'On Rails', 'Reach x8 streak'),
mkFeat('centerline', 'approach', 'Centerline', 'Within 2 m of CL'),
mkFeat('thin_air', 'air', 'Thin Air Ace', 'Above 11,000 ft'),
mkFeat('ice_breaker', 'ice', 'Ice Breaker', 'Clear carb ice'),
mkFeat('bingo_safe', 'fuel', 'Bingo Hero', 'Land <15% fuel'),
mkFeat('full_pack', 'storm', 'Six-Pack Pro', '10 clean turns'),
mkFeat('gust_rider', 'storm', 'Gust Rider', '30 kt whiteout'),
mkFeat('clean_bird', 'armor', 'Clean Bird', 'Zero dmg sortie'),
mkFeat('drop_zone', 'fuel', 'Bullseye Drop', 'Crate on target'),
mkFeat('medevac_pro', 'wing', 'Steady Hands', 'Soft medevac'),
mkFeat('dead_stick', 'air', 'Silent Glide', 'Pass glide sortie'),
mkFeat('half_campaign', 'armor', 'Ridge Veteran', 'Clear 6 sorties'),
mkFeat('all_sorties', 'approach', 'Everyone Home', 'Clear all 12'),
mkFeat('refit_nerd', 'eng', 'Hangar Chief', '3+ refits fitted'),
mkFeat('low_scud', 'storm', 'Gorge Runner', 'Sera on speed'),
mkFeat('divert_wise', 'eng', 'Sound Call', '3 flight calls'),
mkFeat('crab_master', 'gear', 'Crab Master', '12+ kt crosswind'),
mkFeat('gold_season', 'air', 'S-Grade Wing', 'Season grade S'),
mkFeat('chomo_ace', 'approach', 'Chomo Ace', 'Land Chomo 36'),
mkFeat('yeti_pilot', 'wing', 'Yeti Pilot', 'Fly Yeti V4'),
mkFeat('twin_crew', 'eng', 'Twin Crew', 'Fly twin-prop'),
mkFeat('storm_runner', 'storm', 'Storm Runner', 'Beat front <5m'),
];
export function evaluateSortieFeats(campaign, flight, sortie, sector, metrics, rings, touchdown, airframe) {
const unlocked = campaign.unlockedFeats;
const grant = (cond, id) => { if (cond) unlocked.add(id); };
grant(touchdown.grade === 'GREASER', 'greaser');
grant(Math.abs(touchdown.offClM) <= 2, 'centerline');
grant(flight.maxMslFtReached >= 11000, 'thin_air');
grant(flight.carbIceCleared, 'ice_breaker');
grant(campaign.sortieResults.length === 1, 'first_touch');
grant(metrics.bestTierIndex >= 3, 'on_rails');
grant(flight.fuelKg / flight.maxFuelKg < 0.15, 'bingo_safe');
grant(campaign.totalCleanTurns >= 10, 'full_pack');
grant(flight.maxWindSeenKt >= 30, 'gust_rider');
grant(flight.damageTakenTotal === 0, 'clean_bird');
grant(sortie.type === 'glide', 'dead_stick');
grant(sector.id === 'sera' && metrics.ringsOnSpeed >= Math.ceil(rings.length * 0.7), 'low_scud');
grant(sector.id === 'chomo', 'chomo_ace');
grant(airframe?.id === 'yeti', 'yeti_pilot');
grant(airframe?.engines === 2, 'twin_crew');
grant(Math.abs(flight.crosswindKt) >= 12, 'crab_master');
grant(campaign.sortieResults.length >= 6, 'half_campaign');
grant(campaign.sortieResults.length >= 12, 'all_sorties');
grant(campaign.sortieResults.length >= 12 && campaign.stormRemainingSec < 300, 'storm_runner');
}