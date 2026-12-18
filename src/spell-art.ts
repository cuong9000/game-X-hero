/** Small, self-contained spell emblems. Coordinates are on a 64-unit square. */
const palettes = [
  ['#083f93', '#061128', '#dcffff', '#2abaff', '#1333a8'],
  ['#007676', '#04172a', '#bdfffa', '#05e3cb', '#006495'],
  ['#901766', '#1a022a', '#ffa6aa', '#ff2549', '#9b0450'],
  ['#263abe', '#06062a', '#f8ffff', '#55c8ff', '#3a3cd5'],
  ['#368ecf', '#09163c', '#ffffff', '#9dfaff', '#3482f4'],
  ['#4c368b', '#0b142f', '#efffff', '#65eaff', '#1254da'],
  ['#0468ae', '#020c24', '#fffbd8', '#ffcf54', '#a9590d'],
] as const;

function spark(x:number,y:number,size:number){
  return `<path transform="translate(${x} ${y}) scale(${size})" fill="#fff" d="M0-1 .2-.18 1 0 .2.18 0 1-.2.18-1 0-.2-.18Z"/>`;
}

// The HUD and the skill book can display the same spell at the same time.
let instance=0;
export function spellArt(i:number):string{
  const [sky,edge,light,mid,shade]=palettes[i]??palettes[0];
  const id='jaina-ink-'+(++instance);
  const paint='url(#'+id+'-paint)';
  const defs=`<defs>
    <radialGradient id="${id}-sky" cx=".5" cy=".46" r=".67">
      <stop stop-color="${sky}"/><stop offset="1" stop-color="${edge}"/>
    </radialGradient>
    <linearGradient id="${id}-paint" x1=".25" x2=".65" y1="0" y2="1">
      <stop stop-color="${light}"/><stop offset=".41" stop-color="${mid}"/><stop offset="1" stop-color="${shade}"/>
    </linearGradient>
  </defs>`;
  let art:string;
  switch(i){
    case 1: // Sea elemental
      art=`<path fill="${paint}" stroke="#7affff" stroke-width="1.2"
          d="M17 59Q42 58 26 49C3 39 7 27 10 18Q11 29 19 29Q10 17 26 7Q22 16 28 18Q35 11 31 2C50 10 53 21 47 28Q56 24 53 16C66 31 49 42 44 44C35 49 55 47 56 36C58 50 44 61 17 59Z"/>
        <path fill="#057897" d="M14 34Q25 40 35 35L45 32Q43 44 33 44Q25 45 37 51Q26 47 14 34Z"/>
        <path fill="#013550" d="M18 25 28 28 32 24 36 28 47 24 43 35 32 44 21 35Z"/>
        <path fill="white" d="M20 28 30 32 26 34ZM44 28 34 32 38 34Z"/>
        <path fill="#e4ffff" d="M32 14 35 21 32 25 29 21Z M35 7Q47 17 43 24Q51 19 35 7Z M18 38Q10 33 10 25Q8 38 26 43Z"/>
        <path fill="none" stroke="#e2fffe" stroke-width="1.7" d="M7 45Q12 53 26 52M49 39Q61 29 55 22M28 57Q48 57 53 46"/>
        ${spark(17,12,4)}${spark(48,47,4)}`;
      break;
    case 2: // Energy draining into a blood-red drop
      art=`<path fill="#b23cff" d="M55 9C78 52 11 71 7 36C-1 52 22 64 42 56C54 52 70 29 55 9Z"/>
        <path fill="#eebcff" d="M43 51Q64 42 59 22Q68 43 43 51ZM7 39Q8 56 33 56Q7 61 7 39Z"/>
        <path fill="#ff4078" d="M9 52C-9 20 31-4 56 19L54 10 60 25 43 23 51 20C25 8 3 32 9 52Z"/>
        <path fill="#ffd4ea" d="M8 31Q18 6 44 15Q16 13 8 40Z"/>
        <path fill="${paint}" stroke="#ffd9da" stroke-width="1.5"
          d="M34 14C35 24 47 32 45 40C42 53 20 52 20 38C20 30 30 24 34 14Z"/>
        <path fill="#7a0637" d="M33 23Q50 41 34 46Q42 40 33 23Z"/>
        <path fill="#fff" d="M31 25Q19 36 26 41Q25 36 31 25Z"/>
        <path fill="none" stroke="#62e4ff" stroke-width="2.3" d="M12 38Q20 53 45 39L55 32"/>
        ${spark(47,38,5)}${spark(15,18,4)}${spark(33,56,4)}`;
      break;
    case 3: // Vortex
      art=`<path fill="#5e6bff" d="M6 16Q24 0 58 15L39 25 44 37 33 45 37 53 22 60 27 48 19 38 20 31Z"/>
        <path fill="${paint}" d="M2 15C3 28 37 26 52 19Q62 14 48 10C65 12 66 23 51 27C28 34 4 29 2 15Z
          M8 26Q20 35 55 28Q45 39 23 37Q12 35 8 26Z
          M16 36Q24 42 48 36Q42 45 26 45Q19 44 16 36Z
          M21 44Q30 50 43 43Q39 51 28 52Q24 50 21 44Z
          M27 52Q38 54 40 49Q34 59 20 61Q29 56 27 52Z"/>
        <path fill="#0c1863" d="M9 17C10 6 56 7 53 16C47 24 13 24 9 17Z"/>
        <path fill="#87daff" d="M4 17C4 3 58 2 57 16C52 6 12 10 13 16Q16 21 36 19Q10 25 4 17Z"/>
        <path fill="none" stroke="#dcf9ff" stroke-width="1.8" d="M11 21Q41 29 58 17M19 34Q39 39 52 30M24 42Q38 46 45 38M24 59Q35 55 37 51"/>
        <path fill="#b7ffff" d="M32 20 40 13 34 14 44 3 40 11 46 10Z M10 47 14 39 8 42 15 31 13 38 18 36Z"/>
        ${spark(54,23,5)}${spark(17,11,4)}${spark(45,45,3)}`;
      break;
    case 4: // Frost aura
      art=`<circle cx="32" cy="32" r="24" fill="none" stroke="#5dccff" stroke-width="1.4"/>
        <circle cx="32" cy="32" r="18" fill="#042574" stroke="#e3feff" stroke-width=".8"/>
        <g transform="translate(32 32)">${Array.from({length:6},(_,n)=>`
          <g transform="rotate(${60*n})">
            <path fill="${paint}" d="M0-30 3-24 2-19 10-23 8-17 3-14 3-9 11-13 9-8 0-3-9-8-11-13-3-9-3-14-8-17-10-23-2-19-3-24Z"/>
            <path stroke="#f9ffff" stroke-width="1.5" fill="none" d="M0-27V-6M-8-20 0-15 8-20"/>
          </g>`).join('')}
          <path fill="#2570e1" stroke="white" stroke-width="2" d="M0-10 9-5 9 5 0 10-9 5-9-5Z"/>
          <path fill="#dcffff" d="M0-8 5 0 0 8-5 0Z"/>
        </g>${spark(12,11,4)}${spark(52,54,4)}`;
      break;
    case 5: // Icefall
      art=`<path fill="#4466d7" d="M60-4 31 42 7 51 15 30ZM74 18 44 55 31 55 37 39ZM29-5 13 24 2 30 5 18Z"/>
        <path fill="white" d="M41 0 16 31 10 34ZM64 27 48 44 41 46ZM54 5 37 31 33 28Z"/>
        ${[[4,29,.54],[36,54,.73],[9,51,1.34]].map(([x,y,k])=>`
          <g transform="translate(${x} ${y}) rotate(42) scale(${k})">
            <path fill="${paint}" stroke="#d9ffff" stroke-width="1.3" d="M0 0-8-14-4-25 3-40 2-24 8-18 6-7Z"/>
            <path fill="#1e63c6" d="M0 0 3-19 8-18 6-7Z"/>
            <path fill="#e5ffff" d="M0-2-6-14-3-23Z"/>
            <path fill="#b7ffff" d="M-3-23 5-19 0-12Z"/>
          </g>`).join('')}
        <path fill="#a9efff" d="M1 59 10 55 2 49 16 53 26 47 22 55 35 57 20 59 16 63 11 59Z"/>
        ${spark(15,55,8)}${spark(35,19,5)}${spark(55,49,4)}`;
      break;
    case 6: // Mana shield
      art=`<path fill="${paint}" stroke="#fff1aa" stroke-width="1.4"
          d="M32 3Q41 11 57 11L54 32Q50 49 32 60Q14 49 10 32L7 11Q22 11 32 3Z"/>
        <path fill="#102553" stroke="#8a5017" stroke-width="2" d="M32 10Q43 17 51 16L48 32Q45 44 32 53Q19 44 16 32L13 16Q21 17 32 10Z"/>
        <path fill="#0b7ed8" d="M32 12Q23 18 15 18L18 31Q21 42 32 50Z"/>
        <path fill="#53d5ff" d="M32 13 30 34 19 29 17 19Z"/>
        <path fill="#ffe17a" d="M32 12 37 26 49 28 37 33 32 50 27 33 15 28 27 26Z"/>
        <path fill="#fbffff" d="M32 18 36 29 32 41 28 29Z"/>
        <path fill="none" stroke="#fff8cc" stroke-width="1.6" d="M12 14Q21 14 32 7L53 14M12 29Q17 47 31 55"/>
        ${spark(51,13,7)}${spark(13,36,4)}`;
      break;
    default: // Crushing Wave
      art=`<path fill="${paint}" d="M-2 52Q9 49 17 29C27 3 54 4 61 25Q46 15 39 28Q30 43 62 47L66 61H-2Z"/>
        <path fill="#0b4ca0" d="M5 54Q26 44 29 26Q29 51 54 49Q39 54 28 44Q19 53 5 54Z"/>
        <path fill="#83edff" d="M7 46C21 32 24 4 49 12Q61 14 61 26Q54 21 52 27L48 23Q44 27 43 33Q40 23 49 20Q34 21 37 35Q27 24 39 17Q25 17 19 37Z"/>
        <path fill="#fff" d="M13 36Q21 26 24 18Q22 16 19 18Q23 12 29 14Q30 8 37 10Q44 5 50 11Q60 10 61 23Q56 16 51 20Q45 15 41 18Q34 14 29 20Q26 18 23 25Z"/>
        <path fill="#73e7ff" d="M0 57Q13 58 28 48Q46 58 64 43L64 51Q45 64 28 53Q12 62 0 57Z"/>
        <path fill="none" stroke="white" stroke-width="1.5" d="M4 48Q17 46 25 29M34 25Q28 41 51 45M24 52Q42 60 56 52"/>
        ${spark(13,25,5)}${spark(52,35,4)}${spark(36,9,5)}`;
  }
  return `<svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 64 64" preserveAspectRatio="xMidYMid slice" stroke-linejoin="round" stroke-linecap="round">${defs}<rect width="64" height="64" fill="url(#${id}-sky)"/>${art}</svg>`;
}
