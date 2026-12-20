export function svgCheck(){
return '<svg width="9" height="9" viewBox="0 0 12 12"><path d="M2 6.5l2.5 2.5L10 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
}
export function svgMute(muted){
return muted
?'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>'
:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 010 7"/></svg>';
}
export function renderFamilyIconSvg(family,size=12){
const map={
fuel:'<path d="M5 21V5a2 2 0 012-2h6a2 2 0 012 2v16M5 10h10M15 8l3 2v7a1 1 0 002 0V9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
ice:'<path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
wing:'<path d="M2 15l10-6 10 3-4 4H6z" fill="currentColor"/>',
air:'<path d="M3 10h11a3 3 0 10-3-3M3 15h14a2.5 2.5 0 11-2.5 2.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
gear:'<circle cx="12" cy="14" r="6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 8V3M8 3h8" stroke="currentColor" stroke-width="2.2"/>',
storm:'<path d="M13 2L4 14h7l-1 8 10-12h-7z" fill="currentColor"/>',
eng:'<circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M19.1 4.9l-2.8 2.8M7.7 16.3l-2.8 2.8" stroke="currentColor" stroke-width="2.1"/>',
armor:'<path d="M12 2l8 4v6c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6z" fill="none" stroke="currentColor" stroke-width="2.2"/>',
approach:'<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
};
return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${map[family] || map.wing}</svg>`;
}
export function renderAirframeSvg(damage){
const c=(p)=>(p>=80?'#2fa85a':p>=55?'#e59524':'#e04a2b');
return `<svg viewBox="0 0 110 66" width="96" height="58" aria-hidden="true"><rect x="49" y="5" width="12" height="54" rx="5" fill="${c(damage.airframe)}" stroke="#141a22" stroke-width="2"/><rect x="6" y="23" width="44" height="10" rx="3" fill="${c(damage.leftAileron)}" stroke="#141a22" stroke-width="2"/><rect x="60" y="23" width="44" height="10" rx="3" fill="${c(damage.airframe)}" stroke="#141a22" stroke-width="2"/><rect x="20" y="32" width="24" height="5.5" rx="2" fill="${c(damage.leftFlap)}" stroke="#141a22" stroke-width="1.5"/><rect x="66" y="32" width="24" height="5.5" rx="2" fill="${c(damage.rightFlap)}" stroke="#141a22" stroke-width="1.5"/><rect x="38" y="50" width="34" height="6.5" rx="2" fill="${c(damage.airframe)}" stroke="#141a22" stroke-width="1.7"/><circle cx="55" cy="11" r="5.5" fill="${c(damage.engine)}" stroke="#141a22" stroke-width="2"/><circle cx="42" cy="37" r="3.8" fill="${c(damage.gear)}" stroke="#141a22" stroke-width="1.5"/><circle cx="68" cy="37" r="3.8" fill="${c(damage.gear)}" stroke="#141a22" stroke-width="1.5"/></svg>`;
}
export function renderCrewPortraitSvg(crew){
return `<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true"><rect width="48" height="48" rx="6" fill="#233447" stroke="#141b24" stroke-width="2"/><path d="M4 48L12 33h24l8 15z" fill="${crew.color}" stroke="#141b24" stroke-width="1.6"/><path d="M16 33l8 8 8-8-4-2h-8z" fill="${crew.hat}" stroke="#141b24" stroke-width="1.2"/><path d="M16 18l2-7h12l2 7-2 10-6 4-6-4z" fill="#dfa97e" stroke="#141b24" stroke-width="1.4"/><path d="M24 11h6l2 7-2 10-6 4z" fill="rgba(70,40,20,0.16)"/><path d="M14 17l2-8h16l2 8-6-2h-8z" fill="${crew.hat}" stroke="#141b24" stroke-width="1.4"/><rect x="16" y="13" width="7" height="4.2" rx="1.2" fill="#8fd3e8" stroke="#141b24" stroke-width="1.2"/><rect x="25" y="13" width="7" height="4.2" rx="1.2" fill="#8fd3e8" stroke="#141b24" stroke-width="1.2"/><rect x="13" y="18" width="3.5" height="8" rx="1.5" fill="#273240" stroke="#141b24" stroke-width="1"/><rect x="31.5" y="18" width="3.5" height="8" rx="1.5" fill="#273240" stroke="#141b24" stroke-width="1"/><path d="M14 24l8 3.5" stroke="#141b24" stroke-width="1.5" stroke-linecap="round"/><rect x="21.5" y="26.3" width="3.2" height="2.4" rx="1" fill="#141b24"/><path d="M19 20.5l3 .3m4 0l3-.3M24 21l-.5 3.5h1.5" stroke="#141b24" stroke-width="1.3" fill="none" stroke-linecap="round"/></svg>`;
}
export function renderAirframeThumbSvg(af){
const gear=af.hasSkis?`<rect x="24" y="22" width="16" height="2.4" rx="1" fill="${af.livery.accent}"/>`:`<circle cx="30" cy="22" r="3.6" fill="#181f27" stroke="#c8d2de" stroke-width="0.9"/>`;
const prop=af.engines===2?`<rect x="26" y="10" width="9" height="4" rx="1.5" fill="${af.livery.accent}"/><line x1="25" y1="6" x2="25" y2="18" stroke="#dbe5f0" stroke-width="1.4"/>`:`<line x1="48" y1="7" x2="48" y2="21" stroke="#dbe5f0" stroke-width="1.4"/>`;
const boom=af.twinBoom?`<rect x="10" y="9" width="24" height="2" fill="${af.livery.stripe}"/>`:'';
return `<svg viewBox="0 0 56 28" width="42" height="20" aria-hidden="true"><path d="M8 10l3-6h5l-1 8h27l5 1v5H12z" fill="${af.livery.primary}" stroke="#141b24" stroke-width="1.2"/><path d="M8 10l3-6h5l-1 7z" fill="${af.livery.accent}"/><rect x="22" y="8" width="18" height="2.6" rx="1" fill="${af.livery.accent}"/><rect x="14" y="14.2" width="32" height="1.8" fill="${af.livery.stripe}"/>${boom}${prop}${gear}</svg>`;
}
