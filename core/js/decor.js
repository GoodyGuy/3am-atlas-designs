// The scenery of each design lives in its own theme.js; this file only passes it on to the engine.
const T = () => globalThis.THEME || {}, S = () => T().scene || {};
export const skyHTML = () => S().sky || '', starsHTML = () => '', orbitHTML = () => S().orbit || '', hillsHTML = () => S().hills || '', CAMP = [];
export const layCamp = () => S().lay?.(), driveOn = on => S().drive?.(on);
export function dressPage(name) { const top = document.querySelector('.page-top'); if (top) { top.dataset.page = name; T().banner?.(top, name); } }
