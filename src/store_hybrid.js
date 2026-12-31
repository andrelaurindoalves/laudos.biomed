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
function showLogin(){$('#login').hidden=false;poeRobo('login',$('#lErr'));setTimeout(()=>$('#lEmail').focus(),50)}
async function loadMe(){const{data:{user}}=await sb.auth.getUser();if(!user)return null;
 const{data,error}=await sb.from('profiles').select('*').eq('id',user.id).maybeSingle();if(error)throw sbErr(error);
 if(!data||!data.ativo){await sb.auth.signOut();throw new Error('Seu usuário ainda não foi ativado. Peça a um administrador para ativar o seu acesso.')}return data}
/* Registros (CFT/CREA) de quem assina ficam no banco, não no código, que é público */
let assinOk=false;
async function carregaAssinantes(){if(assinOk)return;try{const{data,error}=await sb.from('assinantes').select('nome,registro,executor,responsavel').order('nome');if(error)throw error;if(!Array.isArray(data))return;usaAssinantes(data);assinOk=true;cachePoe('assinantes',data)}catch{const c=await cacheLe('assinantes');if(c)usaAssinantes(c)}}
function usaAssinantes(data){for(const x of data)for(const[k,ok]of[['exec',x.executor],['resp',x.responsavel]]){if(!ok)continue;const p=PEOPLE[k].find(p=>p[0]===x.nome);if(p)p[1]=x.registro;else PEOPLE[k].push([x.nome,x.registro])}}
async function loadReports(){await carregaAssinantes();try{const{data,error}=await sb.from('reports_list').select('id,dados').order('atualizado',{ascending:false});if(error)throw sbErr(error);reports=data.map(r=>({...r.dados,id:r.id}));for(const q of await filaMinha())upsert({...q.dados,id:q.id});mode='srv';cachePoe('lista',data.map(r=>({...r.dados,id:r.id})));if(me&&!me._off){await marcaRede(false);enviaFila()}setSync('Banco compartilhado · atualizado às '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}))}catch(e){setSync(e.message);if(erroRede(e)&&me){if(mode==='wait'){reports=(await cacheLe('lista'))||[];mode='srv'}for(const q of await filaMinha())upsert({...q.dados,id:q.id});await marcaRede(true)}}renderList();if(semNet)return;migrateUI();checkBackup();solCount()}
async function initStore(){
 backupUI();
 if(!SHARED){$('.who').querySelectorAll('button').forEach(b=>b.hidden=true);try{idb=await openIDB();reports=await req(store('readonly').getAll());setSync('Salvo neste navegador');try{navigator.storage?.persist?.()}catch{}}catch{setSync('Este navegador não permite salvar')}
  mode='local';renderList();$('#bnote').innerHTML='Os relatórios ficam guardados <strong>só neste navegador</strong>. Para todos verem os mesmos relatórios em qualquer dispositivo, configure o banco compartilhado (veja o README). Enquanto isso, use <strong>Backup</strong> com frequência.';return}
 $('#bnote').textContent='Banco compartilhado: todos os usuários veem os mesmos relatórios, em qualquer dispositivo.';
 sb=supabase.createClient(LAUDOS_CONFIG.supabaseUrl.replace(/\/$/,''),LAUDOS_CONFIG.supabaseAnonKey);window.__sb=sb;
 if(await recuperaSenha())return;
 if(sessaoVencida()){await sair('inatividade');return}
 try{const u=await loadMe();if(!u){showLogin();return}await portao(u);setMe(u);marcaAtividade();await loadReports()}catch(e){$('#lErr').textContent=e.message;showLogin()}
 setInterval(()=>{if(me&&$('#vEdit').hidden)loadReports()},30000)}
