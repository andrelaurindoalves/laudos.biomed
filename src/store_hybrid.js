/* ---------- Armazenamento: banco compartilhado (Supabase) quando configurado; senão, neste navegador ---------- */
let me=null,sb=null,idb=null;
const cfgOk=()=>{const c=window.LAUDOS_CONFIG||{};return /^https:\/\/.+\.supabase\.co\/?$/.test(c.supabaseUrl||'')&&(c.supabaseAnonKey||'').length>40};
const SHARED=cfgOk()&&typeof supabase!=='undefined';
const sbErr=e=>new Error(e?.message||'Erro no servidor');
function setSync(t){$('#sync').textContent=t}
/* navegador (IndexedDB) */
function openIDB(){return new Promise((ok,no)=>{const r=indexedDB.open('laudos',1);r.onupgradeneeded=()=>r.result.createObjectStore('reports',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
const store=m=>idb.transaction('reports',m).objectStore('reports');
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function localAll(){try{idb=idb||await openIDB();return await req(store('readonly').getAll())}catch{return[]}}
/* Supabase */
function setMe(u){me=u;document.body.classList.toggle('papel-adm',limitedEdit());$('#uName').textContent=u.nome||u.email;$('#bUsers').hidden=!u.admin;histUI();solUI()}
function showLogin(){$('#login').hidden=false;setTimeout(()=>$('#lEmail').focus(),50)}
async function loadMe(){const{data:{user}}=await sb.auth.getUser();if(!user)return null;
 const{data,error}=await sb.from('profiles').select('id,nome,email,admin,ativo,papel').eq('id',user.id).maybeSingle();if(error)throw sbErr(error);
 if(!data||!data.ativo){await sb.auth.signOut();throw new Error('Seu usuário ainda não foi ativado. Peça a um administrador para ativar o seu acesso.')}return data}
async function loadReports(){try{const{data,error}=await sb.from('reports_list').select('id,dados').order('atualizado',{ascending:false});if(error)throw sbErr(error);reports=data.map(r=>({...r.dados,id:r.id}));mode='srv';setSync('Banco compartilhado · atualizado às '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}))}catch(e){setSync(e.message)}renderList();migrateUI();checkBackup();solCount()}
async function initStore(){
 backupUI();
 if(!SHARED){$('.who').querySelectorAll('button').forEach(b=>b.hidden=true);try{idb=await openIDB();reports=await req(store('readonly').getAll());setSync('Salvo neste navegador');try{navigator.storage?.persist?.()}catch{}}catch{setSync('Este navegador não permite salvar')}
  mode='local';renderList();$('#bnote').innerHTML='Os relatórios ficam guardados <strong>só neste navegador</strong>. Para todos verem os mesmos relatórios em qualquer dispositivo, configure o banco compartilhado (veja o README). Enquanto isso, use <strong>Backup</strong> com frequência.';return}
 $('#bnote').textContent='Banco compartilhado: todos os usuários veem os mesmos relatórios, em qualquer dispositivo.';
 sb=supabase.createClient(LAUDOS_CONFIG.supabaseUrl.replace(/\/$/,''),LAUDOS_CONFIG.supabaseAnonKey);
 try{const u=await loadMe();if(!u){showLogin();return}setMe(u);await loadReports()}catch(e){$('#lErr').textContent=e.message;showLogin()}
 setInterval(()=>{if(me&&$('#vEdit').hidden)loadReports()},30000)}
$('#fLogin').addEventListener('submit',async e=>{e.preventDefault();$('#lErr').textContent='';if(!sb)return;const b=e.target.querySelector('button');b.disabled=true;
 try{const{error}=await sb.auth.signInWithPassword({email:$('#lEmail').value.trim(),password:$('#lPass').value});if(error)throw new Error(/invalid login/i.test(error.message)?'E-mail ou senha incorretos.':/not confirmed/i.test(error.message)?'E-mail ainda não confirmado. Peça ao administrador para confirmar o usuário no Supabase.':error.message);
  const u=await loadMe();setMe(u);$('#login').hidden=true;$('#lPass').value='';await loadReports()}catch(err){$('#lErr').textContent=err.message}b.disabled=false});
$('#bOut').addEventListener('click',async()=>{try{await sb?.auth.signOut()}catch{}location.reload()});
function limitedEdit(){return SHARED&&!!me&&!me.admin&&me.papel==='administrativo'}
async function saveRep(rep){if(SHARED&&limitedEdit()){const{data:atual,error:e0}=await sb.from('reports').select('dados').eq('id',rep.id).single();if(e0)throw sbErr(e0);const d=JSON.parse(JSON.stringify(atual.dados));d.id_=d.id_||{};d.fim=d.fim||{};for(const k of['reg','cliente','doc','cep','endereco','data'])if(rep.id_?.[k]!==undefined)d.id_[k]=rep.id_[k];if(rep.fim?.proxima!==undefined)d.fim.proxima=rep.fim.proxima;const{error}=await sb.from('reports').update({dados:d,atualizado:new Date().toISOString(),autor:me.id}).eq('id',rep.id);if(error)throw sbErr(error);return}
 if(SHARED){const{id,...dados}=rep;const{error}=await sb.from('reports').upsert({id,dados,atualizado:new Date().toISOString(),autor:me?.id||null});if(error)throw sbErr(error)}else{if(!idb)throw new Error('este navegador não permite salvar');await req(store('readwrite').put(rep))}}
async function removeRep(id){if(SHARED){const{error,count}=await sb.from('reports').delete({count:'exact'}).eq('id',id);if(error)throw sbErr(error);if(!count)throw new Error('Só administradores podem excluir.')}else await req(store('readwrite').delete(id))}
async function getFull(id){if(SHARED){const{data,error}=await sb.from('reports').select('dados').eq('id',id).single();if(error)throw sbErr(error);return{...data.dados,id}}const r=await req(store('readonly').get(id));return r?JSON.parse(JSON.stringify(r)):null}
const canDelete=()=>SHARED?!!me?.admin:true;
const canReopen=()=>!SHARED||!!me?.admin;
async function whoSigns(){return{by:me?.id||'',byName:me?.nome||''}}
async function allFull(){if(!SHARED)return await req(store('readonly').getAll());const all=[];for(let i=0;;i+=500){const{data,error}=await sb.from('reports').select('id,dados').order('id').range(i,i+499);if(error)throw sbErr(error);all.push(...data.map(r=>({...r.dados,id:r.id})));if(data.length<500)break}return all}
/* Backup, restaurar e migração */
function backupUI(){if($('#bBak'))return;
 const n=document.createElement('p');n.className='bnote';n.id='bnote';$('#list').before(n);
 const b=document.createElement('button');b.className='btn';b.id='bBak';b.textContent='Backup';$('#bNew').before(b);
 const r=document.createElement('label');r.className='btn';r.id='bRest';r.innerHTML='Restaurar<input type="file" accept=".json,application/json" hidden>';$('#bNew').before(r);
 b.onclick=async()=>{b.disabled=true;try{const all=await allFull();await save(`backup-laudos-${today()}.json`,new Blob([JSON.stringify(all)],{type:'application/json'}));toast(all.length===1?'1 relatório no backup.':all.length+' relatórios no backup.');if(SHARED&&me?.admin){await sb.rpc('marcar_backup',{qtd:all.length});bkChecked=false;checkBackup()}}catch(e){toast(e.message)}b.disabled=false};
 r.querySelector('input').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const arr=JSON.parse(await f.text());const list=(Array.isArray(arr)?arr:[]).map(x=>x&&x.dados?{...x.dados,id:x.id}:x).filter(x=>x&&typeof x.id==='string'&&/^[a-z0-9]{4,40}$/.test(x.id));
  let n2=0;for(const x of list){const old=reports.find(o=>o.id===x.id);if(!old||(x.updatedAt||0)>=(old.updatedAt||0)){await saveRep(x);upsert(x);n2++}}renderList();toast(n2===1?'1 relatório restaurado.':n2+' relatórios restaurados.')}catch(err){toast(err.message||'Arquivo de backup inválido.')}}}
