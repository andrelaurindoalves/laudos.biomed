
/* ---------- Visual novo (proposta aprovada em 31/12/2026) ---------- */
document.documentElement.dataset.ver='novo';
if(window.top!==window.self){try{window.top.location.replace(location.href)}catch{document.body.innerHTML='<p style="padding:24px">Abra o sistema pelo endereço oficial: andrelaurindoalves.github.io/laudos.biomed</p>'}}
const refreshAntigo=refresh;
refresh=function(){refreshAntigo();
 const v=verdict(cur),f=v.tot-v.pend,chips=$('#verd .chips')?.outerHTML||'';
 $('#verd').innerHTML=`<h2>${esc(cur.id_.cliente||'Cliente não informado')}</h2><p>${esc(cur.id_.modelo||cur.tipo)}, nº de série ${esc(cur.id_.serie||'não informado')}${cur.id_.reg?', Reg. Nº '+esc(cur.id_.reg):''}</p><div class="prog"><strong>${v.fail?`${v.fail} ${v.fail===1?'item':'itens'} fora da tolerância`:v.pend?'Nenhum item fora da tolerância':'Aprovado'}</strong><span>${f} de ${v.tot} itens preenchidos, ${signedCount(cur)} de 2 assinaturas</span></div><progress max="${v.tot}" value="${f}" aria-label="Itens preenchidos"></progress>${chips}`;
 document.querySelectorAll('#toc button').forEach(b=>{const s=b.querySelector('small'),m=s?.textContent.match(/^(\d+)\/(\d+)$/);let c='';if(s?.classList.contains('bad'))c='ruim';else if(m)c=m[1]===m[2]?'feito':+m[1]?'meio':'';else{const id=b.dataset.js;c=id==='s-id'?(cur.id_.cliente&&cur.id_.serie&&cur.id_.reg?'feito':'meio'):id==='s-amb'?(AMB.every(a=>cur.amb[a[0]])?'feito':''):id==='s-eq'?(cur.equip.length?'feito':''):''}if(c)b.classList.add(c)})};
$('#drop').insertAdjacentHTML('beforebegin','<div class="duas2" id="duas2"></div>');$('#duas2').append($('#drop'));$('#duas2').insertAdjacentHTML('beforeend','<button class="btn pri" id="bNovoG">Novo relatório</button>');$('#bNovoG').onclick=()=>newDlg();
const showAntigo=show;show=function(v){showAntigo(v);vai(v==='edit'?'edit':'list')};
const ANO=2027,MESES=MES.map(m=>m[0].toUpperCase()+m.slice(1)),TIPOS=['EEG','MEB','MEE','Doppler','AE-918P','Segurança EEG','Segurança MEB'];
$('#tabList').insertAdjacentHTML('afterend','<button role="tab" id="tabAno" aria-selected="false">MPC 2027</button><button role="tab" id="tabHist" aria-selected="false">Histórico</button>');
$('#vEdit').insertAdjacentHTML('beforebegin','<main class="wrap gest" id="vAno" hidden></main><main class="wrap gest" id="vHist" hidden></main>');
let aba='list';
function vai(v){aba=v;const ed=v==='edit';if($('#vAcomp')){$('#vAcomp').hidden=true;$('#tabAcomp')?.setAttribute('aria-selected','false')}$('#vList').hidden=v!=='list';$('#vEdit').hidden=!ed;$('#vAno').hidden=v!=='ano';$('#vHist').hidden=v!=='hist';$('#dock').hidden=!ed;
 [['#tabList','list'],['#tabAno','ano'],['#tabHist','hist'],['#tabEdit','edit']].forEach(([q,k])=>$(q).setAttribute('aria-selected',v===k));
 if(v==='ano'||v==='hist')comPlan(v==='ano'?renderAno:renderHist);if(v==='list')renderList();scrollTo(0,0)}