$('#fLogin').addEventListener('submit',async e=>{e.preventDefault();$('#lErr').textContent='';if(!sb)return;if(faltaRobo('login')){$('#lErr').textContent=ROBO_ERRO;return}const b=e.target.querySelector('button');b.disabled=true;
 try{const{error}=await sb.auth.signInWithPassword({email:$('#lEmail').value.trim(),password:$('#lPass').value,options:opRobo('login')});novoRobo('login');if(error)throw new Error(/captcha/i.test(error.message)?ROBO_ERRO:/failed to fetch|network|load failed/i.test(error.message)?'Sem conexão com o servidor. Confira a internet e tente de novo.':/invalid login/i.test(error.message)?'E-mail ou senha incorretos.':/not confirmed/i.test(error.message)?'E-mail ainda não confirmado. Peça ao administrador para confirmar o usuário no Supabase.':error.message);
  const u=await loadMe();$('#login').hidden=true;$('#lPass').value='';await portao(u);try{if($('#lLembra')?.checked)localStorage.setItem(K_LEMBRA,String(Date.now()+LEMBRA_DIAS*864e5));else localStorage.removeItem(K_LEMBRA)}catch{}setMe(u);marcaAtividade();await loadReports()}catch(err){$('#lErr').textContent=err.message;$('#login').hidden=false}b.disabled=false});
$('#bOut').addEventListener('click',()=>{if(SHARED&&!navigator.onLine)confirmDlg('Sair sem internet?','Você só vai conseguir entrar de novo quando a conexão voltar. Os laudos que aguardam envio continuam guardados neste aparelho.','Sair mesmo assim',()=>sair(),true);else sair()});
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
$('#um').addEventListener('click',e=>{if(e.target.closest('.fixo'))return;if(e.target.classList.contains('um')||e.target.dataset.x==='close')umClose()});
async function usersModal(){const{data:users,error}=await sb.from('profiles').select('id,nome,email,admin,ativo,papel').order('nome');if(error){toast(error.message);return}
 let gs=false;try{gs=(await sb.rpc('pode_definir_senha')).data===true}catch{}
 $('#um').innerHTML=`<div class="um" role="dialog" aria-modal="true"><div><h3>Usuários</h3>
 <p class="muted" style="font-size:14px;margin-top:0">Para criar um usuário: no Supabase, abra <strong>Authentication → Users → Add user</strong>, informe e-mail e senha e marque <strong>Auto Confirm User</strong>. Ele aparece aqui desativado: clique em <strong>Ativar</strong>. ${gs?'Se alguém esqueceu a senha, clique em <strong>Definir senha</strong>.':''}</p>
 ${users.map(u=>`<div class="row"><div><input class="un" data-un="${esc(u.id)}" value="${esc(u.nome)}" aria-label="Nome" style="min-height:36px;padding:4px 8px;width:100%;max-width:260px"><br><small>${esc(u.email||'')}${u.admin?' · administrador':u.papel==='administrativo'?' · administrativo':' · técnico'}${u.ativo?'':' · <strong style="color:var(--warn)">desativado</strong>'}</small></div><div class="acts">${u.id===me.id?'<small class="muted">você</small>':`<button data-ua="${esc(u.id)}" data-v="${u.ativo?0:1}">${u.ativo?'Desativar':'Ativar'}</button>${gs?`<button data-us="${esc(u.id)}">Definir senha</button>`:''}<select data-upf="${esc(u.id)}" aria-label="Perfil" style="min-height:40px"><option value="tecnico" ${!u.admin&&u.papel!=='administrativo'?'selected':''}>Técnico</option><option value="administrativo" ${!u.admin&&u.papel==='administrativo'?'selected':''}>Administrativo</option><option value="admin" ${u.admin?'selected':''}>Administrador</option></select>`}</div></div>`).join('')}
 <div class="tools" style="justify-content:flex-end"><button type="button" class="btn" data-x="close">Fechar</button></div></div></div>`;
 $('#um').querySelectorAll('[data-us]').forEach(b=>b.onclick=()=>senhaProvisoria(users.find(u=>u.id===b.dataset.us)));
 const upd=async(id,patch)=>{const{error}=await sb.from('profiles').update(patch).eq('id',id);if(error)toast(error.message);else usersModal()};
 $('#um').querySelectorAll('[data-ua]').forEach(b=>b.onclick=()=>upd(b.dataset.ua,{ativo:b.dataset.v==='1'}));
 $('#um').querySelectorAll('[data-upf]').forEach(s2=>s2.onchange=()=>upd(s2.dataset.upf,s2.value==='admin'?{admin:true}:{admin:false,papel:s2.value}));
 $('#um').querySelectorAll('[data-un]').forEach(i=>i.onchange=async()=>{const{error}=await sb.from('profiles').update({nome:i.value.trim()}).eq('id',i.dataset.un);if(error)toast(error.message);else{toast('Nome salvo.');if(i.dataset.un===me.id){me.nome=i.value.trim();setMe(me)}}});
}
function senhaProvisoria(u){$('#um').innerHTML=`<div class="um" role="dialog" aria-modal="true" aria-labelledby="spT"><div><h3 id="spT">Senha provisória para ${esc(u.nome||u.email)}</h3><p class="muted" style="margin-top:0">${esc(u.email||'')}</p><form id="fProv" style="display:grid;grid-template-columns:minmax(0,1fr);gap:10px"><label>Senha provisória (mínimo 10 caracteres)<input id="spN" type="text" minlength="10" maxlength="72" autocomplete="off" autocapitalize="off" spellcheck="false" required></label><p class="muted" style="margin:0;font-size:14px">A senha antiga deixa de valer e a pessoa sai de todos os aparelhos. No próximo acesso, o site pede que ela crie uma senha pessoal.</p><p class="err" id="spE"></p><div class="tools" style="justify-content:flex-end;margin:0"><button type="button" class="btn" id="spV">Voltar</button><button class="btn pri">Salvar senha provisória</button></div></form></div></div>`;
 $('#spN').focus();$('#spV').onclick=usersModal;
 $('#fProv').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('.pri');b.disabled=true;$('#spE').textContent='';const{error}=await sb.rpc('definir_senha_provisoria',{alvo:u.id,nova:$('#spN').value});b.disabled=false;if(error){$('#spE').textContent=error.message;return}umClose();toast('Senha provisória salva. Passe para '+(u.nome||u.email)+' em particular.')}}