async function migrateUI(){if(!SHARED||$('#bMig'))return;const loc=await localAll();const novos=loc.filter(x=>!reports.some(r=>r.id===x.id));if(!novos.length)return;
 const b=document.createElement('button');b.className='btn';b.id='bMig';b.textContent=`Enviar ${novos.length} relatório${novos.length>1?'s':''} deste navegador para o banco`;$('#bnote').after(b);
 b.onclick=async()=>{b.disabled=true;let n2=0;try{for(const x of novos){await saveRep(x);upsert(x);n2++}toast(n2+' enviado(s) para o banco compartilhado.');b.remove();renderList()}catch(e){toast(e.message);b.disabled=false}}}

/* ---------- Usuários e senha (banco compartilhado) ---------- */
function umClose(){$('#um').innerHTML=''}
$('#um').addEventListener('click',e=>{if(e.target.classList.contains('um')||e.target.dataset.x==='close')umClose()});
async function usersModal(){const{data:users,error}=await sb.from('profiles').select('id,nome,email,admin,ativo,papel').order('nome');if(error){toast(error.message);return}
 $('#um').innerHTML=`<div class="um" role="dialog" aria-modal="true"><div><h3>Usuários</h3>
 <p class="muted" style="font-size:14px;margin-top:0">Para criar um usuário: no Supabase, abra <strong>Authentication → Users → Add user</strong>, informe e-mail e senha e marque <strong>Auto Confirm User</strong>. Ele aparece aqui desativado: clique em <strong>Ativar</strong>. Para trocar a senha de alguém, use o mesmo painel do Supabase.</p>
 ${users.map(u=>`<div class="row"><div><input class="un" data-un="${esc(u.id)}" value="${esc(u.nome)}" aria-label="Nome" style="min-height:36px;padding:4px 8px;width:100%;max-width:260px"><br><small>${esc(u.email||'')}${u.admin?' · administrador':u.papel==='administrativo'?' · administrativo':' · técnico'}${u.ativo?'':' · <strong style="color:var(--warn)">desativado</strong>'}</small></div><div class="acts">${u.id===me.id?'<small class="muted">você</small>':`<button data-ua="${esc(u.id)}" data-v="${u.ativo?0:1}">${u.ativo?'Desativar':'Ativar'}</button><select data-upf="${esc(u.id)}" aria-label="Perfil" style="min-height:40px"><option value="tecnico" ${!u.admin&&u.papel!=='administrativo'?'selected':''}>Técnico</option><option value="administrativo" ${!u.admin&&u.papel==='administrativo'?'selected':''}>Administrativo</option><option value="admin" ${u.admin?'selected':''}>Administrador</option></select>`}</div></div>`).join('')}
 <div class="tools" style="justify-content:flex-end"><button type="button" class="btn" data-x="close">Fechar</button></div></div></div>`;
 const upd=async(id,patch)=>{const{error}=await sb.from('profiles').update(patch).eq('id',id);if(error)toast(error.message);else usersModal()};
 $('#um').querySelectorAll('[data-ua]').forEach(b=>b.onclick=()=>upd(b.dataset.ua,{ativo:b.dataset.v==='1'}));
 $('#um').querySelectorAll('[data-upf]').forEach(s2=>s2.onchange=()=>upd(s2.dataset.upf,s2.value==='admin'?{admin:true}:{admin:false,papel:s2.value}));
 $('#um').querySelectorAll('[data-un]').forEach(i=>i.onchange=async()=>{const{error}=await sb.from('profiles').update({nome:i.value.trim()}).eq('id',i.dataset.un);if(error)toast(error.message);else{toast('Nome salvo.');if(i.dataset.un===me.id){me.nome=i.value.trim();setMe(me)}}});
}
$('#bUsers').addEventListener('click',usersModal);
$('#bPass').addEventListener('click',()=>{$('#um').innerHTML=`<div class="um" role="dialog" aria-modal="true"><div><h3>Trocar minha senha</h3><form id="fPass"><label>Senha atual<input id="pA" type="password" autocomplete="current-password" required></label><label>Nova senha (mínimo 8)<input id="pN" type="password" minlength="8" autocomplete="new-password" required></label><label>Repita a nova senha<input id="pC" type="password" minlength="8" autocomplete="new-password" required></label><p class="err" id="pErr" style="grid-column:1/-1"></p><div class="tools" style="grid-column:1/-1;margin:0;justify-content:flex-end"><button type="button" class="btn" data-x="close">Cancelar</button><button class="btn pri">Trocar senha</button></div></form></div></div>`;$('#pA').focus();
 $('#fPass').onsubmit=async e=>{e.preventDefault();if($('#pN').value!==$('#pC').value){$('#pErr').textContent='As duas senhas novas não são iguais.';return}
  const{error:e1}=await sb.auth.signInWithPassword({email:me.email,password:$('#pA').value});if(e1){$('#pErr').textContent='A senha atual está incorreta.';return}
  const{error:e2}=await sb.auth.updateUser({password:$('#pN').value});if(e2){$('#pErr').textContent=e2.message;return}umClose();toast('Senha alterada.')}});

