/* ---------- Uso sem internet: laudos ficam numa fila neste aparelho e sobem quando a conexão volta ---------- */
const K_PERFIL='laudos.perfil',ESPERA_REDE=12e3;
let filaDB=null,semNet=false,enviando=false;const NAFILA=new Set(),VBASE={};
const erroRede=e=>!navigator.onLine||/failed to fetch|networkerror|load failed|fetch failed|tempo de rede/i.test(e?.message||'');
const comPrazo=(p,ms=ESPERA_REDE)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('tempo de rede esgotado')),ms))]);
function abreFila(){return filaDB?Promise.resolve(filaDB):new Promise((ok,no)=>{const r=indexedDB.open('laudos-fila',1);r.onupgradeneeded=()=>{r.result.createObjectStore('fila',{keyPath:'id'});r.result.createObjectStore('cache',{keyPath:'k'})};r.onsuccess=()=>ok(filaDB=r.result);r.onerror=()=>no(r.error)})}
const loja=async(n,m='readonly')=>(await abreFila()).transaction(n,m).objectStore(n);
const cacheLe=async k=>{try{return(await req((await loja('cache')).get(k)))?.v}catch{}};
const cachePoe=async(k,v)=>{try{await req((await loja('cache','readwrite')).put({k,v}))}catch{}};
async function cacheLimpa(){try{await req((await loja('cache','readwrite')).clear())}catch{}try{localStorage.removeItem(K_PERFIL)}catch{}}
const filaToda=async()=>{try{return await req((await loja('fila')).getAll())}catch{return[]}};
const filaMinha=async()=>(await filaToda()).filter(q=>q.por===me?.id);
async function marcaRede(off){semNet=off;const todas=await filaToda(),n=todas.filter(q=>q.por===me?.id).length,outros=todas.length-n;NAFILA.clear();todas.forEach(q=>NAFILA.add(q.id));
 let el=$('#avRede');const txt=n?`${n} ${n===1?'laudo guardado':'laudos guardados'} neste aparelho`:'';
 const m=!me?'':off?`<strong>Sem internet.</strong> Você pode continuar preenchendo. ${txt?txt+', '+(n===1?'será enviado':'serão enviados')+' quando a conexão voltar. ':''}Não limpe os dados do navegador.`:n?`<strong>${txt}</strong> aguardando envio.${todas.find(q=>q.erro&&q.por===me.id)?' '+esc(todas.find(q=>q.erro&&q.por===me.id).erro):''} <button type="button" class="lnk" id="bEnvia">Enviar agora</button>`:outros?`Há ${outros} ${outros===1?'laudo de outro usuário':'laudos de outros usuários'} neste aparelho, aguardando que ${outros===1?'ele entre':'eles entrem'} para enviar.`:'';
 if(!m){el?.remove();return}if(!el){el=document.createElement('div');el.id='avRede';el.className='av-rede';el.setAttribute('role','status');$('.top').after(el)}el.innerHTML=m;const b=$('#bEnvia');if(b)b.onclick=()=>enviaFila(true)}
async function poeFila(rep){const a=await req((await loja('fila')).get(rep.id)),meus=[...(a?.meus||[]),rep.updatedAt].slice(-200);
 await req((await loja('fila','readwrite')).put({id:rep.id,dados:JSON.parse(JSON.stringify(rep)),por:me.id,base:a?a.base:(VBASE[rep.id]??reports.find(r=>r.id===rep.id)?.updatedAt??0),meus}));NAFILA.add(rep.id);await marcaRede(semNet||!navigator.onLine)}
const saveRede=saveRep;
saveRep=async function(rep){if(!SHARED||limitedEdit())return saveRede(rep);
 if(NAFILA.has(rep.id)){await poeFila(rep);if(navigator.onLine)enviaFila();return}
 if(navigator.onLine)try{await comPrazo(saveRede(rep));VBASE[rep.id]=rep.updatedAt;await cachePoe('r:'+rep.id,rep);return}catch(e){if(!erroRede(e))throw e}
 await poeFila(rep);await marcaRede(true)};