document.addEventListener('click',e=>{if(e.target.closest('#tabAcomp')){$('#vAno').hidden=$('#vHist').hidden=true;$('#tabAno').setAttribute('aria-selected','false');$('#tabHist').setAttribute('aria-selected','false');aba='acomp'}},true);
let PLAN=[],planOk=false,planEm='';
async function carregaPlan(){if(planOk)return;if(!SHARED||!sb){planOk=true;return}const out=[];for(let de=0;;de+=1000){const{data,error}=await sb.from('planilha_controle').select('reg,ano,cod,cliente,modelo,serie,tipo,data,envio,envio_txt,vencimento,valor,importado_em').order('id').range(de,de+999);if(error)throw sbErr(error);out.push(...data);if(data.length<1000)break}
 PLAN=out.map(x=>({reg:x.reg,ano:x.ano,cc:x.cod,cli:x.cliente,mod:x.modelo,ns:x.serie,tipo:x.tipo,data:x.data,env:x.envio,envt:x.envio_txt,venc:x.vencimento,val:x.valor==null?null:+x.valor}));planEm=out.reduce((a,x)=>x.importado_em>a?x.importado_em:a,'');planOk=true}
function comPlan(fn){if(planOk){fn();return}const V=aba==='ano'?$('#vAno'):$('#vHist');V.innerHTML='<p class="muted" style="padding:24px 0">Carregando o histórico…</p>';carregaPlan().then(()=>{if(aba==='ano'||aba==='hist')(aba==='ano'?renderAno:renderHist)()}).catch(e=>{V.innerHTML='<p class="muted" style="padding:24px 0">Não foi possível carregar o histórico: '+esc(e.message||'erro')+'</p>'})}
const verValor=()=>!SHARED||!!me?.admin;
const sai=v=>{if(cur&&timer){clearTimeout(timer);timer=null;persist()}vai(v)};
$('#tabAno').onclick=()=>sai('ano');$('#tabHist').onclick=()=>sai('hist');
const hojeISO=()=>today(),dd=d=>{const[y,m,x]=d.split('-').map(Number);return new Date(y,m-1,x)},dias=(a,b)=>Math.round((dd(a)-dd(b))/864e5);
const plural=(n,a,b)=>n+' '+(n===1?a:b),brl=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
const fam=m=>String(m||'').toUpperCase().replace(/[A-Z]$/,''),nsN=s=>{s=String(s||'').trim().toUpperCase();return/^\d+$/.test(s)?s.replace(/^0+/,''):s};
const tipoMod=m=>/^EEG/i.test(m)?'EEG':/^MEB/i.test(m)?'MEB':/^MEE/i.test(m)?'MEE':'EEG';
/* Um registro por calibração: linhas da planilha + relatórios concluídos no sistema (o relatório do sistema substitui a linha da planilha de mesmo Reg. Nº) */
function registros(){const sis=reports.filter(r=>r.status==='concluido'&&r.id_?.data&&!String(r.id).startsWith('demo')).map(r=>({src:'s',id:r.id,reg:r.id_.reg||'',ano:+r.id_.data.slice(0,4),cli:r.id_.cliente||'',mod:r.id_.modelo||r.tipo,ns:nsN(r.id_.serie),tipo:tipoMod(r.id_.modelo||r.tipo),data:r.id_.data,venc:r.fim?.proxima,env:r.concluidoEm?isoOf(new Date(r.concluidoEm)):null}));
 const regs=new Set(sis.map(x=>x.reg).filter(Boolean)),hj=hojeISO();
 return PLAN.filter(p=>!regs.has(p.reg)&&!(p.data&&p.data>hj)).map(p=>({src:'p',...p})).concat(sis)}