$('#bUsers').addEventListener('click',usersModal);
$('#bPass').addEventListener('click',()=>{$('#um').innerHTML=`<div class="um" role="dialog" aria-modal="true"><div><h3>Trocar minha senha</h3><form id="fPass"><label>Senha atual<input id="pA" type="password" autocomplete="current-password" required></label><label>Nova senha (mínimo 8)<input id="pN" type="password" minlength="8" autocomplete="new-password" required></label><label>Repita a nova senha<input id="pC" type="password" minlength="8" autocomplete="new-password" required></label><p class="err" id="pErr" style="grid-column:1/-1"></p><div class="tools" style="grid-column:1/-1;margin:0;justify-content:flex-end"><button type="button" class="btn" data-x="close">Cancelar</button><button class="btn pri">Trocar senha</button></div></form></div></div>`;$('#pA').focus();poeRobo('senha',$('#pErr'));
 $('#fPass').onsubmit=async e=>{e.preventDefault();if($('#pN').value!==$('#pC').value){$('#pErr').textContent='As duas senhas novas não são iguais.';return}
  if(faltaRobo('senha')){$('#pErr').textContent=ROBO_ERRO;return}
  const{error:e1}=await sb.auth.signInWithPassword({email:me.email,password:$('#pA').value,options:opRobo('senha')});novoRobo('senha');if(e1){$('#pErr').textContent=/captcha/i.test(e1.message)?ROBO_ERRO:/invalid login/i.test(e1.message)?'A senha atual está incorreta.':e1.message;return}
  const{error:e2}=await sb.auth.updateUser({password:$('#pN').value});if(e2){$('#pErr').textContent=e2.message;return}try{await sb.rpc('senha_ok')}catch{}umClose();toast('Senha alterada.')}});

