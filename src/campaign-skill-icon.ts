import type {Kind,Skill} from './hero-skills.js';
import {heroImages,skillImages} from './war3x-icons.js';

export const spellKeys=['Q','W','E','R','S','D'];
export const touchUI=typeof matchMedia!=='undefined'&&matchMedia('(pointer: coarse), (hover: none)').matches;
export const desktopHint=(text:string)=>touchUI?'':text;
export const ink=(color:number)=>'#'+color.toString(16).padStart(6,'0');
// Imported map labels are text, including when used in quoted button attributes.
export const escapeText=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');

// Single silhouettes stay legible in the small circular buttons on touch screens.
const glyph:Record<Kind,string>={
  slash:'M9 46 Q39 38 50 9 Q52 40 9 46Z M13 53 Q42 50 53 28 Q47 53 13 53Z',
  spin:'M10 36 C3 15 30 2 47 16 Q21 10 10 36Z M37 10 Q66 19 46 46 Q57 22 37 10Z M53 37 Q45 62 17 48 Q42 52 53 37Z M30 53 Q2 41 19 20 Q12 42 30 53Z M32 20 L42 32 32 44 22 32Z',
  wave:'M6 41 C19 41 16 11 40 13 Q55 13 56 29 Q46 19 38 31 Q32 40 53 38 C42 56 21 52 6 41Z M17 51 Q30 57 50 46 Q40 61 17 51Z',
  bolt:'M35 8 L16 36 29 35 23 56 49 24 35 26 46 8Z',
  chain:'M16 14 L27 15 24 24 33 24 25 34 49 21 46 9 56 18 55 27 36 33 41 44 48 45 44 54 35 55 34 42 29 38 10 48 21 30 13 29Z',
  volley:'M9 43 L18 20 13 20 24 9 25 24 21 22Z M14 50 L38 19 32 18 48 11 44 28 41 22Z M21 55 L45 35 40 33 56 29 49 44 48 38Z',
  blast:'M32 7 L37 23 51 12 44 27 57 29 43 35 54 50 37 42 32 58 27 42 10 52 22 36 6 29 24 26 16 14 29 23Z',
  storm:'M10 29 Q5 17 19 16 Q28 1 40 15 Q55 14 54 28Z M22 31 L34 31 25 43 29 43 12 56 19 42 15 42Z M41 31 L52 31 39 55 43 42 37 42Z',
  quake:'M9 43 L17 26 27 30 31 50 19 49Z M34 51 L38 30 50 24 56 44 47 49Z M9 19 L22 14 31 25 21 21Z M32 7 L39 11 33 23 28 13Z M44 16 L54 13 52 19 39 23Z',
  nova:'M32 6 L37 20 50 14 44 27 58 32 44 37 50 50 37 44 32 58 27 44 14 50 20 37 6 32 20 27 14 14 27 20Z M32 20 L20 32 32 44 44 32Z',
  heal:'M27 12 H37 V26 H51 V37 H37 V52 H27 V37 H13 V26 H27Z M47 9 L49 15 55 17 49 19 47 25 45 19 39 17 45 15Z',
  shield:'M32 8 L52 17 Q50 43 32 56 Q14 43 12 17Z M32 16 L20 22 Q22 38 32 47Z',
  frenzy:'M14 15 L26 24 28 7 37 23 51 13 48 39 37 53 40 36 32 45 24 36 27 53 15 40Z M20 27 L22 34 29 33Z M44 27 L35 33 42 34Z',
  summon:'M32 8 L41 21 32 32 23 21Z M14 23 L30 36 50 23 56 31 49 44 43 34 38 54 25 54 21 34 15 44 8 31Z',
  drain:'M43 8 C39 21 23 20 30 35 C34 44 53 40 51 25Z M45 43 Q32 52 20 38 L28 36 8 24 12 49 16 42 Q28 61 45 43Z',
  stun:'M32 7 L36 18 50 18 39 26 44 38 32 31 20 38 25 26 14 18 28 18Z M10 39 C2 54 61 58 54 39 Q48 49 29 46 L37 41 15 45Z',
  dash:'M7 46 L26 24 20 17 37 15 37 34 30 28Z M21 51 L43 25 39 20 55 18 54 39 48 31Z',
  armor:'M15 11 L26 14 32 26 38 14 49 11 54 24 45 26 42 47 32 53 22 47 19 26 10 24Z M24 28 L32 44 40 28 32 33Z',
  weakness:'M14 14 L29 9 23 31 31 28 25 49 Q14 37 14 14Z M36 9 L50 15 Q49 42 30 55 L40 21 32 24Z',
  haste:'M7 38 Q26 34 50 9 L46 22 28 34 46 28 41 39 21 43 38 45 30 52Z',
  leech:'M32 7 C29 19 14 29 16 42 C19 60 45 60 48 42 C50 29 35 19 32 7Z M30 29 Q19 41 31 47 Q26 40 30 29Z',
  frost:'M29 8 H35 V19 L45 13 49 19 38 25 54 25 54 32 42 32 52 43 47 48 35 36 35 56 29 56 29 36 17 48 12 43 22 32 10 32 10 25 26 25 15 19 19 13 29 19Z',
  power:'M8 24 L17 16 23 24 23 11 31 9 33 20 35 11 43 14 43 24 48 20 55 26 46 42 41 52 21 52 18 39Z',
  evasion:'M6 32 Q32 2 58 32 Q32 62 6 32Z M14 32 Q32 53 50 32 Q32 11 14 32Z M32 23 L39 32 32 41 25 32Z'
};

