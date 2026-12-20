import { clamp } from './math.js';
export function stepCarbIcing(state, sortie, sector, dt) {
const inIceBand = state.mslFt > sector.iceAltFt && !state.onGround;
if (state.carbHeat) {
if (state.icingPct > 18 && state.icingPct - dt * 11 <= 18) state.carbIceCleared = true;
state.icingPct = Math.max(0, state.icingPct - dt * 11);
} else if (inIceBand) {
const rate = sortie.icingRate * 1.4 * state.mods.iceMult * (sector.precip === 'snow' ? 1.3 : 1);
state.icingPct = clamp(state.icingPct + dt * rate, 0, 100);
} else state.icingPct = Math.max(0, state.icingPct - dt * 1.6);
}
export function getIcingPowerFactor(state) {
const iceLoss = 1 - (state.icingPct / 100) * 0.28;
const heatPenalty = state.carbHeat ? 1 - state.mods.heatPenalty : 1;
return iceLoss * heatPenalty;
}
export function getWindshieldFrostRatio(icingPct) {
return clamp((icingPct - 8) / 70, 0, 1);
}