/* ---------- Lembrete de backup e histórico (administrador) ---------- */
let bkChecked=false;
async function checkBackup(){if(!SHARED||!me?.admin||bkChecked)return;bkChecked=true;try{const{data,error}=await sb.rpc('info_backup');if(error)return;const d=data?Math.floor((Date.now()-new Date(data).getTime())/864e5):null;
 const base='Banco compartilhado: todos os usuários veem os mesmos relatórios, em qualquer dispositivo.';
 $('#bnote').innerHTML=esc(base)+(d===null?' <strong class="bkw">Nenhum backup baixado ainda: clique em Backup e guarde o arquivo numa pasta da empresa (por exemplo, no OneDrive).</strong>':d>7?` <strong class="bkw">Último backup baixado há ${d} dias: clique em Backup e guarde o arquivo numa pasta da empresa (por exemplo, no OneDrive).</strong>`:` Último backup: ${d===0?'hoje':d===1?'ontem':'há '+d+' dias'}.`);if(d===null||d>30)setTimeout(()=>toast(d===null?'Lembrete: nenhum backup foi baixado ainda. Clique em Backup e guarde o arquivo fora do sistema.':'Lembrete: o último backup foi baixado há '+d+' dias. Clique em Backup e guarde o arquivo fora do sistema.'),1500)}catch{}}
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

/* ---------- Segurança (LGPD) ---------- */
const INATIVO_MIN=30,AVISO_MIN=2,K_ATIV='laudos.ultimaAtividade',K_LEMBRA='laudos.lembrarAte',LEMBRA_DIAS=30,LEMBRA_INATIVO_H=8;
const lembrado=()=>{try{return(+localStorage.getItem(K_LEMBRA)||0)>Date.now()}catch{return false}};
const limiteInativo=()=>lembrado()||!navigator.onLine?LEMBRA_INATIVO_H*60:INATIVO_MIN;
let ultimaAtiv=Date.now(),avisoInativ=false;
function marcaAtividade(){ultimaAtiv=Date.now();try{localStorage.setItem(K_ATIV,String(ultimaAtiv))}catch{}if(avisoInativ){avisoInativ=false;const a=$('#avInat');if(a)a.remove()}}
function sessaoVencida(){try{const l=+localStorage.getItem(K_LEMBRA)||0;if(l&&l<=Date.now())return true;const t=+localStorage.getItem(K_ATIV);return t>0&&Date.now()-t>limiteInativo()*60e3}catch{return false}}
let ativThrottle=0;['pointerdown','keydown','wheel','touchstart','scroll'].forEach(ev=>addEventListener(ev,()=>{const n=Date.now();if(n-ativThrottle>15e3||avisoInativ){ativThrottle=n;marcaAtividade()}},{passive:true,capture:true}));
setInterval(()=>{if(!SHARED||!me)return;let t=ultimaAtiv;try{t=Math.max(t,+localStorage.getItem(K_ATIV)||0)}catch{}const ocioso=Date.now()-t;
 const lim=limiteInativo();if(ocioso>lim*60e3){sair('inatividade');return}
 if(ocioso>(lim-AVISO_MIN)*60e3&&!avisoInativ){avisoInativ=true;const d=document.createElement('div');d.id='avInat';d.className='aviso-inat';d.setAttribute('role','alert');d.textContent='Por segurança, você será desconectado em 2 minutos por falta de uso. Toque em qualquer lugar para continuar.';document.body.append(d)}},20e3);