// Separate similar spells on the same hero, e.g. Beastmaster's three summons.
const paw='M12 29C5 18 16 14 19 23C23 32 16 37 12 29Z M23 21C19 9 31 5 31 18C31 27 25 29 23 21Z M35 18C37 4 48 10 43 21C40 29 33 27 35 18Z M45 23C50 13 59 21 51 31C45 36 42 30 45 23Z M15 47Q31 13 49 45C55 60 37 49 32 50C21 54 10 56 15 47Z';
const wings='M32 14 L38 23 57 13 53 24 39 30 53 28 46 36 37 35 39 48 32 54 25 48 27 35 18 36 11 28 25 30 11 24 7 13 26 23Z';
const fang='M12 9 L27 19 37 19 52 9 48 33 32 55 16 33Z M17 25 L23 34 29 33Z M47 25 L35 33 41 34Z M27 42 L32 47 37 42Z';
const flame='M30 5Q50 17 41 30L50 21C60 48 41 54 35 55Q44 40 32 32Q18 46 28 55C7 48 11 24 20 19L23 31Q35 22 30 5Z';
const fork='M9 48 L21 25 14 26 31 7 25 20 32 20 50 11 43 24 54 20 28 43 39 28 31 29Z';
const crest='M8 43Q22 6 32 25Q46 41 56 18C56 49 40 51 30 38Q20 26 8 43Z M13 50Q24 36 30 45Q39 54 52 39Q45 61 28 52Q22 47 13 50Z';
const rocket='M15 33Q21 13 50 12Q49 37 29 42L31 52 21 49 13 39 8 30Z M29 24L36 31 42 23 36 18Z M11 43L20 52 7 56Z';
const special:Record<string,string>={
  AOmi:'M32 7L43 14 40 29 32 34 24 29 21 14Z M30 38L15 43 12 55 52 55 49 43 34 38Z M11 17L18 20 21 32 14 37 7 30 6 21Z M53 17L46 20 43 32 50 37 57 30 58 21Z',
  AOcr:'M54 7L49 24 26 42 21 37 39 13Z M13 28L36 51 30 54 22 47 12 57 7 52 17 42 10 34Z',
  A045:'M10 18Q32 3 54 18Q32 33 10 18Z M10 24L18 28 14 42Z M20 29L29 30 24 48Z M34 30L44 28 39 48Z M46 28L54 24 50 42Z M14 46Q32 54 50 46L49 51Q32 59 15 51Z',
  ANsg:paw, A02M:paw, A055:paw, ACs7:fang, A02W:fang, ACs8:fang, ANsw:wings, AHpx:wings,
  ANfl:fork, A02H:fork, A00E:fork, A03H:fork, A04R:crest, ANwm:crest,
  ANrf:flame, A00S:flame, A04G:flame, A03J:flame, AEim:flame, ANic:flame, A01J:rocket, A00U:rocket,
  AEsf:'M42 7L44 17 54 21 44 25 42 36 38 26 28 22 38 18Z M16 41L34 28 28 40 8 52Z M31 48L51 29 44 45 23 57Z',
  A022:'M12 14L25 9 22 27 15 43Z M28 22L40 13 36 35 29 54Z M44 21L55 16 49 37 41 48Z',
  A00J:'M13 47C-1 13 49-8 53 29Q50 17 35 17Q15 21 13 47Z M51 21C65 61 14 67 10 36Q22 53 39 44Q51 36 51 21Z M32 20L40 32 32 44 24 32Z',
  A03L:'M7 13L19 21 32 13 45 21 57 13 48 32 49 43 37 51 42 35 32 41 22 35 27 51 15 43 16 32Z M21 26L25 32 30 30Z M43 26L34 30 39 32Z',
  A039:'M13 32L32 9 51 32 43 32 32 20 21 32Z M13 48L32 26 51 48 42 48 32 38 22 48Z',
  A03K:'M32 8A24 24 0 1 1 8 32L17 25A17 17 0 0 0 39 47Q27 41 30 27Z M15 10L18 17 25 20 18 23 15 30 12 23 5 20 12 17Z',
  A02B:'M11 11L32 21 53 11 49 39 32 53 15 39Z M17 24L22 34 30 32Z M47 24L34 32 42 34Z M29 37L32 44 35 37Z',
  A04Y:'M12 14Q28 20 32 24Q41 16 52 14L47 36 32 49 17 36Z M17 26L24 34 28 30Z M47 26L36 30 40 34Z',
};

