const mkFrame = (id, code, name, role, emptyMassKg, maxTakeoffKg, maxFuelKg, burnRateKgMin, cruiseKt, stallCleanKt, stallFlap2Kt, maxPowerKw, wingArea, engines, hasSkis, twinBoom, primary, accent, stripe, metal) => ({
id, code, name, role, emptyMassKg, maxTakeoffKg, maxFuelKg, burnRateKgMin, cruiseKt, stallCleanKt, stallFlap2Kt, maxPowerKw, wingArea, engines, hasSkis, twinBoom, livery: { primary, accent, stripe, metal },
});
export const AIRFRAMES = [
mkFrame('kestrel', 'CL-07', 'KESTREL ST-4', 'Single-Prop Bush STOL', 760, 1380, 260, 2.15, 92, 52, 40, 290, 17.5, 1, false, false, '#f4ecda', '#d94826', '#1d2b3e', '#6a7888'),
mkFrame('ibex', 'CL-12', 'IBEX TWIN-8', 'Twin-Prop Cargo STOL', 1420, 2450, 420, 3.4, 112, 60, 46, 510, 26, 2, false, false, '#edf1f4', '#235e9c', '#e89d28', '#5c6b78'),
mkFrame('lammergeier', 'CL-03', 'LAMMERGEIER S-2', 'Alpine Ski-Scout', 640, 1120, 210, 1.75, 86, 46, 35, 240, 15.8, 1, true, false, '#f5efe0', '#1f7a5a', '#e08b24', '#566470'),
mkFrame('yeti', 'CL-19', 'YETI V4', 'Twin-Boom High-Alt Turbo', 980, 1760, 320, 2.55, 104, 50, 38, 410, 21, 2, true, true, '#f4eee0', '#c97312', '#1d2b3e', '#627280'),
];