async function limpaLocal(){try{const loc=await localAll();if(loc.length&&!loc.every(x=>reports.some(r=>r.id===x.id)))return;try{idb?.close()}catch{}idb=null;indexedDB.deleteDatabase('laudos')}catch{}}
async function sair(motivo){try{if(typeof timer!=='undefined'&&timer){clearTimeout(timer);timer=null;await persist()}}catch{}
 await limpaLocal();await cacheLimpa();try{localStorage.removeItem(K_ATIV);localStorage.removeItem(K_LEMBRA);localStorage.removeItem(K_RECUP);sessionStorage.clear()}catch{}try{await sb?.auth.signOut({scope:'local'})}catch{}
 location.replace(location.pathname+(motivo==='inatividade'?'?saiu=inatividade':''))}
if(/saiu=inatividade/.test(location.search)){const m=$('#lErr');if(m)m.textContent='Você foi desconectado por falta de uso. Entre novamente.';history.replaceState(null,'',location.pathname)}
function modalFixo(html){return new Promise(ok=>{$('#um').innerHTML=`<div class="um fixo" role="dialog" aria-modal="true"><div>${html}</div></div>`;ok()})}
/* Verificação em duas etapas (obrigatória para administradores) e troca de senha no primeiro acesso */
async function portao(u){if(!SHARED||!u||u._off)return;if(u.admin&&u.exige_mfa!==false)await mfaPortao();if(u.senha_trocada===false)await trocaObrigatoria()}
async function mfaPortao(){const{data:aal,error}=await sb.auth.mfa.getAuthenticatorAssuranceLevel();if(error)throw sbErr(error);if(aal?.currentLevel==='aal2')return;
 const{data:fs}=await sb.auth.mfa.listFactors();const ok=(fs?.totp||[]).find(f=>f.status==='verified');
 let factorId,intro;
 if(ok){factorId=ok.id;intro='<h3>Verificação em duas etapas</h3><p class="muted" style="margin-top:0">Abra o aplicativo autenticador no celular e digite o código de 6 dígitos de <strong>Laudos Biomed</strong>.</p>'}
 else{for(const f of(fs?.all||[]).filter(f=>f.status!=='verified')){try{await sb.auth.mfa.unenroll({factorId:f.id})}catch{}}
  const{data:en,error:e2}=await sb.auth.mfa.enroll({factorType:'totp',friendlyName:'Laudos Biomed',issuer:'Laudos Biomed'});if(e2)throw sbErr(e2);factorId=en.id;
  intro=`<h3>Ative a verificação em duas etapas</h3><p class="muted" style="margin-top:0">Administradores precisam de um código do celular, além da senha. Faça uma vez só:</p><ol style="font-size:15px;padding-left:20px;margin:0 0 10px"><li>Instale no celular um aplicativo autenticador (Google Authenticator ou Microsoft Authenticator).</li><li>No aplicativo, adicione uma conta lendo o QR code abaixo.</li><li>Digite o código de 6 dígitos que aparecer.</li></ol><div style="text-align:center"><img src="${esc(en.totp.qr_code)}" alt="QR code para o aplicativo autenticador" width="180" height="180" style="background:#fff;padding:6px;border-radius:8px"></div><p class="muted" style="font-size:13px;word-break:break-all">Sem câmera? Digite a chave no aplicativo: <code>${esc(en.totp.secret)}</code></p>`}
 await modalFixo(intro+`<form id="fMfa" style="display:grid;grid-template-columns:minmax(0,1fr);gap:10px"><label>Código de 6 dígitos<input id="mfaC" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label><p class="err" id="mfaE"></p><div class="tools" style="justify-content:space-between;margin:0"><button type="button" class="btn gh" id="mfaSair">Sair</button><button class="btn pri">Confirmar</button></div></form>`);
 setTimeout(()=>$('#mfaC')?.focus(),50);$('#mfaSair').onclick=()=>sair();
 await new Promise(fim=>{$('#fMfa').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('.pri');b.disabled=true;$('#mfaE').textContent='';
  const{error:e3}=await sb.auth.mfa.challengeAndVerify({factorId,code:$('#mfaC').value.trim()});b.disabled=false;
  if(e3){$('#mfaE').textContent='Código inválido ou vencido. Confira o relógio do celular e tente o código novo.';$('#mfaC').select();return}umClose();fim()}})}