let sequence=0;
export function skillIcon(skill:Pick<Skill,'code'|'color'|'kind'>){
  const image=skillImages[skill.code];
  if(image)return `<svg viewBox="0 0 64 64" aria-hidden="true"><image href="${image}" width="64" height="64"/></svg>`;
  const id='cp-ink-'+(++sequence),color=ink(skill.color);
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><defs>
    <radialGradient id="${id}" cx=".45" cy=".38" r=".59">
      <stop stop-color="${color}"/><stop offset=".63" stop-color="${color}" stop-opacity=".34"/>
      <stop offset="1" stop-color="#010918"/>
    </radialGradient>
    </defs>
    <path fill="#041024" d="M0 0H64V64H0Z"/><path fill="url(#${id})" d="M0 0H64V64H0Z"/>
    <path d="M6 39Q30 29 48 8M14 53Q40 46 58 25" stroke="${color}" stroke-width="2" fill="none" opacity=".64"/>
    <path d="${special[skill.code]??glyph[skill.kind]}" fill-rule="evenodd" fill="#fffdf0" stroke="#071630" stroke-width="3" paint-order="stroke" stroke-linejoin="round"/>
    <path fill="${color}" d="M13 12l1 4 4 1-4 1-1 4-1-4-4-1 4-1zM50 43l2 5 5 2-5 1-2 5-1-5-5-1 5-2z"/>
  </svg>`;
}

export function skillSummary(skill:Skill,slot:number,rank?:number){
  const v=skill.ranks[Math.max(0,(rank??0)-1)]!;
  const cost=skill.passive?'Nội tại':v.Cost+' mana · Hồi '+v.Cool+' giây';
  const badge=rank===undefined?'':`<span>${rank}/${skill.levels}</span>`;
  const trio=skill.code==='A01F'?'<div class="partition-team">'+
    [['H00C','Storm'],['O008','Earth'],['O007','Fire']].map(([id,name])=>
      `<span><img src="${heroImages[id!]}" alt="">${name}</span>`).join('')+'</div>':'';
  return `<div class="skill-heading">${skillIcon(skill)}
    <div><strong>${desktopHint(spellKeys[slot]+' · ')}${escapeText(skill.name)}</strong> ${badge}
    <div>Cấp ${skill.reqLevel} · ${cost}</div></div></div><p>${escapeText(skill.description)}</p>${trio}`;
}
