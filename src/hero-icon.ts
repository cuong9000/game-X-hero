import type {Id} from './dual.js';
import {palette} from './hero-skills.js';

// Transparent renders from scripts/bake-hero-portraits.mjs share the hero's in-game tint.
function tint(id:Id){
  return '#'+palette[id].toString(16).padStart(6,'0');
}

export function heroFigure(id:Id){
  return `<aside class="hero-figure" aria-hidden="true" style="--portrait-color:${tint(id)}66"><span style="background-image:url('/siege/champions/${id}-full.webp')"></span></aside>`;
}

export function heroIcon(id:Id){
  return `<span class="hero-icon" aria-hidden="true" style="--portrait-color:${tint(id)};--portrait:url('/siege/champions/${id}.webp')"></span>`;
}
