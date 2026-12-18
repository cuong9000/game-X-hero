/** The tool bar, active weapon and ice status share the same 3 × 2 atlas. */
export function setToolArt(node:HTMLElement,slot:number){
  node.classList.add('tool-art');
  node.style.backgroundPosition=(slot%3*50)+'% '+(slot>2?100:0)+'%';
}
