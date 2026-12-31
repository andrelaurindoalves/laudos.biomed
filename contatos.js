/* Aba "Contatos": clientes para renovar a manutenção, com e-mail para copiar ou abrir no Outlook.
   Os dados ficam no Supabase (só usuários ativos leem); nada de cliente fica neste arquivo. */
(()=>{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const br=d=>d?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'sem data';
const p2=n=>String(n).padStart(2,'0'),hoje=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const sem=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const pl=(n,a,b)=>n+' '+(n===1?a:b);
const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const SIT={contatado:'Contatado',proposta:'Proposta enviada',agendado:'Agendado',recusou:'Recusou'},CIC={a:2026,b:2027};
const soma=(d,n)=>{const[y,m,x]=d.split('-').map(Number),t=new Date(y,m-1,x+n);return t.getFullYear()+'-'+p2(t.getMonth()+1)+'-'+p2(t.getDate())};
const css=document.createElement('style');
css.textContent=`#vCont h2{font-size:clamp(22px,3vw,30px);letter-spacing:-.015em;margin:0 0 4px}
#vCont .sub{margin:0 0 16px;color:var(--mut);max-width:75ch}
#vCont .cseg{display:flex;flex-wrap:wrap;gap:4px 24px;border-bottom:1px solid var(--line);margin:0 0 16px}
#vCont .cseg button{min-height:46px;padding:0;border:0;border-bottom:3px solid transparent;margin-bottom:-1px;background:none;color:var(--mut);font-size:16px;text-align:left}
#vCont .cseg button[aria-pressed=true]{color:var(--ink);font-weight:700;border-bottom-color:var(--pr)}
#vCont .bar{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 10px}#vCont .bar input{flex:1 1 260px}#vCont .bar select{min-height:44px}
#vCont .cl{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px 32px;padding:16px 0;border-bottom:1px solid var(--line)}
#vCont .cl h3{font-size:17px;margin:0 0 4px}#vCont .cl h3 small{font-weight:400;color:var(--mut);font-size:14px}
#vCont .cl ul{list-style:none;margin:0;padding:0;font-size:14.5px;color:var(--mut)}#vCont .cl li{padding:2px 0}
#vCont .cl li b{color:var(--ink);font-weight:600}#vCont .v{color:var(--bad);font-weight:600}#vCont .a{color:var(--warn);font-weight:600}
#vCont .em{display:flex;align-items:center;gap:8px;padding:2px 0}#vCont .em span{min-width:0;overflow-wrap:anywhere;user-select:all}
#vCont .em .btn{min-height:36px;padding:0 12px;font-size:14px;margin-left:auto;flex:none}
#vCont .ac{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}#vCont .ac .btn{display:inline-flex;align-items:center;text-decoration:none;min-height:40px;font-size:15px}
#vCont .ag{grid-column:1/-1;font-size:15px}#vCont .ag p{margin:0 0 4px}#vCont .bdg{display:inline-block;padding:2px 10px;border-radius:4px;background:var(--soft);font-weight:600;margin-right:6px}
#vCont .bdg.agendado{background:var(--okb);color:var(--ok)}#vCont .bdg.proposta,#vCont .bdg.contatado{background:var(--warnb);color:var(--warn)}#vCont .bdg.recusou{background:var(--badb);color:var(--bad)}
#vCont .ag form{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;padding:14px;margin-top:8px;border-radius:6px;background:var(--soft)}#vCont .ag label{display:flex;flex-direction:column;gap:4px;font-size:14px;color:var(--mut)}
#vCont .ag input,#vCont .ag select{min-height:44px;padding:0 10px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink);font-size:16px}#vCont .ag .lg{flex:1 1 240px}#vCont .ag ul{margin:6px 0 0}#vCont .ser{border:0;background:none;padding:0;color:var(--pr);text-decoration:underline;font:inherit;cursor:pointer}
#vCont .fo{display:block;font-size:13px;color:var(--mut);margin-top:6px}
@media(max-width:760px){#vCont .cl{grid-template-columns:minmax(0,1fr)}}`;
document.head.appendChild(css);
const tab=document.createElement('button');tab.setAttribute('role','tab');tab.id='tabCont';tab.setAttribute('aria-selected','false');tab.textContent='Contatos';
$('.tabs').appendChild(tab);
const v=document.createElement('main');v.className='wrap';v.id='vCont';v.hidden=true;
v.innerHTML=`<h2>Clientes para contatar</h2><p class="sub">Copie o e-mail ou abra a mensagem pronta para escrever no Outlook. Confira o contato antes de enviar: os endereços vieram dos e-mails trocados com cada cliente.</p>
<div class="cseg" role="group" aria-label="Grupo"><button data-g="a"></button><button data-g="b"></button></div>
<div class="bar"><input id="ctQ" type="search" placeholder="Buscar por cliente, código, nº de série ou e-mail" aria-label="Buscar contato">
<select id="ctM" aria-label="Mês do vencimento"></select>
<select id="ctE" aria-label="E-mail"><option value="">Com e sem e-mail</option><option value="s">Só com e-mail</option><option value="n">Só sem e-mail</option></select>
<select id="ctS" aria-label="Situação do contato"><option value="">Todas as situações</option><option value="hoje">Retorno para hoje ou atrasado</option><option value="nenhuma">A contatar</option>${Object.entries(SIT).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select>
<button class="btn" id="ctAll">Copiar todos os e-mails</button></div>
<p class="muted" id="ctN" aria-live="polite" style="font-size:14px;margin:0"></p><div id="ctL"></div>`;
$('#vEdit').before(v);
let G=null,g='a',carregando=false,EV={},ab=null,abHist=null;
const outras=()=>[...document.querySelectorAll('main')].filter(m=>m!==v);
function abrir(){outras().forEach(m=>m.hidden=true);if($('#dock'))$('#dock').hidden=true;v.hidden=false;document.querySelectorAll('.tabs [role=tab]').forEach(b=>b.setAttribute('aria-selected',b===tab));scrollTo(0,0);carregar()}
function fechar(){v.hidden=true;tab.setAttribute('aria-selected','false')}
tab.addEventListener('click',abrir);
/* Sai desta aba quando outra tela é aberta */
new MutationObserver(()=>{if(!v.hidden&&outras().some(m=>!m.hidden))fechar()}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden']});
async function carregar(){
 if(G||carregando){return}const sb=window.__sb;if(!sb){$('#ctL').innerHTML='<p class="muted">Entre no sistema para ver esta aba.</p>';return}
 carregando=true;$('#ctL').innerHTML='<p class="muted">Carregando…</p>';
 const pega=async t=>{const out=[];for(let de=0;;de+=1000){const{data,error}=await sb.from(t).select('*').order('id').range(de,de+999);if(error)throw error;out.push(...data);if(data.length<1000)return out}};
 try{const[eq,co,ev]=await Promise.all([pega('acomp_equip'),pega('clientes_contato'),pega('renovacao_eventos')]);guardaEv(ev);G=monta(eq,co);desenha()}
 catch(e){$('#ctL').innerHTML='<p class="muted">Não foi possível carregar os contatos ('+esc(e.message||e)+').</p>'}finally{carregando=false}}
const guardaEv=ev=>{EV={};ev.forEach(e=>(EV[e.chave+'~'+e.ciclo]=EV[e.chave+'~'+e.ciclo]||[]).unshift(e))};
const evs=c=>EV[c.k+'~'+CIC[g]]||[],ult=c=>{const e=evs(c)[0];return e&&e.situacao!=='reabrir'?e:null},atras=c=>{const e=ult(c);return!!(e?.retorno&&e.retorno<=hoje())};
const ck=x=>x.cod||'N:'+sem(x.cliente);
function monta(eq,co){
 const C={};co.forEach(c=>{const k=ck(c);C[k]=C[k]||{emails:[],fonte:[]};C[k].emails.push(...(c.emails||[]));if(c.fonte)C[k].fonte.push(c.fonte)});
 const junta=(L)=>{const m={};L.forEach(e=>{const k=ck(e);(m[k]=m[k]||{k,cod:e.cod,cli:e.cliente,eq:[]}).eq.push(e)});
  return Object.values(m).map(c=>{c.eq.sort((a,b)=>(a.venc||'').localeCompare(b.venc||''));c.venc=c.eq[0].venc||'';c.emails=[...new Set(C[c.k]?.emails||[])];c.fonte=[...new Set(C[c.k]?.fonte||[])];return c}).sort((a,b)=>a.venc.localeCompare(b.venc)||a.cli.localeCompare(b.cli))};
 /* a: última manutenção em 2025 e nenhuma concluída em 2026 · b: concluída em 2026, vence em 2027 */
 return{a:junta(eq.filter(e=>e.st!=='ok'&&(e.ultima_data||'').startsWith('2025'))),b:junta(eq.filter(e=>e.st==='ok'&&(e.venc||'').startsWith('2027')))}}
function lista(){const q=sem($('#ctQ').value),m=$('#ctM').value,e=$('#ctE').value,st=$('#ctS').value;
 return G[g].map(c=>m?{...c,eq:c.eq.filter(x=>(x.venc||'').slice(0,7)===m)}:c).filter(c=>c.eq.length&&(!st||(st==='hoje'?atras(c):st==='nenhuma'?!ult(c):ult(c)?.situacao===st))&&(!e||(e==='s')===!!c.emails.length)&&(!q||sem([c.cli,c.cod,...c.emails,...c.eq.map(x=>x.cliente+' '+x.modelo+' '+x.serie)].join(' ')).includes(q))).sort((a,b)=>atras(b)-atras(a))}
const link=c=>{const e=c.eq[0],mods=[...new Set(c.eq.map(x=>x.modelo||x.fam).filter(Boolean))].slice(0,3).join(', ');
 return'https://outlook.office.com/mail/deeplink/compose?to='+encodeURIComponent(c.emails.join(';'))+'&subject='+encodeURIComponent('Manutenção preventiva e calibração'+(mods?' - '+mods:''))};
const venc=e=>{const h=hoje();return e.venc?(e.venc<h?`<span class="v">venceu em ${br(e.venc)}</span>`:`vence em ${br(e.venc)}`):'vencimento sem data'};
function desenha(){if(!G)return;
 document.querySelectorAll('#vCont [data-g]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.g===g);b.textContent=(b.dataset.g==='a'?'Fizeram em 2025 e não em 2026':'Fizeram em 2026, vencem em 2027')+' ('+G[b.dataset.g].length+')'});
 const ms=[...new Set(G[g].flatMap(c=>c.eq.map(e=>(e.venc||'').slice(0,7))).filter(Boolean))].sort(),at=$('#ctM').value;
 $('#ctM').innerHTML='<option value="">Vencimento em qualquer mês</option>'+ms.map(m=>`<option value="${m}">${MES[+m.slice(5)-1]} de ${m.slice(0,4)}</option>`).join('');$('#ctM').value=ms.includes(at)?at:'';
 const L=lista(),com=L.filter(c=>c.emails.length).length;
 $('#ctN').textContent=pl(L.length,'cliente','clientes')+', '+com+' com e-mail'+(L.length-com?' e '+(L.length-com)+' sem e-mail encontrado':'')+'. No grupo todo: '+G[g].filter(c=>!ult(c)).length+' a contatar'+Object.entries(SIT).map(([k,l])=>{const n=G[g].filter(c=>ult(c)?.situacao===k).length;return n?', '+n+' '+l.toLowerCase():''}).join('')+'.';$('#ctAll').disabled=!com;
 $('#ctL').innerHTML=L.map(c=>`<section class="cl"><div><h3>${esc(c.cli)}${c.cod?` <small>${esc(c.cod)}</small>`:''}</h3><ul>${c.eq.map(e=>`<li><b>${esc(e.modelo||e.fam||'Equipamento')}</b> ${e.serie?`<button class="ser" data-ficha="${esc((e.modelo||e.fam)+'|'+e.serie)}" title="Abrir a ficha do equipamento">N/S ${esc(e.serie)}</button>`:'N/S não informado'}, feito em ${br(e.ultima_data)}, ${venc(e)}${e.st==='aberto'?`, <span class="a">já aberto em 2026${e.aberto26?' (Reg. '+esc(e.aberto26)+')':''}</span>`:''}</li>`).join('')}</ul></div>
 <div>${c.emails.length?c.emails.map(m=>`<div class="em"><span>${esc(m)}</span><button class="btn" data-cp="${esc(m)}" aria-label="Copiar ${esc(m)}">Copiar</button></div>`).join('')+`<div class="ac"><a class="btn pri" href="${esc(link(c))}" target="_blank" rel="noopener noreferrer">Abrir no Outlook</a>${c.emails.length>1?`<button class="btn" data-cp="${esc(c.emails.join('; '))}">Copiar os ${c.emails.length}</button>`:''}</div>${c.fonte.length?`<small class="fo">Origem: ${esc(c.fonte.join('; '))}</small>`:''}`:'<span class="muted">Nenhum e-mail encontrado no Outlook</span>'}</div>${agenda(c)}</section>`).join('')||'<p class="muted" style="padding:20px 0">Nenhum cliente com esses filtros.</p>'}
function agenda(c){const e=ult(c),H=evs(c),r=e?.retorno;
 return`<div class="ag"><p><span class="bdg ${e?.situacao||''}">${e?SIT[e.situacao]:'A contatar'}</span>${e?`${br(e.data)}${e.por_nome?' por '+esc(e.por_nome):''}${r?`, <span class="${r<=hoje()?'v':''}">retorno em ${br(r)}</span>`:''}${e.obs?`. ${esc(e.obs)}`:''}`:''}</p>
 <button class="btn" data-reg="${esc(c.k)}">${ab===c.k?'Fechar':'Registrar contato'}</button>${H.length>1?` <button class="btn gh" data-his="${esc(c.k)}">${abHist===c.k?'Ocultar histórico':'Histórico ('+H.length+')'}</button>`:''}
 ${abHist===c.k?`<ul>${H.map(x=>`<li>${br(x.data)} <b>${x.situacao==='reabrir'?'Voltou para A contatar':SIT[x.situacao]}</b>${x.por_nome?', '+esc(x.por_nome):''}${x.obs?': '+esc(x.obs):''}</li>`).join('')}</ul>`:''}
 ${ab===c.k?`<form data-fk="${esc(c.k)}"><label>Situação<select name="situacao">${Object.entries(SIT).map(([k,l])=>`<option value="${k}" ${e?.situacao===k?'selected':''}>${l}</option>`).join('')}${e?'<option value="reabrir">Voltar para A contatar</option>':''}</select></label><label>Data<input type="date" name="data" required value="${hoje()}" max="${hoje()}"></label><label>Lembrar de retornar em<input type="date" name="retorno" min="${soma(hoje(),1)}"></label><label class="lg">Observação<input name="obs" maxlength="1000" placeholder="Ex.: falou com a engenharia clínica"></label><button class="btn pri">Salvar</button></form>`:''}</div>`}
v.addEventListener('submit',async e=>{const fm=e.target.closest('form[data-fk]');if(!fm)return;e.preventDefault();const f=new FormData(fm),c=G[g].find(x=>x.k===fm.dataset.fk),b=fm.querySelector('.pri');b.disabled=true;
 const{data,error}=await window.__sb.from('renovacao_eventos').insert({chave:c.k,cliente:c.cli,ciclo:CIC[g],situacao:f.get('situacao'),data:f.get('data'),retorno:['reabrir','recusou'].includes(f.get('situacao'))?null:f.get('retorno')||null,obs:f.get('obs').trim()}).select().single();
 if(error){b.disabled=false;b.textContent=/fetch/i.test(error.message)?'Sem internet, tente de novo':'Não salvou, tente de novo';return}const k=c.k+'~'+CIC[g];(EV[k]=EV[k]||[]).unshift(data);ab=null;desenha()});
async function copia(t,b){const a=b.textContent;let ok=true;try{await navigator.clipboard.writeText(t)}catch{ok=false}b.textContent=ok?'Copiado ✓':'Não foi possível copiar';setTimeout(()=>b.textContent=a,1800)}
v.addEventListener('click',e=>{const s=e.target.closest('[data-g]');if(s&&G){g=s.dataset.g;$('#ctM').value='';ab=abHist=null;desenha();return}const rg=e.target.closest('[data-reg]');if(rg){ab=ab===rg.dataset.reg?null:rg.dataset.reg;desenha();v.querySelector('form[data-fk] select')?.focus({preventScroll:true});return}const hs=e.target.closest('[data-his]');if(hs){abHist=abHist===hs.dataset.his?null:hs.dataset.his;desenha();return}const c=e.target.closest('[data-cp]');if(c)copia(c.dataset.cp,c)});
$('#ctAll').onclick=e=>copia([...new Set(lista().flatMap(c=>c.emails))].join('; '),e.currentTarget);
['#ctQ','#ctM','#ctE','#ctS'].forEach(s=>$(s).addEventListener('input',desenha));
})();
