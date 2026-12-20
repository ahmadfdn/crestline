const mkSortie = (id, name, sector, type, cargoKg, ringCount, speedBand, gustKt, icingRate, radioBrief) => ({ id, code: `S${id}`, name, sector, type, cargoKg, ringCount, speedBand, gustKt, icingRate, radioBrief });
export const SORTIES = [
mkSortie(1, 'CHECK RIDE', 'khangri', 'rings', 80, 6, [68, 98], 18, 0.25, 'Clear alpenglow on Khangri 27. Mind thin air.'),
mkSortie(2, 'RIDGE CORRIDOR', 'khangri', 'rings', 130, 7, [72, 102], 21, 0.4, 'Wave lift on sunlit face; watch leeward sink.'),
mkSortie(3, 'VALLEY MAIL', 'khangri', 'drop', 160, 5, [64, 92], 22, 0.45, 'Drop mail sacks on orange smoke markers.'),
mkSortie(4, 'BASECAMP MEDEVAC', 'sera', 'medevac', 210, 6, [66, 94], 26, 0.72, 'Patient aboard — keep sink <280 fpm on Sera 09.'),
mkSortie(5, 'GORGE AIRDROP', 'sera', 'drop', 240, 5, [62, 88], 25, 0.65, 'Low slow pass with flaps-2, hit SPACE.'),
mkSortie(6, 'GLACIAL BEACONS', 'nubra', 'drop', 170, 7, [70, 98], 28, 0.9, 'Sub-zero deck over Nubra. Cycle heat [H].'),
mkSortie(7, 'CHOMO SUPPLY', 'chomo', 'rings', 200, 7, [68, 96], 29, 0.85, 'High razorback strip at Chomo 36. Light flare.'),
mkSortie(8, 'CROSSWIND RELIEF', 'sera', 'rings', 220, 8, [68, 96], 31, 0.8, 'Katabatic gusts off spire; kick straight late.'),
mkSortie(9, 'DEAD-STICK GLIDE', 'nubra', 'glide', 110, 6, [60, 86], 24, 0.6, 'Surge! Power capped — trade alt for speed.'),
mkSortie(10, 'PASS MEDEVAC', 'chomo', 'medevac', 195, 6, [66, 92], 32, 0.9, 'Crimson dusk over Chomo. Gentle touchdown!'),
mkSortie(11, 'GLACIER EVAC', 'nubra', 'rings', 215, 8, [70, 96], 33, 0.88, 'Whiteout moving in fast from the north wall.'),
mkSortie(12, 'LAST WHITEOUT', 'khangri', 'final', 230, 10, [72, 96], 34, 0.85, 'Flare path lit on 27, gusts 34 kt. Bring Seven home.'),
];
export const CREW = {
tenzin: { name: 'TENZIN', role: 'KHANGRI TOWER', color: '#2b6b84', hat: '#d94826' },
pemba: { name: 'PEMBA', role: 'CHIEF MECHANIC', color: '#b56e28', hat: '#3c4a59' },
lhamo: { name: 'LHAMO', role: 'ALPINE DISPATCH', color: '#5b4478', hat: '#e09d32' },
};