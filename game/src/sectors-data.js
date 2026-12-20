const mkSector = (id, label, airfieldId, skyZenith, skyMid, skyHorizon, fogColor, fogDensity, sunColor, sunPos, snowTint, rockTint, valleyTint, stormTint, stormGlow, ambientColor, windDirDeg, baseWindKt, iceAltFt, precip) => ({
id, label, airfieldId, skyZenith, skyMid, skyHorizon, fogColor, fogDensity, sunColor, sunPos, snowTint, rockTint, valleyTint, stormTint, stormGlow, ambientColor, windDirDeg, baseWindKt, iceAltFt, precip,
});
const mkField = (id, icao, name, rwyNum, headingDeg, centerX, centerZ, lengthM, widthM, baseY, slopeRatio) => ({
id, icao, name, rwyNum, headingDeg, centerX, centerZ, lengthM, widthM, baseY, slopeRatio,
});
export const SECTORS = {
khangri: mkSector('khangri', 'KHANGRI VALLEY', 'khangri_27', '#184780', '#4589bc', '#f6bf7c', '#e6cbad', 0.00032, '#fff0be', [-420, 200, -1450], '#fbfaf5', '#556474', '#2a4d42', '#231c42', '#6e529e', '#c9dff2', 310, 16, 10200, 'light'),
sera: mkSector('sera', 'SERA GORGE', 'sera_09', '#1b2f50', '#3f6287', '#daa97a', '#97acbf', 0.00052, '#ffdfb0', [380, 145, -1350], '#edf4fa', '#485666', '#2a444a', '#1f2947', '#52689c', '#9cb5cc', 345, 24, 9400, 'snow'),
nubra: mkSector('nubra', 'NUBRA GLACIER', 'nubra_18', '#112f58', '#3a74ad', '#b9d8ec', '#b7d0e0', 0.00048, '#fff5d6', [-520, 260, -1200], '#f2f7fb', '#465264', '#315066', '#1f2b4a', '#4d6a9c', '#b0cae0', 275, 20, 9100, 'flurries'),
chomo: mkSector('chomo', 'CHOMO HIGH PASS', 'chomo_36', '#1a274c', '#5a5f8c', '#ffa968', '#d9b596', 0.00036, '#ffd29a', [-460, 170, -1400], '#fff3e4', '#594e5a', '#32424d', '#261a3b', '#8b4e6e', '#d9b8a2', 290, 26, 9000, 'flurries'),
};
export const AIRFIELDS = {
khangri_27: mkField('khangri_27', 'VNKR', 'KHANGRI', '27', 270, 0, -520, 290, 28, 168, 0.085),
sera_09: mkField('sera_09', 'VNSG', 'SERA RIDGE', '09', 90, 0, -540, 270, 26, 192, 0.095),
nubra_18: mkField('nubra_18', 'VNNB', 'NUBRA GLACIER', '18', 180, 0, -510, 320, 30, 210, 0.06),
chomo_36: mkField('chomo_36', 'VNCH', 'CHOMO PASS', '36', 360, 0, -530, 255, 25, 224, 0.105),
};
export function getAirfieldForSector(id) {
return id === 'sera' ? AIRFIELDS.sera_09 : id === 'nubra' ? AIRFIELDS.nubra_18 : id === 'chomo' ? AIRFIELDS.chomo_36 : AIRFIELDS.khangri_27;
}