/* Envia um laudo da fila. Se outra pessoa mudou o mesmo laudo nesse tempo, a versão deste aparelho vira uma cópia: nada é sobrescrito */
async function enviaUm(q){const{data,error}=await comPrazo(sb.from('reports').select('dados').eq('id',q.id).maybeSingle());if(error)throw sbErr(error);
 const srv=data?.dados;let rep={...q.dados,id:q.id},copia=false;
 if(srv&&(srv.updatedAt||0)!==(q.base||0)&&!q.meus.includes(srv.updatedAt)){copia=true;rep={...rep,id:'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),status:'rascunho',copiaDe:q.id,createdAt:Date.now()};delete rep.concluidoEm}
 await comPrazo(saveRede(rep),30e3);VBASE[rep.id]=rep.updatedAt;
 const agora=await req((await loja('fila')).get(q.id));
 if(!copia&&agora&&agora.dados.updatedAt!==q.dados.updatedAt){await req((await loja('fila','readwrite')).put({...agora,base:q.dados.updatedAt}));return{rep,resta:true}}
 await req((await loja('fila','readwrite')).delete(q.id));NAFILA.delete(q.id);
 if(copia){if(cur?.id===q.id){cur=rep;VBASE[q.id]=srv.updatedAt}upsert({...srv,id:q.id});toast('Este laudo também foi alterado por outra pessoa. A sua versão foi salva como uma cópia, em rascunho.')}
 upsert(rep);return{rep,copia}}
async function enviaFila(avisa){if(enviando||!SHARED||!me||!navigator.onLine)return;const L=await filaMinha();if(!L.length)return;enviando=true;let n=0,rede=false;
 try{const{data:{session}}=await comPrazo(sb.auth.getSession());if(!session){enviando=false;return}}catch{enviando=false;return}
 for(const q of L)try{const r=await enviaUm(q);if(!r.resta)n++}catch(e){if(erroRede(e)){rede=true;break}try{const a=await req((await loja('fila')).get(q.id));if(a)await req((await loja('fila','readwrite')).put({...a,erro:'Não foi aceito: '+e.message}))}catch{}if(avisa)toast(e.message)}
 enviando=false;await marcaRede(rede);if(n){toast(n===1?'1 laudo enviado para o banco.':n+' laudos enviados para o banco.');if(cur&&!NAFILA.has(cur.id)&&!saving)$('#saveSt').textContent='Salvo em '+stampTxt(Date.now());renderList()}}
const getRede=getFull;
getFull=async function(id){if(!SHARED)return getRede(id);
 if(NAFILA.has(id)){const q=await req((await loja('fila')).get(id));if(q)return{...JSON.parse(JSON.stringify(q.dados)),id}}
 if(navigator.onLine)try{const r=await comPrazo(getRede(id));VBASE[id]=r.updatedAt;await cachePoe('r:'+id,r);return r}catch(e){if(!erroRede(e))throw e}
 const c=await cacheLe('r:'+id);if(c){VBASE[id]=c.updatedAt;return JSON.parse(JSON.stringify(c))}
 throw new Error('Sem internet: este laudo ainda não foi aberto neste aparelho.')};
const removeRede=removeRep;
removeRep=async function(id){if(!SHARED)return removeRede(id);if(NAFILA.has(id))throw new Error('Este laudo ainda aguarda envio. Exclua depois que a conexão voltar.');if(!navigator.onLine)throw new Error('Sem internet: não é possível excluir agora.');return removeRede(id)};
/* Entrada sem internet: só para quem já estava conectado neste aparelho, até 7 dias depois do último login com internet */
function perfilGuardado(){try{const p=JSON.parse(localStorage.getItem(K_PERFIL)||'null');return p&&p.ativo&&!p.senha_pendente&&p.em&&Date.now()-p.em<7*864e5&&Object.keys(localStorage).some(k=>/^sb-.+-auth-token$/.test(k))?{...p,_off:true}:null}catch{return null}}
const loadMeRede=loadMe;
loadMe=async function(){if(!SHARED)return loadMeRede();if(!navigator.onLine){const p=perfilGuardado();if(p){semNet=true;return p}}
 try{const u=await comPrazo(loadMeRede());if(!u&&!navigator.onLine){const p=perfilGuardado();if(p){semNet=true;return p}}return u}catch(e){if(erroRede(e)){const p=perfilGuardado();if(p){semNet=true;return p}throw new Error('Sem conexão com o servidor. Confira a internet e tente de novo.')}throw e}};
const setMeRede=setMe;
setMe=function(u){setMeRede(u);if(SHARED&&!u._off)try{localStorage.setItem(K_PERFIL,JSON.stringify({id:u.id,nome:u.nome,email:u.email,admin:u.admin,papel:u.papel,ativo:u.ativo,exige_mfa:u.exige_mfa,senha_trocada:u.senha_trocada,senha_pendente:u.senha_trocada===false,em:Date.now()}))}catch{}};
async function voltouRede(){if(!SHARED||!me)return;if(me._off){try{const u=await loadMe();if(u&&!u._off){await portao(u);setMe(u)}else if(!u){await marcaRede(false);showLogin();$('#lErr').textContent='A conexão voltou. Entre novamente para enviar os laudos guardados neste aparelho.';return}else return}catch(e){return}}
 semNet=false;await enviaFila();await marcaRede(false);if($('#vEdit').hidden)await loadReports()}
addEventListener('online',()=>setTimeout(voltouRede,1500));addEventListener('offline',()=>marcaRede(true));
setInterval(()=>{if(SHARED&&me&&navigator.onLine&&(me._off||semNet||NAFILA.size))voltouRede()},30e3);
if(SHARED&&'serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