async function trocaObrigatoria(rec){await modalFixo(`<h3>Crie a sua ${rec?'nova ':''}senha</h3><p class="muted" style="margin-top:0">${rec?'Escolha uma senha nova para a sua conta. A senha antiga deixa de valer.':'Você entrou com uma senha provisória. Escolha uma senha pessoal para continuar.'}</p><form id="fNova" style="display:grid;grid-template-columns:minmax(0,1fr);gap:10px"><label>Nova senha (mínimo 10 caracteres)<input id="nP" type="password" minlength="10" autocomplete="new-password" required></label><label>Repita a nova senha<input id="nC" type="password" minlength="10" autocomplete="new-password" required></label><p class="err" id="nE"></p><div class="tools" style="justify-content:space-between;margin:0"><button type="button" class="btn gh" id="nSair">Sair</button><button class="btn pri">Salvar senha</button></div></form>`);
 setTimeout(()=>$('#nP')?.focus(),50);$('#nSair').onclick=()=>sair();
 await new Promise(fim=>{$('#fNova').onsubmit=async e=>{e.preventDefault();if($('#nP').value!==$('#nC').value){$('#nE').textContent='As duas senhas não são iguais.';return}
  const b=e.target.querySelector('.pri');b.disabled=true;const{error}=await sb.auth.updateUser({password:$('#nP').value});b.disabled=false;
  if(error){$('#nE').textContent=/same|different/i.test(error.message)?'A nova senha precisa ser diferente da '+(rec?'atual.':'provisória.'):error.message;return}
  try{await sb.rpc('senha_ok')}catch{}umClose();toast('Senha criada.');fim()}})}
/* "Não sou um robô" (Cloudflare Turnstile): só aparece quando turnstileSiteKey está no config.js */
const K_RECUP='laudos.recuperandoSenha',ROBO_ERRO='Confirme que você não é um robô e tente de novo.',roboChave=()=>window.LAUDOS_CONFIG?.turnstileSiteKey||'',ROBO={};
let roboLib=null;
const carregaRobo=()=>roboLib=roboLib||new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.onload=ok;s.onerror=()=>{roboLib=null;no()};document.head.append(s)});
async function poeRobo(nome,antes){if(!roboChave()||!antes||ROBO[nome]?.el.isConnected)return;const el=document.createElement('div');el.style.cssText='min-height:65px;grid-column:1/-1';antes.before(el);const w=ROBO[nome]={el,token:'',id:null};
 try{await carregaRobo();w.id=turnstile.render(el,{sitekey:roboChave(),language:'pt-br',size:'flexible',callback:t=>w.token=t,'expired-callback':()=>w.token='','error-callback':()=>{w.token=''}})}catch{el.innerHTML='<p class="err" style="margin:0">A verificação "Não sou um robô" não carregou. Desative o bloqueador de anúncios ou recarregue a página.</p>'}}