/* ---------- Lembrete de backup e histórico (administrador) ---------- */
let bkChecked=false;
async function checkBackup(){if(!SHARED||!me?.admin||bkChecked)return;bkChecked=true;try{const{data,error}=await sb.rpc('info_backup');if(error)return;const d=data?Math.floor((Date.now()-new Date(data).getTime())/864e5):null;
 const base='Banco compartilhado: todos os usuários veem os mesmos relatórios, em qualquer dispositivo.';
 $('#bnote').innerHTML=esc(base)+(d===null?' <strong class="bkw">Nenhum backup baixado ainda: clique em Backup e guarde o arquivo.</strong>':d>7?` <strong class="bkw">Último backup baixado há ${d} dias: clique em Backup.</strong>`:` Último backup: ${d===0?'hoje':d===1?'ontem':'há '+d+' dias'}.`)}catch{}}
function histUI(){if(!SHARED||!me?.admin||$('#bHist'))return;const b=document.createElement('button');b.className='btn gh';b.id='bHist';b.textContent='Histórico';$('#bCsv').before(b);b.onclick=histModal}
async function histModal(){if(!cur)return;const{data,error}=await sb.from('reports_hist').select('hid,em,status,acao,por').eq('report_id',cur.id).order('em',{ascending:false}).limit(60);if(error){toast(error.message);return}
 const ids=[...new Set(data.map(x=>x.por).filter(Boolean))],names={};if(ids.length){const{data:ps}=await sb.from('profiles').select('id,nome,email').in('id',ids);(ps||[]).forEach(p=>names[p.id]=p.nome||p.email)}
 const AC={criado:'Criado',editado:'Editado',assinatura:'Assinatura',concluido:'Concluído',reaberto:'Reaberto',excluido:'Excluído'};
 $('#um').innerHTML=`<div class="um" role="dialog" aria-modal="true"><div><h3>Histórico do relatório</h3><p class="muted" style="font-size:14px;margin-top:0">Uma versão é guardada quando o relatório é criado, assinado, concluído ou reaberto, e a cada 15 minutos de edição.</p>${data.length?data.map(x=>`<div class="row"><div><strong>${esc(AC[x.acao]||x.acao)}</strong> · ${stampTxt(new Date(x.em).getTime())}<br><small>${esc(names[x.por]||'—')} · ${x.status==='concluido'?'concluído':'rascunho'}</small></div><div class="acts"><button data-hv="${x.hid}">Abrir esta versão</button></div></div>`).join(''):'<p>Nenhuma versão registrada ainda.</p>'}<div class="tools" style="justify-content:flex-end"><button type="button" class="btn" data-x="close">Fechar</button></div></div></div>`;
 $('#um').querySelectorAll('[data-hv]').forEach(b=>b.onclick=async()=>{const{data:v,error:e2}=await sb.from('reports_hist').select('dados,em').eq('hid',b.dataset.hv).single();if(e2){toast(e2.message);return}const src=cur.src;umClose();const r={...v.dados,id:cur.id};if(src)r.src=src;open(r);$('#saveSt').textContent='Versão antiga aberta: ainda não salva';toast('Versão de '+stampTxt(new Date(v.em).getTime())+' aberta. Clique em Salvar para mantê-la.')})}

