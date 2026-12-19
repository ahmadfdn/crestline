export const SECTORS={
khangri:{id:'khangri',label:'KHANGRI VALLEY',airfieldId:'khangri_27',skyZenith:'#184780',skyMid:'#4589bc',skyHorizon:'#f6bf7c',fogColor:'#e6cbad',fogDensity:0.00034,sunColor:'#fff0be',sunPos:[-420,200,-1450],snowTint:'#fbfaf5',rockTint:'#556474',valleyTint:'#2a4d42',stormTint:'#231c42',stormGlow:'#6e529e',ambientColor:'#c9dff2',windDirDeg:310,baseWindKt:16,iceAltFt:10200,precip:'light'},
sera:{id:'sera',label:'SERA GORGE',airfieldId:'sera_09',skyZenith:'#1b2f50',skyMid:'#3f6287',skyHorizon:'#daa97a',fogColor:'#97acbf',fogDensity:0.00056,sunColor:'#ffdfb0',sunPos:[380,145,-1350],snowTint:'#edf4fa',rockTint:'#485666',valleyTint:'#2a444a',stormTint:'#1f2947',stormGlow:'#52689c',ambientColor:'#9cb5cc',windDirDeg:345,baseWindKt:24,iceAltFt:9400,precip:'snow'},
nubra:{id:'nubra',label:'NUBRA GLACIER',airfieldId:'nubra_18',skyZenith:'#112f58',skyMid:'#3a74ad',skyHorizon:'#b9d8ec',fogColor:'#b7d0e0',fogDensity:0.00054,sunColor:'#fff5d6',sunPos:[-520,260,-1200],snowTint:'#f2f7fb',rockTint:'#465264',valleyTint:'#315066',stormTint:'#1f2b4a',stormGlow:'#4d6a9c',ambientColor:'#b0cae0',windDirDeg:275,baseWindKt:20,iceAltFt:9100,precip:'flurries'},
};
export const AIRFIELDS={
khangri_27:{id:'khangri_27',icao:'VNKR',name:'KHANGRI',rwyNum:'27',headingDeg:270,centerX:0,centerZ:-520,lengthM:290,widthM:28,baseY:168,slopeRatio:0.085},
sera_09:{id:'sera_09',icao:'VNSG',name:'SERA RIDGE',rwyNum:'09',headingDeg:90,centerX:0,centerZ:-540,lengthM:270,widthM:26,baseY:192,slopeRatio:0.095},
nubra_18:{id:'nubra_18',icao:'VNNB',name:'NUBRA GLACIER',rwyNum:'18',headingDeg:180,centerX:0,centerZ:-510,lengthM:320,widthM:30,baseY:210,slopeRatio:0.06},
};
export function getAirfieldForSector(sectorId){
if(sectorId==='sera') return AIRFIELDS.sera_09;
if(sectorId==='nubra') return AIRFIELDS.nubra_18;
return AIRFIELDS.khangri_27;
}