const faltaRobo=n=>!!roboChave()&&!ROBO[n]?.token,opRobo=n=>roboChave()?{captchaToken:ROBO[n]?.token}:{};
function novoRobo(n){const w=ROBO[n];if(w){w.token='';try{if(w.id!=null)turnstile.reset(w.id)}catch{}}}
/* Esqueci minha senha: envia o link por e-mail quando esqueciSenha está ligado no config.js (exige SMTP próprio no Supabase) */
function esqueci(){const f=$('#fLogin'),liga=!!window.LAUDOS_CONFIG?.esqueciSenha;
 if(!liga){$('#lErr').textContent='Peça a um administrador do sistema para definir uma nova senha para você.';return}
 const g=document.createElement('form');g.id='fEsq';g.innerHTML='<h2>Esqueci minha senha</h2><p class="muted" style="margin:0">Digite o seu e-mail de acesso. Vamos enviar um link para você criar uma senha nova.</p><label>E-mail<input id="eEmail" type="email" autocomplete="username" required></label><p class="err" id="eErr" role="status"></p><button class="btn pri">Enviar link</button><button type="button" class="lnk" id="eVolta" style="justify-self:center">Voltar para o login</button>';
 f.style.display='none';f.after(g);$('#eEmail').value=$('#lEmail').value;$('#eEmail').focus();poeRobo('esqueci',$('#eErr'));
 $('#eVolta').onclick=()=>{try{if(ROBO.esqueci?.id!=null)turnstile.remove(ROBO.esqueci.id)}catch{}g.remove();f.style.display='';$('#lEmail').focus()};
 g.onsubmit=async e=>{e.preventDefault();if(faltaRobo('esqueci')){$('#eErr').textContent=ROBO_ERRO;return}const b=g.querySelector('.pri');b.disabled=true;$('#eErr').textContent='';
  let error;try{({error}=await sb.auth.resetPasswordForEmail($('#eEmail').value.trim(),{redirectTo:location.origin+location.pathname,...opRobo('esqueci')}))}catch(x){error=x}novoRobo('esqueci');b.disabled=false;
  if(error){$('#eErr').textContent=/captcha/i.test(error.message)?ROBO_ERRO:/rate|seconds|security purposes/i.test(error.message)?'Muitos pedidos seguidos. Espere alguns minutos e tente de novo.':'Não foi possível enviar o e-mail agora. Tente de novo ou fale com um administrador.';return}
  g.querySelector('p').textContent='Se este e-mail tiver cadastro, o link chega em alguns minutos. Confira também o lixo eletrônico.';g.querySelector('p').style.color='var(--ok)';b.textContent='Enviar de novo'}}
/* Volta pelo link do e-mail. O código só é usado quando a pessoa clica, porque antivírus de e-mail abrem os links antes dela */
async function recuperaSenha(){let hash=new URLSearchParams(location.hash.slice(1)),pend=false;try{pend=localStorage.getItem(K_RECUP)==='1'}catch{}
 const cod=hash.get('recuperar'),err=hash.get('error_code')||hash.get('error');
 if(!cod&&!err&&!pend)return false;if(cod||err)history.replaceState(null,'',location.pathname);
 const falha=async()=>{try{localStorage.removeItem(K_RECUP)}catch{}try{await sb.auth.signOut({scope:'local'})}catch{}umClose();showLogin();$('#lErr').textContent='Este link venceu ou já foi usado. Clique em "Esqueci minha senha" para pedir outro.';return true};
 if(err)return falha();
 if(cod){await modalFixo('<h3>Criar uma nova senha</h3><p class="muted" style="margin-top:0">Clique em continuar para criar a senha nova da sua conta.</p><div class="tools" style="justify-content:flex-end;margin:0"><button class="btn pri" id="rOk">Continuar</button></div>');
  await new Promise(ok=>{$('#rOk').onclick=e=>{e.target.disabled=true;ok()}});
  const{error}=await sb.auth.verifyOtp({token_hash:cod,type:'recovery'});if(error)return falha();try{localStorage.setItem(K_RECUP,'1')}catch{}}
 try{const u=await loadMe();if(!u)return falha();if(u.admin&&u.exige_mfa!==false)await mfaPortao();await trocaObrigatoria(true);
  try{localStorage.removeItem(K_RECUP);localStorage.removeItem(K_LEMBRA)}catch{}try{await sb.auth.signOut({scope:'others'})}catch{}
  marcaAtividade();location.replace(location.pathname);return true}
 catch(e){try{localStorage.removeItem(K_RECUP)}catch{}try{await sb.auth.signOut({scope:'local'})}catch{}umClose();showLogin();$('#lErr').textContent=e.message;return true}}