const chave=x=>fam(x.mod)+'|'+nsN(x.ns),ord=(a,b)=>(b.data||b.ano+'-00').localeCompare(a.data||a.ano+'-00')||b.reg.localeCompare(a.reg);
const vencDe=x=>{if(x.venc)return x.venc;const b=x.data||x.env;if(!b)return null;const d=dd(b);d.setFullYear(d.getFullYear()+1);d.setDate(d.getDate()-1);return isoOf(d)};
const eqHTML=x=>`<strong>${esc(x.cli||'Cliente não informado')}</strong><small>${esc(x.mod||'Modelo não informado')}${x.cc?', cód. '+esc(x.cc):''}</small>`;

/* ===== Histórico ===== */
let hAno=null,hVis='mes',hTipo='',hMod='';
function renderHist(){
 const V=$('#vHist');
 if(!$('#hQ')){V.innerHTML=`<div class="ghead"><div><h2>Histórico de calibrações</h2><p>Todas as manutenções preventivas e calibrações da planilha de controle, mais os relatórios concluídos no sistema.<span id="hInfo"></span></p>${SHARED&&me?.admin?'<label class="lnk" style="display:inline-block;margin-top:6px">Atualizar com a planilha de controle (.xlsx)<input type="file" id="hImp" accept=".xlsx,.xls" hidden></label>':''}</div><div class="seg2" role="group" aria-label="Organizar por"><button data-hv="mes">Por mês</button><button data-hv="equip">Por equipamento</button></div></div>
 <div class="filtros anos" id="hAnos" role="group" aria-label="Ano"></div>
 <div class="gctl"><input type="search" id="hQ" placeholder="Buscar cliente, código, nº de série ou Reg. Nº" aria-label="Buscar no histórico"><select id="hTipo" aria-label="Tipo"></select><select id="hMod" aria-label="Modelo"></select></div><div id="hBody"></div>`;
  $('#hImp')?.addEventListener('change',importaPlan);$('#hQ').oninput=renderHist;$('#hTipo').onchange=e=>{hTipo=e.target.value;hMod='';renderHist()};$('#hMod').onchange=e=>{hMod=e.target.value;renderHist()}}
 const C=registros(),anos=[...new Set(C.map(x=>x.ano))].sort((a,b)=>b-a);$('#hInfo').textContent=planEm?' Planilha atualizada em '+stampTxt(new Date(planEm).getTime())+'.':'';
 if(!C.length){$('#hBody').innerHTML='<p class="muted" style="padding:24px 0">Nenhuma calibração no histórico ainda.</p>';return}
 if(hAno===null)hAno=String(anos.find(y=>y<=new Date().getFullYear())||anos[0]);
 V.querySelectorAll('[data-hv]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.hv===hVis));
 $('#hAnos').innerHTML=[['todos','Todos os anos'],...anos.map(y=>[String(y),String(y)])].map(([k,l])=>`<button data-ha="${k}" aria-pressed="${hAno===k}">${l}</button>`).join('');
 const tipos=TIPOS.filter(t=>C.some(x=>x.tipo===t));$('#hTipo').innerHTML='<option value="">Todos os tipos</option>'+tipos.map(t=>`<option ${t===hTipo?'selected':''}>${t}</option>`).join('');
 const mods=[...new Set(C.filter(x=>!hTipo||x.tipo===hTipo).map(x=>fam(x.mod)).filter(m=>m&&m!=='-'))].sort();$('#hMod').innerHTML='<option value="">Todos os modelos</option>'+mods.map(m=>`<option ${m===hMod?'selected':''}>${esc(m)}</option>`).join('');
 const q=norm($('#hQ').value),filtro=!!(q||hTipo||hMod);
 const base=C.filter(x=>(!hTipo||x.tipo===hTipo)&&(!hMod||fam(x.mod)===hMod)&&(!q||norm([x.cli,x.cc,x.ns,x.reg,x.mod].join(' ')).includes(q)));
 const F=base.filter(x=>hAno==='todos'||x.ano===+hAno).sort(ord);
 if(!F.length){$('#hBody').innerHTML='<p class="muted" style="padding:24px 0">Nenhuma calibração com esses filtros.</p>';return}
 const soma=F.reduce((a,x)=>a+(x.val||0),0),comV=F.filter(x=>x.val).length;
 const porT=tipos.map(t=>[t,F.filter(x=>x.tipo===t).length]).filter(x=>x[1]);
 const nums=`<div class="nums"><div><b>${F.length}</b><span>${F.length===1?'calibração':'calibrações'}</span></div>${porT.map(([t,n])=>`<div><b>${n}</b><span>${t}</span></div>`).join('')}<div><b>${new Set(F.map(chave)).size}</b><span>equipamentos</span></div><div><b>${new Set(F.map(x=>x.cc||x.cli)).size}</b><span>clientes</span></div>${comV&&verValor()?`<div><b>${brl(soma)}</b><span>em propostas (${comV} com valor)</span></div>`:''}</div>`;
 if(hVis==='equip'){
  const topo=hAno==='todos'?anos[0]:+hAno,cols=anos.filter(y=>y<=topo).slice(0,6).reverse(),G={};
  for(const x of C)(G[chave(x)]=G[chave(x)]||[]).push(x);
  const ks=[...new Set(F.map(chave))].sort((a,b)=>(G[a][0].cli||'').localeCompare(G[b][0].cli||'')||a.localeCompare(b)),hj=hojeISO();
  $('#hBody').innerHTML=nums+`<div class="scroll"><table class="gt eqt"><thead><tr><th>Cliente e equipamento</th><th>Nº de série</th>${cols.map(y=>`<th>${y}</th>`).join('')}<th>Vencimento</th></tr></thead><tbody>${ks.map(k=>{const L=G[k].sort(ord),u=L[0],v=vencDe(u),d=v?dias(v,hj):null;
   const st=d===null?'<span class="muted">Sem data</span>':d<0?`<span class="sit v">Vencida há ${plural(-d,'dia','dias')}</span>`:d<=30?`<span class="sit a">Vence em ${plural(d,'dia','dias')}</span>`:'<span class="sit e">Em dia</span>';
   return`<tr><td>${eqHTML(u)}</td><td>${esc(u.ns||'—')}</td>${cols.map(y=>{const rs=L.filter(x=>x.ano===y);return`<td>${rs.length?rs.map(x=>x.src==='s'?`<button class="dt" data-open="${esc(x.id)}" title="Reg. Nº ${esc(x.reg)}">${x.data?brDate(x.data).slice(0,5):'s/ data'}</button>`:`<span class="dtp" title="Reg. Nº ${esc(x.reg)}">${x.data?brDate(x.data).slice(0,5):'s/ data'}</span>`).join(' '):'<span class="muted">—</span>'}</td>`}).join('')}<td>${st}<small>${v?brDate(v):''}</small></td></tr>`}).join('')}</tbody></table></div><p class="note">Datas da calibração em cada ano. Passe o mouse sobre a data para ver o Reg. Nº.</p>`;return}
 if(hAno==='todos'&&!filtro){
  const T=TIPOS.filter(t=>C.some(x=>x.tipo===t)),mx=Math.max(...anos.map(y=>C.filter(x=>x.ano===y).length));
  $('#hBody').innerHTML=nums+`<h3 class="h3g">Calibrações por ano</h3><div class="scroll"><table class="gt anot"><thead><tr><th>Ano</th>${T.map(t=>`<th class="n">${t}</th>`).join('')}<th class="n">Total</th><th class="barcol"></th>${verValor()?'<th class="n">Propostas</th>':''}</tr></thead><tbody>${anos.map(y=>{const L=C.filter(x=>x.ano===y),s=L.reduce((a,x)=>a+(x.val||0),0);return`<tr data-ha="${y}"><td><button class="lnk">${y}</button></td>${T.map(t=>`<td class="n">${L.filter(x=>x.tipo===t).length||''}</td>`).join('')}<td class="n"><strong>${L.length}</strong></td><td class="barcol"><i style="width:${L.length/mx*100}%"></i></td>${verValor()?`<td class="n">${s?brl(s):''}</td>`:''}</tr>`}).join('')}</tbody></table></div><p class="note">Clique em um ano para ver as calibrações mês a mês. ${verValor()?'Valores das propostas somados só onde a planilha informa.':''}</p>`;return}
 const porAno=hAno==='todos',grupos={};for(const x of F){const k=porAno?String(x.ano):(x.data&&x.data.slice(0,4)==String(x.ano)?x.data.slice(0,7):'sem');(grupos[k]=grupos[k]||[]).push(x)}
 let barras='';if(!porAno){const b=MESES.map((m,i)=>[m.slice(0,3),F.filter(x=>x.data&&x.data.slice(0,4)==hAno&&mesDe(x.data)===i).length]);const sd=(grupos.sem||[]).length;if(sd)b.push(['Sem data',sd]);const mx=Math.max(1,...b.map(x=>x[1]));
  barras=`<div class="colunas" style="--n:${b.length}" aria-label="Calibrações por mês">${b.map(([l,n])=>`<div class="col"><b>${n||''}</b><i style="height:${n/mx*110}px"></i><span>${l}</span></div>`).join('')}</div>`}
 const tit=k=>porAno?k:k==='sem'?'Sem data da calibração':`${MESES[+k.slice(5)-1]} de ${k.slice(0,4)}`;
 $('#hBody').innerHTML=nums+barras+Object.keys(grupos).sort((a,b)=>a==='sem'?1:b==='sem'?-1:b.localeCompare(a)).map(k=>{const L=grupos[k];return`<section class="hm"><h3>${tit(k)} <span>${plural(L.length,'calibração','calibrações')}</span></h3><table class="gt"><thead><tr><th>Data</th><th>Cliente e equipamento</th><th>Nº de série</th><th>Reg. Nº</th>${verValor()?'<th class="op">Valor</th>':''}<th class="op">Relatório enviado</th><th class="op">Vencimento</th></tr></thead><tbody>${L.map(x=>`<tr ${x.src==='s'?`data-open="${esc(x.id)}"`:''}><td>${x.data?brDate(x.data):'—'}</td><td>${eqHTML(x)}</td><td>${esc(x.ns||'—')}</td><td>${esc(x.reg)}${x.src==='s'?'<small>Sistema</small>':''}</td>${verValor()?`<td class="op">${x.val?brl(x.val):'—'}</td>`:''}<td class="op">${x.env?brDate(x.env):esc(x.envt||'—')}</td><td class="op">${x.venc?brDate(x.venc):'—'}</td></tr>`).join('')}</tbody></table></section>`}).join('');
}
const mesDe=d=>+d.slice(5,7)-1;
$('#vHist').addEventListener('click',e=>{const t=e.target;const a=t.closest('[data-ha]');if(a){hAno=a.dataset.ha;hVis='mes';renderHist();scrollTo(0,0);return}const v=t.closest('[data-hv]');if(v){hVis=v.dataset.hv;renderHist();return}const o=t.closest('[data-open]');if(o)openId(o.dataset.open)});

/* ===== Realizados 2027: previstas pelos vencimentos; realizadas só com relatórios concluídos no sistema em 2027 ===== */
let aTipo='';
function dadosAno(){
 const hj=hojeISO(),C=registros().filter(x=>!/^Seguran/.test(x.tipo)),base={};
 for(const x of C)if(x.ano<ANO&&x.ns&&x.mod&&x.mod!=='-'){const k=chave(x);if(!base[k]||ord(x,base[k])<0)base[k]=x}
 const real=C.filter(x=>x.src==='s'&&x.data>=ANO+'-01-01').sort((a,b)=>a.data.localeCompare(b.data)),porK={};for(const x of real)porK[chave(x)]=porK[chave(x)]||x;
 const itens=Object.values(base).map(x=>{const v=vencDe(x);let m;if(v){if(v>=(ANO+1)+'-01-01'||v<(ANO-1)+'-01-01')return null;m=v<ANO+'-01-01'?-1:mesDe(v)}else{if(x.ano!==ANO-1)return null;m=12}
  const f=porK[chave(x)],st=f?(v&&f.data>v?'atraso':'prazo'):(v&&v<hj?'atrasada':'aberta');return{x,k:chave(x),due:v,m,f,st}}).filter(Boolean).filter(i=>!aTipo||i.x.tipo===aTipo);
 const plan=new Set(itens.map(i=>i.k)),extras=real.filter(x=>!plan.has(chave(x))&&(!aTipo||x.tipo===aTipo));
 return{hj,itens,extras,real:real.filter(x=>!aTipo||x.tipo===aTipo)}}
function renderAno(){
 const V=$('#vAno'),D=dadosAno(),{itens,extras,hj}=D,ano=itens.filter(i=>i.m>=0),her=itens.filter(i=>i.m<0),feitas=itens.filter(i=>i.f).length+extras.length,atr=itens.filter(i=>i.st==='atrasada'&&i.m>=0).length,herP=her.filter(i=>!i.f).length;
 const tit=feitas?`${feitas} de ${ano.length} calibrações de ${ANO} realizadas`:`${ano.length} calibrações previstas para ${ANO}`;
 const mesAt=new Date().getFullYear()===ANO?new Date().getMonth():-2;
 const linhas=[...(her.length?[-1]:[]),...MESES.map((_,i)=>i),...(itens.some(i=>i.m===12)?[12]:[])].map(m=>({m,L:itens.filter(i=>i.m===m),E:m<0||m===12?[]:extras.filter(x=>mesDe(x.data)===m)}));
 const mx=Math.max(1,...linhas.map(l=>l.L.length));
 const situ=i=>i.st==='prazo'?'<span class="res-a">Realizada no prazo</span>':i.st==='atraso'?`<span class="sit a">Realizada com ${plural(dias(i.f.data,i.due),'dia','dias')} de atraso</span>`:i.st==='atrasada'?`<span class="sit v">${i.m<0?'Venceu':'Atrasada'} há ${plural(dias(hj,i.due),'dia','dias')}</span>`:'<span class="muted">Prevista</span>';
 const linha=({m,L,E})=>{const c=s=>L.filter(i=>i.st===s).length,p=c('prazo'),a=c('atraso'),t=c('atrasada'),o=c('aberta'),done=p+a;
  const st=t?`<span class="stt bad">${plural(t,m<0?'vencida':'atrasada',m<0?'vencidas':'atrasadas')}</span>`:L.length&&!o?'<span class="stt ok">Tudo realizado</span>':`<span class="stt">${L.length?'A realizar':'Nada previsto'}</span>`;
  const seg=(n,k)=>n?`<i class="${k}" style="width:${n/mx*100}%"></i>`:'';
  const nome=m<0?`Vencidas em ${ANO-1}`:m===12?'Mês a definir':MESES[m];
  return`<details class="mesr${m===mesAt?' atual':''}"><summary><span class="mn">${nome}${m===mesAt?' <small>mês atual</small>':m===12?' <small>planilha sem data</small>':''}</span><span class="barra" aria-hidden="true">${seg(p,'s-p')}${seg(a,'s-x')}${seg(t,'s-t')}${seg(o,'s-o')}</span><span class="qt">${L.length?`<b>${done}</b> de ${L.length} ${L.length===1?'realizada':'realizadas'}`:'—'}${E.length?`<small>mais ${plural(E.length,'não prevista','não previstas')}</small>`:''}</span>${st}</summary>
  ${L.length||E.length?`<table class="gt"><thead><tr><th>Cliente e equipamento</th><th>Nº de série</th><th>Última calibração</th><th>${m<0?'Venceu em':'Vence em'}</th><th>Realizada em</th><th>Situação</th></tr></thead><tbody>${L.sort((a,b)=>(a.due||'').localeCompare(b.due||'')||(a.x.cli||'').localeCompare(b.x.cli||'')).map(i=>`<tr ${i.f?.id?`data-open="${esc(i.f.id)}"`:''}><td>${eqHTML(i.x)}</td><td>${esc(i.x.ns)}</td><td>${i.x.data?brDate(i.x.data):'—'}<small>Reg. Nº ${esc(i.x.reg)}</small></td><td>${i.due?brDate(i.due):'—'}</td><td>${i.f?brDate(i.f.data):'—'}</td><td>${situ(i)}</td></tr>`).join('')}${E.map(x=>`<tr data-open="${esc(x.id)}"><td>${eqHTML(x)}</td><td>${esc(x.ns)}</td><td>—</td><td>—</td><td>${brDate(x.data)}</td><td><span class="sit s">Não prevista</span></td></tr>`).join('')}</tbody></table>`:''}</details>`};
 const tiposAno=TIPOS.filter(t=>!/^Seguran/.test(t)&&registros().some(x=>x.tipo===t&&x.ano>=ANO-1));
 V.innerHTML=`<div class="ghead"><div><h2>${tit}</h2><p>Os equipamentos que vencem em ${ANO}, mês a mês, pela planilha de controle. Cada relatório concluído no sistema em ${ANO} entra aqui como realizado.</p></div></div>
 <div class="filtros anos" role="group" aria-label="Tipo">${[['','Todos'],...tiposAno.map(t=>[t,t])].map(([k,l])=>`<button data-at="${k}" aria-pressed="${aTipo===k}">${l}</button>`).join('')}</div>
 <div class="nums"><div><b>${ano.length}</b><span>previstas em ${ANO}</span></div><div class="${feitas?'ok':''}"><b>${feitas}</b><span>realizadas</span></div><div class="${atr?'bad':''}"><b>${atr}</b><span>atrasadas</span></div><div class="${herP?'bad':''}"><b>${herP}</b><span>vencidas em ${ANO-1} sem nova calibração</span></div></div>
 <p class="leg"><span><i class="s-p"></i>Realizada no prazo</span><span><i class="s-x"></i>Realizada com atraso</span><span><i class="s-t"></i>Vencida ou atrasada</span><span><i class="s-o"></i>A realizar</span></p>
 <div class="meses">${linhas.map(linha).join('')}</div>
 ${feitas?'':`<p class="note">Nenhuma calibração de ${ANO} foi concluída ainda. Conforme os relatórios forem concluídos no sistema, as barras e os números se preenchem sozinhos.</p>`}`}
$('#vAno').addEventListener('click',e=>{const t=e.target,a=t.closest('[data-at]');if(a){aTipo=a.dataset.at;renderAno();return}const o=t.closest('tr[data-open]');if(o)openId(o.dataset.open)});

async function importaPlan(e){const f=e.target.files[0];e.target.value='';if(!f)return;
 let rows;try{await needXLSX();rows=lePlanilhaControle(XLSX.read(await f.arrayBuffer()))}catch(err){toast('Não foi possível ler a planilha.');return}
 if(!rows.length){toast('Nenhuma linha com Reg. Nº foi encontrada nessa planilha.');return}
 confirmDlg('Atualizar o histórico?',`A planilha "${f.name}" tem ${rows.length} registros. Eles vão substituir os ${PLAN.length} registros atuais do histórico. Os relatórios do sistema não mudam.`,'Atualizar',async()=>{
  const em=new Date().toISOString();toast('Atualizando o histórico…');
  try{for(let i=0;i<rows.length;i+=500){const{error}=await sb.from('planilha_controle').insert(rows.slice(i,i+500).map(x=>({...x,importado_em:em})));if(error)throw sbErr(error)}
   const{error}=await sb.from('planilha_controle').delete().neq('importado_em',em);if(error)throw sbErr(error);
   planOk=false;await carregaPlan();renderHist();toast(rows.length+' registros carregados da planilha.')}
  catch(err){toast('Não foi possível atualizar: '+(err.message||'erro'));try{await sb.from('planilha_controle').delete().eq('importado_em',em)}catch{}planOk=false}})}
/* Lê a planilha "Controle de Calibração" (todas as abas de controle) e devolve um registro por Reg. Nº */
function lePlanilhaControle(wb){
 const tipoAba=n=>/total/i.test(n)?null:/AE-?918/i.test(n)?'AE-918P':/MEE/i.test(n)?'MEE':/doppler/i.test(n)?'Doppler':/segura/i.test(n)?(/MEB/i.test(n)?'Segurança MEB':'Segurança EEG'):/EEG/i.test(n)?'EEG':/MEB/i.test(n)?'MEB':null;
 const REG=/^\s*(\d{3,5})\s*([A-Z]?)\s*\/\s*(\d{2,4})\s*$/,txt=v=>v==null||v===''?'':String(v).replace(/\s+/g,' ').trim();
 const p2=n=>String(n).padStart(2,'0');
 const data=v=>{if(typeof v==='number'&&v>0){const c=XLSX.SSF.parse_date_code(v);return c&&c.y>1990?`${c.y}-${p2(c.m)}-${p2(c.d)}`:null}if(typeof v==='string'){const m=v.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(m)return`${m[3]}-${p2(m[2])}-${p2(m[1])}`}return null};
 const valor=v=>{if(typeof v==='number')return Math.round(v*100)/100;if(typeof v!=='string')return null;let t=v.replace(/[^\d,.]/g,'');if(!t)return null;
  const m=t.match(/^(.*)[.,](\d{1,2})$/);t=m?m[1].replace(/[.,]/g,'')+'.'+m[2]:t.replace(/[.,]/g,'');const n=parseFloat(t);return isFinite(n)?Math.round(n*100)/100:null};
 const modelo=v=>txt(v).toUpperCase().replace(/ -/g,'-').replace(/- /g,'-').replace(/^(EEG|MEB|MEE|JE|AE)\s+(\d)/,'$1-$2').replace(/^DIGI\s*-?\s*LITE/,'DIGI-LITE');
 const serie=v=>{let s=typeof v==='number'&&Number.isInteger(v)?String(v):txt(v).toUpperCase();return/^\d+$/.test(s)?s.replace(/^0+/,''):s};
 const out=[];
 for(const nome of wb.SheetNames){const tipo=tipoAba(nome);if(!tipo)continue;
  const L=XLSX.utils.sheet_to_json(wb.Sheets[nome],{header:1,raw:true,defval:null});let hdr=null,sec=null;
  for(const row of L){const a=row[0];
   if(typeof a==='string'&&/manuten/i.test(a)){const m=a.trim().match(/(20\d\d)$/);if(m)sec=+m[1]}
   if(typeof a==='string'&&/^reg\. n/i.test(a.trim())){hdr=row.map(h=>txt(h).toLowerCase());continue}
   if(!(typeof a==='string'&&REG.test(a))||!hdr)continue;
   const g=(...ks)=>{const i=hdr.findIndex(h=>ks.some(k=>h.startsWith(k)));return i<0?null:row[i]};
   const m=a.match(REG);let ano=+m[3];if(ano<100)ano+=2000;if(ano<2000||ano>2030)ano=sec||ano;
   const r={reg:txt(a).replace(/ /g,''),ano,cod:txt(g('cod','cód'))||null,cliente:txt(g('cliente'))||null,modelo:modelo(g('modelo'))||null,serie:serie(g('núm'))||null,tipo,
    data:data(g('data')),envio:data(g('envio')),envio_txt:null,vencimento:data(g('vencimento')),valor:valor(g('valor'))};
   const ev=g('envio');if(!r.envio&&typeof ev==='string'&&!['-',''].includes(ev.trim()))r.envio_txt=txt(ev);
   if(!r.cliente&&!r.modelo)continue;out.push(r)}}
 return out}
