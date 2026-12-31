/* Menu "Gestão": junta as abas Padrões, Contatos e Equipamentos num só lugar do topo */
(()=>{const $=q=>document.querySelector(q),T=[['tabPadr','Padrões'],['tabCont','Contatos'],['tabFicha','Equipamentos']];
const tabs=$('.tabs');if(!tabs)return;
const css=document.createElement('style');css.textContent=`.tabs .gesc{display:none!important}.gmenu{position:relative;display:flex;flex:none}
.gmenu>[role=tab]{display:inline-flex;align-items:center;gap:6px}.gmenu>[role=tab]::after{content:"";width:7px;height:7px;border:solid currentColor;border-width:0 2px 2px 0;rotate:45deg;translate:0 -2px}
.gmenu [role=menu]{position:fixed;z-index:30;display:grid;min-width:200px;padding:6px;border:1px solid var(--line);border-radius:8px;background:var(--bg);box-shadow:0 10px 28px rgb(10 40 70/.22)}
.gmenu [role=menu][hidden]{display:none}
.gmenu [role=menuitem]{display:flex;align-items:center;min-height:44px;padding:0 12px;border:0!important;border-radius:5px!important;background:none;color:var(--ink)!important;font:inherit;font-size:16px;font-weight:500;text-align:left;opacity:1!important;cursor:pointer}
.gmenu [role=menuitem]:hover,.gmenu [role=menuitem]:focus-visible{background:var(--soft)}.gmenu [role=menuitem][aria-current=true]{font-weight:700;color:var(--pr)!important}`;
document.head.appendChild(css);
const box=document.createElement('div');box.className='gmenu';box.innerHTML='<button role="tab" id="tabGest" aria-selected="false" aria-haspopup="menu" aria-expanded="false">Gestão</button><div role="menu" id="gmenuL" aria-label="Gestão" hidden></div>';
const ref=$('#tabAcomp')||null;ref?tabs.insertBefore(box,ref):tabs.appendChild(box);
const bt=$('#tabGest'),L=$('#gmenuL');
const existe=id=>{const b=document.getElementById(id);return b&&!b.disabled?b:null};
function sinc(){let algum=false;for(const[id]of T){const b=document.getElementById(id);if(!b)continue;if(!b.classList.contains('gesc'))b.classList.add('gesc');if(b.getAttribute('aria-selected')==='true')algum=true}
 const v=String(algum);if(bt.getAttribute('aria-selected')!==v)bt.setAttribute('aria-selected',v);const h=!T.some(([id])=>existe(id));if(box.hidden!==h)box.hidden=h}
function fecha(foco){L.hidden=true;bt.setAttribute('aria-expanded','false');if(foco)bt.focus()}
function abre(){L.innerHTML=T.filter(([id])=>existe(id)).map(([id,n])=>`<button role="menuitem" data-t="${id}" aria-current="${document.getElementById(id).getAttribute('aria-selected')==='true'}">${n}</button>`).join('');const r=bt.getBoundingClientRect();L.style.top=(r.bottom+6)+'px';L.style.left=Math.max(8,Math.min(r.left,innerWidth-216))+'px';L.hidden=false;bt.setAttribute('aria-expanded','true');L.querySelector('[role=menuitem]')?.focus()}
bt.addEventListener('click',e=>{e.stopPropagation();L.hidden?abre():fecha()});
L.addEventListener('click',e=>{const i=e.target.closest('[data-t]');if(!i)return;fecha();document.getElementById(i.dataset.t)?.click();setTimeout(sinc)});
L.addEventListener('keydown',e=>{const it=[...L.querySelectorAll('[role=menuitem]')],k=it.indexOf(document.activeElement);if(e.key==='ArrowDown'){e.preventDefault();it[(k+1)%it.length]?.focus()}else if(e.key==='ArrowUp'){e.preventDefault();it[(k-1+it.length)%it.length]?.focus()}else if(e.key==='Escape')fecha(true)});
document.addEventListener('click',e=>{if(!box.contains(e.target))fecha()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!L.hidden)fecha(true)});
addEventListener('resize',()=>fecha());tabs.addEventListener('scroll',()=>fecha());
new MutationObserver(sinc).observe(tabs,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-selected','disabled']});sinc();
})();
