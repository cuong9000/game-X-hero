import type {Id} from './dual.js';

// Miniatures of the campaign models. The masks and plumes match campaign-mesh.
export function portrait(id:Id){
  const mage=id==='Hamg';
  const side=mage?
    `<path fill="url(#cape)" d="M-5 100V83L17 67 9 61 20 30 50 1 50 100Z"/>
    <path fill="#08152e" d="M10 81 21 54 27 38 50 23V95Z"/>
    <path fill="url(#ice)" d="M8 73 22 33 50 6V18L27 39Z"/>
    <path fill="#1e497f" d="M21 69 31 39 50 24V19L28 37Z"/>
    <path fill="#04091c" d="M24 68 33 41 50 27V88Z"/>
    <path fill="#177398" d="M29 46 47 52 41 62 33 56Z"/>
    <path fill="#67ffff" d="M30 49 46 54 39 57 34 55Z"/>
    <path fill="white" d="M34 51 42 54 37 54Z"/>
    <path fill="url(#cape)" d="M-4 87 20 63 37 74 50 94V104H0Z"/>
    <path fill="url(#gold)" d="M-2 85 19 60 32 77 50 92V97L25 76 18 68Z"/>
    <path fill="url(#ice)" d="M0 99 16 79 27 84 13 100Z"/>
    <path fill="#2569af" d="M6 100 16 84 22 86 11 100Z"/>`:
    `<path fill="#500e22" d="M-5 104V78L29 62 50 86V104Z"/>
    <path fill="url(#gold)" d="M-4 83 13 65 32 71 50 99V104H-3Z"/>
    <path fill="#87331b" d="M0 93 15 74 34 82 25 76 14 70Z"/>
    <path fill="#471921" d="M14 41Q19 13 50 12V94L23 74Z"/>
    <path fill="url(#gold)" d="M18 37Q23 14 50 16V49L25 43Z"/>
    <path fill="#211522" d="M20 43 50 51V87L24 70Z"/>
    <path fill="#fffbc0" d="M26 48 46 54 38 56 31 54Z"/>
    <path fill="url(#gold)" d="M18 47 27 55 45 60 50 52V90L30 77Z"/>
    <path fill="#452531" d="M31 60 34 62 37 75 34 72ZM38 63 41 65 44 80 41 77Z"/>
    <path fill="url(#gold)" d="M27 65 12 50 3 23 18 37 15 14 30 42 50 48V54L26 46Z"/>
    <path fill="#fff5ac" d="M6 29 20 44 22 51ZM17 21 26 41 22 39Z"/>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <radialGradient id="glow"><stop stop-color="${mage?'#298bdd':'#ff8b2e'}"/><stop offset="1" stop-color="#140b20"/></radialGradient>
      <linearGradient id="gold" x2=".28" y2="1"><stop stop-color="#fff9be"/><stop offset=".31" stop-color="#e69b31"/><stop offset=".49" stop-color="#8d431d"/><stop offset=".55" stop-color="#ffda6f"/><stop offset="1" stop-color="#773119"/></linearGradient>
      <linearGradient id="cape" x2="1" y2=".5"><stop stop-color="#098abe"/><stop offset=".48" stop-color="#153d7c"/><stop offset="1" stop-color="#080b25"/></linearGradient>
      <linearGradient id="ice"><stop stop-color="#235097"/><stop offset=".7" stop-color="#76f8ff"/><stop offset="1" stop-color="white"/></linearGradient>
      <g id="half">${side}</g>
    </defs>
    <rect width="100" height="100" fill="url(#glow)"/>
    <use href="#half"/><use href="#half" transform="translate(100 0) scale(-1 1)"/>
    ${mage?`<path fill="url(#gold)" d="M40 19 50 2 60 19 50 35ZM35 86 50 77 65 86 50 108Z"/>
    <path fill="url(#ice)" d="M44 19 50 7 56 19 50 29ZM40 87 50 80 60 87 50 102Z"/>`:
    `<path fill="#c31834" d="M38 17Q38 -7 67 -6L55 8 60 17Z"/>
    <path fill="url(#gold)" d="M40 16 50 10 60 16 53 56 50 89 47 56Z"/>
    <path fill="#ffe4a3" d="M43 17 50 12 50 55Z"/>
    <path fill="#7e231d" d="M43 38 50 27 57 38 50 49Z"/><path fill="url(#ice)" d="M46 38 50 31 54 38 50 45Z"/>`}
  </svg>`;
}