/* ---------- Solicitações ao administrador (excluir / alterar concluído) ---------- */
const SOLT={excluir:'Excluir relatório',reabrir:'Alterar relatório concluído'};
const resumoDe=r=>`${r.id_?.reg?'Reg. Nº '+r.id_.reg:'sem Reg. Nº'} · ${r.id_?.cliente||'sem cliente'} · ${r.id_?.modelo||r.tipo||''} · NS ${r.id_?.serie||'—'}`;
function extraActs(r){return SHARED&&me&&!me.admin?`<button data-a="soldel" data-id="${esc(r.id)}">Solicitar exclusão</button>`:''}
function onListAction(a,r){if(a!=='soldel'||!r)return false;pedir('excluir',r);return true}
function afterRender(){$('#bSolAlt')?.remove();if(SHARED&&me&&!me.admin&&readOnly){const b=document.createElement('button');b.className='btn pri';b.id='bSolAlt';b.textContent='Solicitar alteração';$('#bDone').before(b);b.onclick=()=>pedir('reabrir',cur)}}
function pedir(tipo,r){$('#um').innerHTML=`<div class="um" role="dialog" aria-modal="true"><div><h3>${SOLT[tipo]}</h3><p class="muted" style="font-size:14px;margin-top:0">${esc(resumoDe(r))}<br>A solicitação vai para o administrador, que aprova ou recusa.</p><form id="fSol"><label style="grid-column:1/-1">Motivo<textarea id="sMot" required minlength="5" style="min-height:90px;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--bg);font-size:16px" placeholder="${tipo==='excluir'?'Ex.: relatório duplicado':'Ex.: corrigir o nº de série digitado errado'}"></textarea></label><p class="err" id="sErr" style="grid-column:1/-1"></p><div class="tools" style="grid-column:1/-1;margin:0;justify-content:flex-end"><button type="button" class="btn" data-x="close">Cancelar</button><button class="btn pri">Enviar solicitação</button></div></form></div></div>`;$('#sMot').focus();
 $('#fSol').onsubmit=async e=>{e.preventDefault();const{error}=await sb.from('solicitacoes').insert({report_id:r.id,tipo,motivo:$('#sMot').value.trim(),resumo:resumoDe(r),por:me.id});if(error){$('#sErr').textContent=error.message;return}umClose();toast('Solicitação enviada ao administrador.')}}
