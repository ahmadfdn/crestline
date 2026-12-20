import { clamp, lerp } from './math.js';
import { getRidgeDraftFpm } from './alpine-terrain.js';
export function stepWindShear(state, sortie, sector, dt) {
state.gustPhase += dt * 0.9;
const gustWave = Math.sin(state.gustPhase) * 0.5 + Math.sin(state.gustPhase * 2.3 + 1.1) * 0.5;
state.windKt = Math.max(4, lerp(sector.baseWindKt, sortie.gustKt, clamp(0.5 + gustWave * 0.5, 0, 1)) * state.mods.gustMult);
state.maxWindSeenKt = Math.max(state.maxWindSeenKt, state.windKt);
const relWindRad = ((state.windDirDeg - state.headingDeg) * Math.PI) / 180;
state.crosswindKt = Math.sin(relWindRad) * state.windKt;
state.headwindKt = Math.cos(relWindRad) * state.windKt;
state.draftFpm = state.onGround ? 0 : getRidgeDraftFpm(state.x, state.z, sector.id, state.windKt);
}