export const SECTORS = {
khangri: { id: 'khangri', label: 'KHANGRI VALLEY', airfieldId: 'khangri_27', skyZenith: '#143b70', skyMid: '#3c7eb5', skyHorizon: '#ffbe70', fogColor: '#ebd0ae', fogDensity: 0.00028, sunColor: '#ffe9a8', sunPos: [-420, 190, -1450], snowTint: '#fff8ec', rockTint: '#566474', valleyTint: '#2b5046', stormTint: '#1f1b3f', stormGlow: '#6b4f9c', ambientColor: '#d0e2f4', windDirDeg: 310, baseWindKt: 16, iceAltFt: 10200, precip: 'light' },
sera: { id: 'sera', label: 'SERA GORGE', airfieldId: 'sera_09', skyZenith: '#182b4d', skyMid: '#3a5d85', skyHorizon: '#e8ad76', fogColor: '#9fb4c8', fogDensity: 0.00046, sunColor: '#ffdfb0', sunPos: [380, 145, -1350], snowTint: '#edf4fa', rockTint: '#485666', valleyTint: '#2a444a', stormTint: '#1b2645', stormGlow: '#52689c', ambientColor: '#9cb5cc', windDirDeg: 345, baseWindKt: 24, iceAltFt: 9400, precip: 'snow' },
nubra: { id: 'nubra', label: 'NUBRA GLACIER', airfieldId: 'nubra_18', skyZenith: '#10305a', skyMid: '#3a78b5', skyHorizon: '#c9e4f5', fogColor: '#bdd6e6', fogDensity: 0.00045, sunColor: '#fff5d6', sunPos: [-520, 260, -1200], snowTint: '#f2f7fb', rockTint: '#465264', valleyTint: '#315066', stormTint: '#1e2b4d', stormGlow: '#4d6a9c', ambientColor: '#b0cae0', windDirDeg: 275, baseWindKt: 20, iceAltFt: 9100, precip: 'flurries' },
chomo: { id: 'chomo', label: 'CHOMO HIGH PASS', airfieldId: 'chomo_36', skyZenith: '#1a274c', skyMid: '#5a5f8c', skyHorizon: '#ffa968', fogColor: '#d9b596', fogDensity: 0.00036, sunColor: '#ffd29a', sunPos: [-460, 170, -1400], snowTint: '#fff3e4', rockTint: '#594e5a', valleyTint: '#32424d', stormTint: '#261a3b', stormGlow: '#8b4e6e', ambientColor: '#d9b8a2', windDirDeg: 290, baseWindKt: 26, iceAltFt: 9000, precip: 'flurries' },
};
export const AIRFIELDS = {
khangri_27: { id: 'khangri_27', icao: 'VNKR', name: 'KHANGRI', rwyNum: '27', headingDeg: 270, centerX: 0, centerZ: -520, lengthM: 290, widthM: 28, baseY: 168, slopeRatio: 0.085 },
sera_09: { id: 'sera_09', icao: 'VNSG', name: 'SERA RIDGE', rwyNum: '09', headingDeg: 90, centerX: 0, centerZ: -540, lengthM: 270, widthM: 26, baseY: 192, slopeRatio: 0.095 },
nubra_18: { id: 'nubra_18', icao: 'VNNB', name: 'NUBRA GLACIER', rwyNum: '18', headingDeg: 180, centerX: 0, centerZ: -510, lengthM: 320, widthM: 30, baseY: 210, slopeRatio: 0.06 },
chomo_36: { id: 'chomo_36', icao: 'VNCH', name: 'CHOMO PASS', rwyNum: '36', headingDeg: 360, centerX: 0, centerZ: -530, lengthM: 255, widthM: 25, baseY: 224, slopeRatio: 0.105 },
};
export function getAirfieldForSector(id) {
return id === 'sera' ? AIRFIELDS.sera_09 : id === 'nubra' ? AIRFIELDS.nubra_18 : id === 'chomo' ? AIRFIELDS.chomo_36 : AIRFIELDS.khangri_27;
}
