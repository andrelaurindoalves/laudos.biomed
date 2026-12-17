/* Aba "Últimos relatórios" (beta). Os dados ficam no Supabase (só usuários ativos leem); nada de cliente fica neste arquivo. */
(()=>{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const br=d=>d?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'—';
const hoje=(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})();
const ST={pend:['Sem manutenção em 2026','t-bad'],aberto:['Aberto em 2026, sem relatório','t-warn'],ok:['Feito em 2026','t-ok']};
let E=null,R=[],C={},info=null,view='eq',lim=100,rows=[],carregando=false;
const css=document.createElement('style');
css.textContent=`.beta{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:99px;background:#fff;color:var(--prd);font-size:11px;font-weight:700;vertical-align:middle}
.tabs button[aria-selected=true] .beta{background:var(--prd);color:#fff}
.ac-src{font-size:14px;padding:10px 14px;background:var(--warnb);color:var(--warn);border-radius:8px;margin:0 0 18px}
#vAcomp .stats button.stat{font:inherit;text-align:left;background:var(--bg);color:var(--ink);cursor:pointer}
#vAcomp .stats button.stat[aria-pressed=true]{border-color:var(--pr);box-shadow:inset 0 0 0 1px var(--pr)}
#vAcomp .stat.ok b{color:var(--ok)}
.ac-seg{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}
.ac-seg button{min-height:44px;padding:0 16px;border:1px solid var(--line);border-radius:8px;background:var(--bg);font-weight:600;font-size:15px}
.ac-seg button[aria-pressed=true]{background:var(--pr);border-color:var(--pr);color:#fff}
#vAcomp .bar select{min-height:44px}
#vAcomp td{vertical-align:top}#vAcomp td small{display:block;color:var(--mut);font-size:13px}
#vAcomp .em a{display:block;color:var(--pr);font-size:14px;word-break:break-all}
#vAcomp .venc{color:var(--bad);font-weight:600}
@media(max-width:700px){#vAcomp table{font-size:13px}#vAcomp thead{display:none}#vAcomp tr{display:grid;padding-block:10px;border-bottom:1px solid var(--line)}#vAcomp td{display:flow-root;border:0;padding:3px 0 3px 8em}#vAcomp td::before{content:attr(data-l);float:left;width:7.5em;margin-left:-8em;color:var(--mut);font-size:12px}#vAcomp td:empty{display:none}}`;
document.head.appendChild(css);
const tab=document.createElement('button');tab.setAttribute('role','tab');tab.id='tabAcomp';tab.setAttribute('aria-selected','false');tab.innerHTML='Últimos relatórios<span class="beta">beta</span>';
$('.tabs').appendChild(tab);
const v=document.createElement('main');v.className='wrap';v.id='vAcomp';v.hidden=true;
v.innerHTML=`<p class="ac-src"><b>Fase beta.</b> Lista montada com a planilha Controle de Calibração e os relatórios enviados por e-mail (Outlook). Confira antes de contatar o cliente. <span id="acInfo"></span></p>
<div class="stats" id="acStats"></div>
<div class="ac-seg" role="group" aria-label="Visão"><button id="acVEq" aria-pressed="true">Situação 2026 por equipamento</button><button id="acVRel" aria-pressed="false">Relatórios 2025–2026</button></div>
<div class="bar"><input id="acQ" type="search" placeholder="Buscar por cliente, código, modelo, nº de série, Reg. Nº ou e-mail" aria-label="Buscar">
<select id="acSt" aria-label="Situação"><option value="">Todas as situações</option><option value="pend">Sem manutenção em 2026</option><option value="aberto">Aberto em 2026, sem relatório</option><option value="ok">Feito em 2026</option></select>
<select id="acFam" aria-label="Tipo"><option value="">Todos os tipos</option><option>MEB</option><option>EEG</option><option>MEE</option><option>AE</option><option>Doppler</option></select>
<select id="acUlt" aria-label="Última manutenção"><option value="">Última em qualquer ano</option><option value="2025">Última em 2025</option><option value="2024">Última em 2024 ou antes</option></select>
<button class="btn" id="acCopy">Copiar lista (CSV)</button></div>
<p class="muted" id="acCnt" aria-live="polite" style="font-size:14px;margin:0 0 8px"></p><div id="acTbl"></div>
<div style="margin-top:14px"><button class="btn" id="acMore" hidden>Mostrar mais</button></div>`;
$('#vEdit').before(v);
function abrir(){['#vList','#vEdit','#dock'].forEach(s=>$(s)&&($(s).hidden=true));v.hidden=false;
  document.querySelectorAll('.tabs [role=tab]').forEach(b=>b.setAttribute('aria-selected',b===tab));window.scrollTo(0,0);carregar()}
function fechar(){v.hidden=true;tab.setAttribute('aria-selected','false')}
tab.addEventListener('click',abrir);
['#tabList','#tabEdit'].forEach(s=>$(s)?.addEventListener('click',fechar,true));
new MutationObserver(()=>{if(!v.hidden&&(!$('#vList').hidden||!$('#vEdit').hidden))fechar()}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden']});
async function carregar(){
  if(E||carregando)return;const sb=window.__sb;if(!sb){$('#acTbl').innerHTML='<p class="muted">Entre no sistema para ver esta aba.</p>';return}
  carregando=true;$('#acTbl').innerHTML='<p class="muted">Carregando…</p>';
  const pega=async t=>{let out=[],de=0;for(;;){const{data,error}=await sb.from(t).select('*').range(de,de+999);if(error)throw error;out=out.concat(data);if(data.length<1000)return out;de+=1000}};
  try{const[e,r,c,i]=await Promise.all([pega('acomp_equip'),pega('acomp_rel'),pega('clientes_contato'),pega('acomp_info')]);
    E=e;R=r;c.forEach(x=>{if(x.cod)C[x.cod]=(C[x.cod]||[]).concat(x.emails||[])});info=i[0];
    $('#acInfo').textContent=info?'Dados de '+br((info.atualizado_em||'').slice(0,10))+'.':'';
    $('#acSt').value='pend';$('#acUlt').value='2025';desenha()}
  catch(err){$('#acTbl').innerHTML='<p class="muted">Não foi possível carregar ('+esc(err.message||err)+').</p>'}finally{carregando=false}}
const ck=x=>x.cod||('N:'+(x.cliente||''));
const emails=x=>[...new Set(C[typeof x==='string'?x:ck(x)]||[])];
const vencido=e=>e.venc&&e.venc<hoje&&e.st!=='ok';
function filtra(){const q=$('#acQ').value.trim().toLowerCase(),st=$('#acSt').value,fa=$('#acFam').value,ul=$('#acUlt').value;
  if(view==='eq')rows=E.filter(e=>(!st||e.st===st)&&(!fa||e.fam===fa)&&(!ul||(ul==='2025'?(e.ultima_data||'').startsWith('2025'):(e.ultima_data||'0')<'2025'))&&(!q||[e.cliente,e.cod,e.modelo,e.serie,e.ultimo_reg,e.aberto26,...emails(e)].join(' ').toLowerCase().includes(q)));
  else rows=R.filter(r=>(!fa||r.fam===fa)&&(!q||[r.cliente,r.cod,r.modelo,r.serie,r.reg,...emails(r)].join(' ').toLowerCase().includes(q))).sort((a,b)=>((b.email||b.envio||b.data||'')>(a.email||a.envio||a.data||'')?1:-1))}
function stats(){const n=k=>E.filter(e=>e.st===k).length,p25=E.filter(e=>e.st==='pend'&&(e.anos||[]).includes(2025)).length;
  const cur=view==='eq'?$('#acSt').value+($('#acSt').value==='pend'&&$('#acUlt').value==='2025'?'25':''):'-';
  $('#acStats').innerHTML=[['','Equipamentos com histórico desde 2024',E.length,''],['ok','Feitos em 2026',n('ok'),'ok'],['aberto','Abertos em 2026 sem relatório',n('aberto'),'warn'],['pend','Sem manutenção em 2026',n('pend'),'bad'],['pend25','Feitos em 2025 e não em 2026',p25,'bad']].map(([k,l,x,c])=>`<button class="stat ${c}" data-k="${k}" aria-pressed="${k===cur}"><b>${x}</b><span>${l}</span></button>`).join('')}
const mails=x=>{const m=emails(x);return m.length?`<span class="em">${m.map(x=>`<a href="mailto:${esc(x)}">${esc(x)}</a>`).join('')}</span>`:'<span class="muted">—</span>'};
function desenha(){if(!E)return;filtra();stats();$('#acSt').disabled=$('#acUlt').disabled=view!=='eq';
  const sh=rows.slice(0,lim);$('#acCnt').textContent=rows.length+(view==='eq'?' equipamentos':' relatórios')+(rows.length>lim?' · mostrando '+lim:'');
  if(view==='eq')$('#acTbl').innerHTML=`<table class="list"><thead><tr><th>Cliente</th><th>E-mail do cliente</th><th>Equipamento</th><th>Último relatório</th><th>Vencimento</th><th>Situação 2026</th></tr></thead><tbody>${sh.map(e=>`<tr><td data-l="Cliente">${esc(e.cliente)}<small>${esc(e.cod)}</small></td><td data-l="E-mail">${mails(e)}</td><td data-l="Equipamento">${esc(e.modelo||e.fam)}<small>N/S ${esc(e.serie)}</small></td><td data-l="Último">${esc(e.ultimo_reg)}<small>${br(e.ultima_data)}${e.email_envio?' · e-mail '+br(e.email_envio):''}</small></td><td data-l="Vencimento" class="${vencido(e)?'venc':''}">${br(e.venc)}${vencido(e)?'<small>vencido</small>':''}</td><td data-l="Situação"><span class="tag ${ST[e.st][1]}">${ST[e.st][0]}</span>${e.aberto26?`<small>Reg. ${esc(e.aberto26)}</small>`:''}</td></tr>`).join('')}</tbody></table>`;
  else $('#acTbl').innerHTML=`<table class="list"><thead><tr><th>Reg. Nº</th><th>Cliente</th><th>E-mail do cliente</th><th>Equipamento</th><th>Serviço</th><th>Envio</th><th>E-mail (Outlook)</th></tr></thead><tbody>${sh.map(r=>`<tr><td data-l="Reg. Nº">${esc(r.reg)}</td><td data-l="Cliente">${esc(r.cliente)}<small>${esc(r.cod)}</small></td><td data-l="E-mail">${mails(r)}</td><td data-l="Equipamento">${esc(r.modelo||r.fam)}<small>${r.serie?'N/S '+esc(r.serie):''}</small></td><td data-l="Serviço">${br(r.data)}</td><td data-l="Envio">${br(r.envio)}</td><td data-l="Outlook">${r.email?br(r.email):(r.feito?'<span class="muted">não achado</span>':'<span class="tag t-mut">sem relatório</span>')}</td></tr>`).join('')}</tbody></table>`;
  $('#acMore').hidden=rows.length<=lim}
const zera=()=>{lim=100;desenha()};
['#acQ','#acSt','#acFam','#acUlt'].forEach(s=>$(s).addEventListener('input',zera));
$('#acMore').onclick=()=>{lim+=100;desenha()};
const seg=x=>{view=x;$('#acVEq').setAttribute('aria-pressed',x==='eq');$('#acVRel').setAttribute('aria-pressed',x==='rel');zera()};
$('#acVEq').onclick=()=>seg('eq');$('#acVRel').onclick=()=>seg('rel');
$('#acStats').onclick=ev=>{const b=ev.target.closest('.stat');if(!b)return;const k=b.dataset.k;$('#acSt').value=k==='pend25'?'pend':k;$('#acUlt').value=k==='pend25'?'2025':'';seg('eq')};
$('#acCopy').onclick=async()=>{const q=x=>'"'+String(x??'').replace(/"/g,'""')+'"';const csv=view==='eq'?['Cliente;Código;E-mails;Modelo;N/S;Último Reg.;Data;Vencimento;Situação 2026',...rows.map(e=>[e.cliente,e.cod,emails(e).join(', '),e.modelo,e.serie,e.ultimo_reg,br(e.ultima_data),br(e.venc),ST[e.st][0]].map(q).join(';'))].join('\n'):['Reg.;Cliente;Código;E-mails;Modelo;N/S;Serviço;Envio;E-mail Outlook',...rows.map(r=>[r.reg,r.cliente,r.cod,emails(r).join(', '),r.modelo,r.serie,br(r.data),br(r.envio),br(r.email)].map(q).join(';'))].join('\n');
  try{await navigator.clipboard.writeText(csv);$('#acCopy').textContent='Copiado ✓'}catch(e){$('#acCopy').textContent='Não foi possível copiar'}setTimeout(()=>$('#acCopy').textContent='Copiar lista (CSV)',2200)};
})();