/* Aviso de privacidade */
function avisoPrivacidade(){$('#um').innerHTML=`<div class="um" role="dialog" aria-modal="true" aria-labelledby="apT"><div style="max-width:640px"><h3 id="apT">Aviso de privacidade</h3><div class="ap">
<p>Este sistema é usado pela equipe da <strong>Biomed Equipamentos de Biomedidas Ltda</strong> (CNPJ 33.987.595/0001-70) e da <strong>Eletromed Eletrônica Médica Ltda</strong> (CNPJ 30.707.210/0001-85) para emitir e guardar relatórios de verificação, calibração e manutenção preventiva de equipamentos médicos. A empresa que emite cada relatório é a controladora dos dados dele, nos termos da Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>
<p><strong>Dados tratados.</strong> Dos clientes: nome ou razão social, CPF ou CNPJ, endereço, CEP e dados do equipamento. Da equipe: nome, e-mail, registro profissional, assinatura eletrônica e o registro de quem criou, alterou, assinou ou concluiu cada relatório.</p>
<p><strong>Finalidade e base legal.</strong> Prestar o serviço contratado pelo cliente (art. 7º, V), cumprir obrigações legais e regulatórias de rastreabilidade (art. 7º, II) e manter a segurança e a auditoria do sistema (art. 7º, IX). Os dados não são vendidos nem usados para marketing.</p>
<p><strong>Onde ficam e quem acessa.</strong> Em servidores no Brasil (São Paulo), com conexão criptografada. Só a equipe autorizada acessa, com login individual; administradores usam verificação em duas etapas. A sessão é encerrada após ${INATIVO_MIN} minutos sem uso, ou 8 horas em um dispositivo marcado como pessoal pelo próprio usuário (válido por até 30 dias) ou sem internet. Para permitir o uso sem internet, a lista de relatórios e os relatórios abertos ficam guardados no dispositivo até o usuário sair; os que ainda não foram enviados ficam até o envio.</p>
<p><strong>Por quanto tempo.</strong> Os relatórios ficam guardados enquanto forem necessários para comprovar o serviço e atender obrigações legais. Versões antigas do histórico e a planilha original anexada são apagadas 5 anos após a conclusão; pedidos de exclusão ou reabertura já decididos, após 2 anos.</p>
<p><strong>Seus direitos.</strong> O titular pode pedir confirmação, acesso, correção, anonimização ou eliminação dos seus dados (art. 18). ${(window.LAUDOS_CONFIG?.privacidade?.contato)?'Contato: '+esc(LAUDOS_CONFIG.privacidade.contato)+'.':'Fale com a empresa que emitiu o relatório: Biomed, (21) 2483-3000, www.biomedidas.com.br.'}</p></div>
<div class="tools" style="justify-content:flex-end"><button type="button" class="btn" data-x="close">Fechar</button></div></div></div>`}
(function(){const f=$('#fLogin');if(f&&!$('#lLembra')){const l=document.createElement('label');l.className='lembra';l.innerHTML='<input type="checkbox" id="lLembra"> <span>Lembrar deste dispositivo</span>';$('#lErr').before(l)}
 if(f&&SHARED&&!$('#esqLink')){const b=document.createElement('button');b.type='button';b.id='esqLink';b.className='lnk';b.textContent='Esqueci minha senha';b.style.cssText='justify-self:center;margin-top:4px';b.onclick=esqueci;f.append(b)}
 if(f&&!$('#apLink')){const b=document.createElement('button');b.type='button';b.id='apLink';b.className='lnk';b.textContent='Aviso de privacidade (LGPD)';b.style.cssText='justify-self:center;margin-top:4px';b.onclick=avisoPrivacidade;f.append(b)}
 const w=$('.who');if(w&&!$('#apLink2')){const b=document.createElement('button');b.type='button';b.id='apLink2';b.textContent='Privacidade';b.onclick=avisoPrivacidade;const o=$('#bOut');o?o.before(b):w.append(b)}})();