function solUI(){if(!SHARED||!me?.admin||$('#bSol'))return;const b=document.createElement('button');b.id='bSol';b.textContent='Solicitações';$('#bUsers').before(b);b.onclick=solModal}
async function solCount(){if(!SHARED||!me?.admin)return;const{count}=await sb.from('solicitacoes').select('id',{count:'exact',head:true}).eq('status','pendente');const b=$('#bSol');if(b){b.textContent=count?`Solicitações (${count})`:'Solicitações';b.classList.toggle('alerta',!!count)}}
async function solModal(){const{data,error}=await sb.from('solicitacoes').select('*').order('em',{ascending:false}).limit(40);if(error){toast(error.message);return}
 const ids=[...new Set(data.flatMap(x=>[x.por,x.decidido_por]).filter(Boolean))],names={};if(ids.length){const{data:ps}=await sb.from('profiles').select('id,nome,email').in('id',ids);(ps||[]).forEach(p=>names[p.id]=p.nome||p.email)}
 const pend=data.filter(x=>x.status==='pendente'),feitas=data.filter(x=>x.status!=='pendente').slice(0,10);
 const item=x=>`<div class="row"><div><strong>${SOLT[x.tipo]||esc(x.tipo)}</strong> · ${stampTxt(new Date(x.em).getTime())}<br><small>${esc(x.resumo)}</small><br><small>Pedido por ${esc(names[x.por]||'—')}: “${esc(x.motivo)}”</small>${x.status!=='pendente'?`<br><small><strong>${x.status==='aprovada'?'Aprovada':'Recusada'}</strong> por ${esc(names[x.decidido_por]||'—')}</small>`:''}</div>${x.status==='pendente'?`<div class="acts"><button data-sok="${x.id}">Aprovar</button><button data-sno="${x.id}">Recusar</button></div>`:''}</div>`;
 $('#um').innerHTML=`<div class="um" role="dialog" aria-modal="true"><div><h3>Solicitações</h3>${pend.length?pend.map(item).join(''):'<p class="muted">Nenhuma solicitação pendente.</p>'}${feitas.length?'<h3 style="margin-top:18px;font-size:16px">Decididas recentemente</h3>'+feitas.map(item).join(''):''}<div class="tools" style="justify-content:flex-end"><button type="button" class="btn" data-x="close">Fechar</button></div></div></div>`;
 const decide=async(id,ok)=>{const x=data.find(s=>s.id===+id);try{if(ok){if(x.tipo==='excluir'){if(reports.some(r=>r.id===x.report_id)){await removeRep(x.report_id);reports=reports.filter(r=>r.id!==x.report_id)}}else{const r=await getFull(x.report_id);r.status='rascunho';r.updatedAt=Date.now();await saveRep(r);upsert(r)}}
   const{error:e2}=await sb.from('solicitacoes').update({status:ok?'aprovada':'recusada',decidido_por:me.id,decidido_em:new Date().toISOString()}).eq('id',x.id);if(e2)throw sbErr(e2);
   toast(ok?(x.tipo==='excluir'?'Relatório excluído.':'Relatório reaberto como rascunho.'):'Solicitação recusada.');renderList();solCount();solModal()}catch(err){toast(err.message)}};
 $('#um').querySelectorAll('[data-sok]').forEach(b=>b.onclick=()=>{if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Confirmar';return}decide(b.dataset.sok,true)});
 $('#um').querySelectorAll('[data-sno]').forEach(b=>b.onclick=()=>decide(b.dataset.sno,false))}
