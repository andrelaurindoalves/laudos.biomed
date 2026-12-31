{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad2=n=>String(n).padStart(2,'0');
const isoOf=dt=>dt.getFullYear()+'-'+pad2(dt.getMonth()+1)+'-'+pad2(dt.getDate());
const today=()=>isoOf(new Date());
const nextDue=iso=>{if(!iso)return'';const[y,mo,d]=iso.split('-').map(Number);return isoOf(new Date(y+1,mo-1,d-1))};
const daysTo=iso=>{if(!iso)return null;const[y,m,d]=iso.split('-').map(Number);const a=new Date(y,m-1,d),t=new Date();t.setHours(0,0,0,0);return Math.round((a-t)/864e5)};
const brDate=iso=>iso?iso.split('-').reverse().join('/'):'—';
const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const extenso=iso=>{if(!iso)return'—';const[y,m,d]=iso.split('-').map(Number);return`${d} de ${MES[m-1]} de ${y}`};
const stampTxt=ts=>{const d=new Date(ts);return`${pad2(d.getDate())}/${pad2(d.getMonth()+1)}/${d.getFullYear()} às ${pad2(d.getHours())}:${pad2(d.getMinutes())}`};
const isNA=s=>/^(-|–|na|n\.a\.?|n\/a)$/i.test(String(s??'').trim());
const num=v=>{if(v==null)return null;const s=String(v).trim();if(s==='')return null;if(isNA(s))return'na';const n=Number(s.replace(',','.').replace(/\s*[a-zA-Zµ°%Ω]+\.?$/,''));return isFinite(n)?n:NaN};
const f=n=>String(n).replace('.',',');
const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();

/* ---------- Empresas ---------- */
const CO={
 biomed:{nome:'Biomed',razao:'BIOMED EQUIPAMENTOS DE BIOMEDIDAS LTDA',cnpj:'33.987.595/0001-70',end1:'Avenida das Américas, 500 Bloco 2 – Sala 217/118',end2:'Barra da Tijuca, Rio de Janeiro – RJ',logo:'assets/biomed-logo.jpg',foot:'assets/biomed-rodape.jpg',lr:130/1169,fr:114/1170,
  cat:[['Gerador de funções, marca Minipa, modelo MFG-4205C Nº série 949377','3012969/2026'],['Multímetro Digital, marca Minipa, modelo ET-2042A Nº série 862461','1012969/2026'],['Osciloscópio Digital, marca Minipa, modelo MVB-DSO Nº série 829230','2012969/2026'],['Termohigrômetro, marca Minipa, modelo MT-242A, Nº série 1905737','0462-2026']]},
 eletromed:{nome:'Eletromed',razao:'ELETROMED ELETRÔNICA MÉDICA LTDA',cnpj:'30.707.210/0001-85',end1:'Avenida das Américas, 500 Bloco 2 – Sala 213',end2:'Barra da Tijuca, Rio de Janeiro – RJ',logo:'assets/eletromed-logo.jpg',foot:'assets/eletromed-rodape.jpg',lr:208/1295,fr:176/1298,
  cat:[['Gerador de funções, marca ICEL, modelo GV-2010 Nº série GV-20101849137','2012149/2026'],['Termo-higrômetro, marca Minipa, modelo MT-242A Nº série 1482549','4226/2025']]}
};
const PEOPLE={exec:[['João Victor','CFT 154.039.467-05'],['André Laurindo','CFT 175.679.747-11']],resp:[['Denis Vasconcelos','CREA 200285994-9'],['José Gonçalves','']]};

/* ---------- Medições por canal (EEG) ---------- */
const BASE=['PG1','FP1','F3','C3','P3','O1','F7','T3','T5','T1','A1','PG2','FP2','F4','C4','P4','O2','F8','T4','T6','T2','A2','FZ','CZ','PZ'];
const X7=['X1','X2','X3','X4','X5','X6','X7'],X4=['X1','X2','X3','X4'];
const r3=x=>Math.round(x*1000)/1000;
const EEGT={};
[{k:'noise',n:'Ruído',t:'Ruído do amplificador',h:'Verificação de ruídos no amplificador',u:'µVpp',ch:[...BASE,...X7],tol:()=>'≤ 1,5',ok:v=>v<=1.5,note:'Condição normal: ruído do amplificador menor que 1,5 µVp-p.',nota:'a condição normal de ruído do amplificador é ser menor que 1,5 µVp-p.',cols:['Entrada/eletrodo','Medida de ruído (µVp-p)','Condição']},
 ...[2,5,10,20,50].map(r=>({k:'imp'+r,n:r+' kΩ',t:`Impedância ${r},0 kΩ`,h:`Impedância de ${r},0 kΩ`,u:'kΩ',ch:[...BASE,...X4,'Z'],tol:()=>`${f(r3(r*.9))}–${f(r3(r*1.1))}`,ptol:()=>'± 10%',ok:v=>v>=r3(r*.9)&&v<=r3(r*1.1),note:`Tolerância ±10% sobre ${r},0 kΩ.`,cols:['Entrada/eletrodo','Tolerância','Medida da impedância (kΩ)','Condição']})),
 {k:'dif',n:'Modo diferencial',t:'Circuito de entrada · modo diferencial',h:'Modo diferencial',u:'µV/mm',ch:[...BASE,...X7],tol:c=>c==='C3'||c==='C4'?'= 0':'47,5–52,5',ptol:c=>c==='C3'||c==='C4'?'0 V':'50 µV/mm (±5%)',ok:(v,c)=>c==='C3'||c==='C4'?v===0:v>=47.5&&v<=52.5,note:'Método: aplicação de 500 mV na entrada; a saída deve ser 1/1000 do valor de entrada (50 µV/mm ±5%). C3 e C4 esperam 0.',method:'Aplicação de 500mV na entrada, para verificação de saída ser igual a 1/1000 do valor da entrada.',cols:['Entrada/eletrodo','Valor padrão','Medida da amplitude (µV/mm)','Condição']},
 {k:'cm',n:'Modo comum',t:'Circuito de entrada · modo comum',h:'Modo comum',u:'µV/mm',ch:[...BASE,...X7],tol:c=>c[0]==='X'?'≤ 50':'≤ 26',ptol:c=>c[0]==='X'?'≤ 50 µV/mm':'≤ 26 µV/mm',ok:(v,c)=>v<=(c[0]==='X'?50:26),note:'Método: aplicação de 5 V (60 Hz) na entrada.',method:'Aplicação 5 VOLTS (60Hz) na entrada.',cols:['Entrada/eletrodo','Valor padrão','Medida da amplitude (µV/mm)','Condição']}
].forEach(t=>EEGT[t.k]=t);
/* EEG-1200 com caixa JE-120A: 64 canais por POD (A=64, B=128, C=192, D=256) */
const PODS=['A','B','C','D'],podCh=p=>Array.from({length:64},(_,i)=>p+(i+1)),ZERO=c=>c==='A5'||c==='A6';
const JE=[
 {k:'noise',n:'Ruído',h:'Verificação de ruídos no amplificador',u:'µVp-p',tol:()=>'≤ 1,5',ptol:()=>'< 1,5 µVp-p',ok:v=>v<=1.5,nota:'O teste consiste em medir o ruído em cada entrada, em µVp-p. O padrão é que a medida seja menor que 1,5 µVp-p. A condição será Normal ou Anormal.'},
 {k:'imp',n:'Impedância',h:'Verificação de medida de impedância',u:'kΩ',tol:()=>'9–11',ptol:()=>'10 kΩ ± 10%',ok:v=>v>=9&&v<=11,nota:'O teste consiste em medir a impedância em cada entrada, em kΩ. O padrão é que a medida esteja entre 9 e 11 kΩ. A condição será Normal ou Anormal.'},
 {k:'sens',n:'Sensibilidade',h:'Verificação de sensibilidade pelo circuito de entrada diferencial',u:'µV',tol:c=>ZERO(c)?'= 0':'190–210',ptol:c=>ZERO(c)?'0 V':'200 µV ± 5%',ok:(v,c)=>ZERO(c)?v===0:v>=190&&v<=210,nota:'O teste consiste em medir o sinal em cada entrada, injetando uma tensão de 2 V. A medida é feita em µV e o padrão é que esteja entre 190 e 210 µV (A5 e A6: 0 V). A condição será Normal ou Anormal.'},
 {k:'tc',n:'Constante de tempo',h:'Verificação do funcionamento da constante de tempo pelo circuito de entrada diferencial',u:'s',tol:()=>'1,6–2,4',ptol:()=>'2,0 s ± 20%',ok:v=>v>=1.6&&v<=2.4,nota:'O teste consiste em medir o tempo de decremento em cada entrada, injetando uma tensão de 1 V. A medida é feita em segundos e o padrão é que esteja entre 1,6 e 2,4 s. A condição será Normal ou Anormal.'},
 {k:'hf',n:'Filtro alta frequência',h:'Verificação do funcionamento do filtro de alta frequência pelo circuito de entrada diferencial',u:'µVp-p',tol:c=>ZERO(c)?'= 0':'56–84',ptol:c=>ZERO(c)?'0 V':'70% amp ± 20%',ok:(v,c)=>ZERO(c)?v===0:v>=56&&v<=84,nota:'O teste consiste em injetar um sinal de 1 Vp-p e medir 70% desse sinal em cada entrada. A medida é feita em µVp-p e o padrão é que esteja entre 56 e 84 µVp-p (A5 e A6: 0 V). A condição será Normal ou Anormal.'},
 {k:'hum',n:'Filtro HUM',h:'Verificação do funcionamento do filtro HUM pelo circuito de entrada diferencial',u:'µVp-p',tol:()=>'< 20',ptol:()=>'< 20 µVp-p',ok:v=>v<20,nota:'O teste consiste em verificar se há atenuação de 1/25 ou mais do sinal injetado em cada entrada. A medida é feita em µVp-p e o padrão é que esteja abaixo de 20 µVp-p. A condição será Normal ou Anormal.'}];
PODS.forEach(p=>JE.forEach(b=>{const k='je'+b.k+p;EEGT[k]={...b,k,n:`${b.n} · POD ${p}`,t:`${b.h} (POD ${p})`,h:`${b.h} (POD ${p})`,ch:podCh(p),two:1,note:b.nota,cols:['Entrada','Padrão',`Medida (${b.u})`,'Condição']}}));

/* ---------- Itens de verificação ---------- */
const it=(l,o,x)=>({l,o,x});
const FIS={k:'fis',t:'Integridade física do equipamento',items:[it('Painéis','Íntegros'),it('Teclas','Íntegras'),it('Cabos','Íntegros'),it('Eletrodos','Íntegros'),it('Conexões','Íntegras'),it('Cabo força','Íntegro'),it('Equipamentos acoplados','Íntegros'),it('Limpeza interna e externa do equipamento','Realizada','Não realizada'),it('Sistemas de segurança (terra)','Íntegros')],obs:'OBS',obsAt:8};
const CFG={k:'cfg',t:'Verificações e configurações do equipamento',items:[it('AC/Filter 60Hz','Ok'),it('Data/Hora com ajustes, se necessário','Ajustadas')]};
const S={ini:'Sistema inicializa corretamente',pai:'Painel de operação funciona corretamente',mou:'Mouse funciona corretamente',mon:'Monitor funciona corretamente',tec:'Teclado funciona corretamente',imp:'Sistema imprime corretamente',aju:'Ajustes medidas de exame e ajustes do sistema são salvos corretamente',hd:'Verificação de Hard disk com testes de seções',sw:'Verificação operacional do software de aquisição e revisão de exames',fmon:'Função MONITOR (exame) funciona corretamente',fstim:'Função STIM/SWEEP funciona corretamente',fana:'Função ANALYSIS funciona corretamente',temp:'Medida de temperatura (exame) é correta',ped:'Pedais funcionam corretamente',vol:'Ajustes de volume funcionam corretamente'};
const ops=keys=>({k:'op',t:'Testes de operação',items:[it('Power On – Existência de código de erro?','Sem erros','Com erro'),...keys.split(' ').map(k=>it(S[k],'Sim','Não'))],obs:'Descrição do erro',obsAt:1});
const OP_EEG=ops('ini pai mou mon tec imp aju hd sw'),OP_9400=ops('ini pai mou mon tec imp aju fmon fstim fana ped hd vol'),OP_9200=ops('ini pai mou mon imp aju fmon fstim fana temp ped hd vol'),OP_9600=ops('ini pai mou mon imp aju fmon fstim fana ped hd vol');
const AMP_EEG={k:'amp',t:'Verificação de canais amplificadores',sub:'Medida da sensibilidade de amplificadores com sinal de calibração interna do equipamento.',items:[2,10,50,100].map(v=>it(`Com sinal de ${v} µV`,`${v} µV`))};
const EST={k:'est',t:'Testes de estimulações',items:['auditivo','elétrico','visual'].map(s=>it(`Estímulo ${s} é gerado corretamente`,'Sim','Não'))};
const SENS={k:'sens',t:'Sensibilidade dos amplificadores (Placa J.BOX)',sub:'Medida da sensibilidade de amplificadores (Placa J.BOX) com sinal de calibração interna do equipamento.',items:[it('Com sinal de 10 mV','10 mV'),it('Com sinal de 10 µV','10 µV')]};

/* ---------- Ajustes (MEB) ---------- */
const R=(l,std,lo,hi,u,vr)=>({l,std,lo,hi,u,vr});
const pct=(b,p)=>[r3(b*(1-p/100)),r3(b*(1+p/100))];
const GAIN={k:'gain',t:'Ajuste de ganho (sensibilidade)',cols:['Amplificador (canal)','Resistor variável da placa J.BOX AMP','Medida padrão (divisões)','Valor medido/ajustado *'],rows:[['CANAL1','VR041'],['CANAL2','VR042'],['CANAL3','VR051 (só em 4 canais)'],['CANAL4','VR052 (só em 4 canais)']].map(([l,vr])=>R(l,'6 ± 0,3 DIV',5.7,6.3,'DIV',vr)),note:'* Valor ajustado caso necessário.',obs:1};
const GAIN12={k:'gain',t:'Ajuste de ganho (sensibilidade)',cols:['Amplificador (canal)','Medida padrão (divisões)','Valor medido/ajustado *'],rows:Array.from({length:12},(_,i)=>R('CANAL '+(i+1),'5 ± 0,25 DIV',4.75,5.25,'DIV')),note:'* Valor ajustado caso necessário.',obs:1};
const AUD=(b,u,pe,pm,note,k='aud',t='Ajuste de estimulação auditiva',vr=['VR201','VR202'])=>{const bt=f(b)+(u==='V'?' Volts':' mV');return{k,t,cols:['Intensidade de estímulo auditivo','Resistor variável','Medida padrão e desvio','Valor medido/ajustado *'],rows:[R('ESTÍMULO',`${bt} ± ${pe} %`,...pct(b,pe),u,vr[0]),R('MASCARAMENTO',`${bt} ± ${pm} %`,...pct(b,pm),u,vr[1])],note:(note?note+' ':'')+'* Valor ajustado caso necessário.'}};
const ELE=(rows,n)=>({k:'ele',t:'Ajuste de estimulação elétrica',cols:['Intensidade de estímulo elétrico','Medida padrão','Valor medido'],rows:rows.map(([l,v])=>R(l,`${v} mA ± 5%`,...pct(v,5),'mA')),note:`Necessário ${n} x resistor de 1 K ohm.`});
const COR={k:'cor',t:'Medida de corrente de saída',cols:['Estímulo','Resistor variável','Margem','Valor medido/ajustado'],rows:[R('SOMATO 1 – 100 mA','0 a -20%',80,100,'mA','VR101 Level C1_1 / VR111 Level C1_2'),R('SOMATO 2 – 100 mA','0 a -20%',80,100,'mA','VR101 Level C2')],note:''};
const VIS=v=>({k:'vis',t:'Ajuste de estimulação visual',cols:['Intensidade de estímulo','Medida padrão','Valor medido'],rows:['LADO DIREITO','LADO ESQUERDO'].map(l=>R(l,`${f(v)} Volts ± 10%`,...pct(v,10),'V')),note:'Necessário 01 x resistor de 1 K ohm.'});
const TEMP={k:'temp',t:'Medida de temperatura',cols:['Medida','Escala padrão','Valor medido'],rows:[R('TEMPERATURA','33,3 °C a 35,7 °C',33.3,35.7,'°C')],note:''};
const E3=v=>v.map(x=>['ESTÍMULO',x]),SOM=[['SOMATO 1',10],['SOMATO 2',10],['SOMATO 1',50],['SOMATO 2',50],['SOMATO 1',100],['SOMATO 2',100]],SOM23=[['SOMATO 1',10],['SOMATO 1',20],['SOMATO 1',100],['SOMATO 2',10],['SOMATO 2',20],['SOMATO 2',100]];

/* ---------- Modelos de relatório ---------- */
const EEG=[{c:FIS},{c:CFG},{c:OP_EEG},{c:AMP_EEG},{t:'noise'},{g:'Verificação de medida de impedância',ch:['imp2','imp5','imp10','imp20','imp50'].map(t=>({t})),page:1},{g:'Verificação do circuito de entrada de sinal EEG',ch:[{t:'dif'},{t:'cm'}],page:1}];
const MEB=(op,gain,stims,extra=[])=>[{c:FIS},{c:CFG},{c:op},{c:EST},{g:'Verificação e ajustes de amplificadores',ch:[{c:SENS},...(gain?[{a:gain}]:[])]},...(stims?[{g:'Ajustes de estimulações',ch:stims.map(a=>({a}))}]:[]),...extra.map(a=>({a}))];
const EEGJ=n=>[{c:FIS},{c:CFG},{c:OP_EEG},{c:AMP_EEG},...PODS.slice(0,n/64).map(p=>({g:`POD ${p} – entradas ${p}1 a ${p}64`,ch:JE.map(b=>({t:'je'+b.k+p})),page:1}))];
const MODELS={
 'EEG-1200':{modelo:'EEG-1200',equip:'Eletroencefalógrafo',secs:EEG,label:'EEG-1200 · 32 canais'},
 ...Object.fromEntries([64,128,192,256].map(n=>[`EEG-1200-${n}`,{modelo:'EEG-1200K (JE-120A)',equip:'Eletroencefalógrafo',secs:EEGJ(n),label:`EEG-1200 · ${n} canais (POD A${n>64?'–'+PODS[n/64-1]:''})`}])),
 'EEG-9100':{modelo:'EEG-9100J',equip:'Eletroencefalógrafo',secs:EEG},
 'EEG-9200':{modelo:'EEG-9200',equip:'Eletroencefalógrafo',secs:EEG},
 'MEB-9600':{modelo:'MEB-9600',equip:'Eletroneuromiógrafo',secs:MEB(OP_9600,GAIN,[AUD(633,'mV',20,40,'Necessário 02 x resistores de 10 ohm/2W.'),ELE(E3([10,50,100]),'02'),VIS(22.5)],[TEMP])},
 'MEB-9400':{modelo:'MEB-9400K',equip:'Eletroneuromiógrafo',secs:MEB(OP_9400,GAIN,[AUD(6.33,'V',18,77,'Necessário 02 x resistores de 10 ohm/1W.'),ELE(E3([10,20,100]),'01'),VIS(22.5)])},
 'MEB-9200':{modelo:'MEB-9200K',equip:'Eletroneuromiógrafo',secs:MEB(OP_9200,GAIN,[AUD(6.33,'V',18,77,'Necessário 02 x resistores de 10 ohm/2W.'),ELE(SOM,'02'),VIS(22.5)],[TEMP])},
 'MEB-9100':{modelo:'MEB-9100',equip:'Eletroneuromiógrafo',secs:MEB(OP_9200,GAIN,[AUD(6.33,'V',18,77,'Necessário 02 x resistores de 10 ohm/2W.'),ELE(SOM,'02'),VIS(22.5)],[TEMP])},
 'MEB-2300':{modelo:'MEB-2300K',equip:'Eletroneuromiógrafo',secs:MEB(OP_9200,GAIN12,[AUD(6.33,'V',20,40,'','aud','Ajuste de estimulação auditiva – Auditory 1',['VR261','VR263']),AUD(6.33,'V',20,40,'','aud2','Ajuste de estimulação auditiva – Auditory 2',['VR261','VR263']),ELE(SOM23,'02'),COR,VIS(22.5)],[TEMP])}
};
const MKEYS=Object.keys(MODELS);
const model=r=>MODELS[r?.tipo]||MODELS['EEG-1200'];
function flat(r){const o={chk:[],tests:[],adj:[]};const w=a=>a.forEach(s=>{if(s.c)o.chk.push(s.c);if(s.t)o.tests.push(EEGT[s.t]);if(s.a)o.adj.push(s.a);if(s.g)w(s.ch)});w(model(r).secs);return o}
const ID=[['reg','Reg. Nº'],['cliente','Cliente','wide'],['doc','CPF / CNPJ'],['cep','CEP'],['endereco','Endereço','wide'],['equipamento','Equipamento verificado'],['marca','Marca'],['modelo','Modelo'],['software','Versão software'],['serie','Nº de série'],['data','Data da verificação','','date']];
const AMB=[['temp','Temperatura ambiente','Ex.: 22,3 ºC'],['umid','Umidade relativa do ar','Ex.: 51%'],['tensao','Tensão do equipamento','Ex.: 110 Volts']];
const regFix=s=>String(s||'').replace(/\bCRT\s*[-–]?\s*RJ\b/i,'CFT').replace(/\bCRT\b/i,'CFT');
const okTxt=it=>it.o,failTxt=it=>it.x||'Não conforme';

/* ---------- Estado e avaliação ---------- */
const LIVRES=['reg','cliente','doc','cep','endereco','data'].map(k=>`[data-p="id_.${k}"]`).concat('[data-p="fim.proxima"]').join(',');
const isLimited=()=>typeof limitedEdit==='function'&&limitedEdit();
let readOnly=false,reports=[],cur=null,curTest='noise',mode='wait',saving=false,again=false,timer=null;
function blank(tipo='EEG-1200',empresa='biomed'){const M=MODELS[tipo];return{id:'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),tipo,status:'rascunho',createdAt:Date.now(),updatedAt:Date.now(),
 id_:{empresa,equipamento:M.equip,marca:'Nihon Kohden',modelo:M.modelo,data:today()},amb:{},chk:{},obs:{},m:{},adj:{},equip:CO[empresa].cat.map(([d,c])=>({d,c})),sig:{exec:{},resp:{nome:PEOPLE.resp[0][0],reg:PEOPLE.resp[0][1]}},fim:{proxima:nextDue(today()),conclusao:''}}}
const co=r=>CO[r?.id_?.empresa]||CO.biomed;
function evalTest(t,r){let ok=0,fail=0,pend=0;const out={};for(const c of t.ch){const v=num(r.m?.[t.k]?.[c]);let s=null;if(v===null)pend++;else if(v==='na')s='na';else if(isNaN(v)||!t.ok(v,c)){s='fail';fail++}else{s='ok';ok++}out[c]=s}return{ok,fail,pend,out}}
function evalAdj(a,r){let fail=0,pend=0;const out=a.rows.map((row,i)=>{const v=num(r.adj?.[a.k]?.[i]);if(v===null){pend++;return null}if(v==='na')return'na';if(isNaN(v)||v<row.lo||v>row.hi){fail++;return'fail'}return'ok'});return{fail,pend,out}}
function evalChk(g,r){let fail=0,pend=0;g.items.forEach((_,i)=>{const v=r.chk?.[g.k+i];if(!v)pend++;else if(v==='fail')fail++});return{fail,pend}}
function verdict(r){let fail=0,pend=0,tot=0;const bad=[],F=flat(r);
 for(const g of F.chk){const e=evalChk(g,r);fail+=e.fail;pend+=e.pend;tot+=g.items.length;g.items.forEach((x,i)=>{if(r.chk?.[g.k+i]==='fail')bad.push({sec:'s-'+g.k,l:g.t+' · '+x.l})})}
 for(const t of F.tests){const e=evalTest(t,r);fail+=e.fail;pend+=e.pend;tot+=t.ch.length;for(const c of t.ch)if(e.out[c]==='fail')bad.push({test:t.k,c,l:t.n+' · '+c})}
 for(const a of F.adj){const e=evalAdj(a,r);fail+=e.fail;pend+=e.pend;tot+=a.rows.length;e.out.forEach((s,i)=>{if(s==='fail')bad.push({sec:'s-adj',l:a.t.replace('Ajuste de ','')+' · '+a.rows[i].l})})}
 return{fail,pend,tot,bad,v:fail?'Reprovado':pend?'Em andamento':'Aprovado'}}
const signedCount=r=>['exec','resp'].filter(k=>r.sig?.[k]?.img).length;
function stLabel(r){if(r.status==='concluido')return['Concluído','t-ok'];const v=verdict(r);if(!v.pend&&signedCount(r)<2)return['Aguardando assinatura','t-warn'];if(!v.pend)return['Pronto para concluir','t-warn'];return['Rascunho','t-mut']}

/*@@STORE@@*/

function upsert(rep){const i=reports.findIndex(r=>r.id===rep.id);if(i<0)reports.push(rep);else reports[i]=rep}
async function persist(){
 if(!cur)return;if(saving){again=true;return}saving=true;$('#saveSt').textContent='Salvando…';
 const copy=JSON.parse(JSON.stringify(cur));
 try{await saveRep(copy);upsert(copy);$('#saveSt').textContent=(typeof NAFILA!=='undefined'&&NAFILA.has(copy.id)?'Guardado neste aparelho em ':'Salvo em ')+stampTxt(Date.now())}
 catch(e){$('#saveSt').textContent=e.message==='auth'?'Entre de novo para salvar':'Não foi possível salvar: '+(e.message||'erro')}
 saving=false;if(again){again=false;persist()}
}
function touch(){if(readOnly)return;cur.updatedAt=Date.now();clearTimeout(timer);$('#saveSt').textContent='Alterações não salvas';timer=setTimeout(persist,1200)}

/* ---------- Lista ---------- */
const serKey=r=>(r.id_?.serie||'').trim().toUpperCase()||r.id;
function latestBySerial(){const m={};for(const r of reports){if(r.status!=='concluido')continue;const k=serKey(r);if(!m[k]||(r.id_?.data||'')>(m[k].id_?.data||''))m[k]=r}return m}
function dueTag(r,latest){if(r.status!=='concluido'){const[l,c]=stLabel(r);return`<span class="tag ${c}">${l}</span>`}if(latest[serKey(r)]!==r)return'<span class="tag t-mut">Substituído</span>';const d=daysTo(r.fim?.proxima);if(d===null)return'<span class="tag t-mut">Sem data</span>';if(d<0)return`<span class="tag t-bad">Vencida há ${-d} d</span>`;if(d<=30)return`<span class="tag t-warn">Vence em ${d} d</span>`;return'<span class="tag t-ok">Em dia</span>'}
const quando=r=>{const c=r.status==='concluido',t=c?(r.concluidoEm||r.updatedAt):r.updatedAt;return t?`<br><small class="quando">${c?'Concluído':'Atualizado'} em ${stampTxt(t)}</small>`:''};
function renderList(){
 const latest=latestBySerial(),L=Object.values(latest);
 const venc=L.filter(r=>(daysTo(r.fim?.proxima)??1)<0).length,av=L.filter(r=>{const d=daysTo(r.fim?.proxima);return d!==null&&d>=0&&d<=30}).length,ag=reports.filter(r=>stLabel(r)[0]==='Aguardando assinatura').length,ras=reports.filter(r=>stLabel(r)[0]==='Rascunho').length;
 $('#stats').innerHTML=`<div class="stat"><b>${L.length}</b><span>Equipamentos calibrados</span></div><div class="stat ${venc?'bad':''}"><b>${venc}</b><span>Calibrações vencidas</span></div><div class="stat ${av?'warn':''}"><b>${av}</b><span>Vencem em 30 dias</span></div><div class="stat ${ag?'warn':''}"><b>${ag}</b><span>Aguardando assinatura</span></div><div class="stat"><b>${ras}</b><span>Rascunhos</span></div>`;
 if(mode==='wait'){$('#list').innerHTML='<p class="muted">Carregando relatórios…</p>';return}
 const q=norm($('#q').value);
 const rows=reports.filter(r=>!q||norm([r.id_?.cliente,r.id_?.serie,r.id_?.reg,r.tipo,r.id_?.modelo,r.sig?.exec?.nome].join(' ')).includes(q)).sort((a,b)=>(b.id_?.data||'').localeCompare(a.id_?.data||'')||b.updatedAt-a.updatedAt);
 if(!reports.length){$('#list').innerHTML='<div class="empty"><h2>Nenhum relatório ainda</h2><p class="muted">Crie um relatório ou importe uma planilha CSV acima. Ele fica salvo aqui com a data da próxima calibração.</p><button class="btn pri" data-a="new">Novo relatório</button></div>';return}
 if(!rows.length){$('#list').innerHTML='<p class="muted">Nada encontrado para essa busca.</p>';return}
 $('#list').innerHTML=`<table class="list stack"><thead><tr><th>Data</th><th>Reg. Nº</th><th>Modelo</th><th>Empresa</th><th>Cliente</th><th>Nº de série</th><th>Situação / próxima calibração</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr class="open" data-id="${esc(r.id)}"><td>${brDate(r.id_?.data)}</td><td>${esc(r.id_?.reg||'—')}</td><td>${esc(r.id_?.modelo||r.tipo||'EEG-1200')}</td><td>${co(r).nome}</td><td>${esc(r.id_?.cliente||'Sem cliente')}</td><td>${esc(r.id_?.serie||'—')}</td><td>${r.status==='concluido'?brDate(r.fim?.proxima)+' ':''}${dueTag(r,latest)}${r.src?' <span class="tag t-mut">Planilha</span>':''}${quando(r)}</td><td><div class="acts"><button data-a="dup" data-id="${esc(r.id)}">Nova calibração</button>${canDelete()?`<button data-a="del" data-id="${esc(r.id)}">Excluir</button>`:''}${typeof extraActs==='function'?extraActs(r):''}</div></td></tr>`).join('')}</tbody></table>`;
}
$('#list').addEventListener('click',e=>{const b=e.target.closest('button');if(b){e.stopPropagation();const r=reports.find(x=>x.id===b.dataset.id);if(typeof onListAction==='function'&&onListAction(b.dataset.a,r))return;
 if(b.dataset.a==='new')newDlg();
 if(b.dataset.a==='dup'&&r){const n=blank(r.tipo||'EEG-1200',r.id_?.empresa||'biomed');for(const k of['cliente','doc','endereco','cep','equipamento','marca','modelo','software','serie'])if(r.id_?.[k])n.id_[k]=r.id_[k];if(r.equip?.length)n.equip=JSON.parse(JSON.stringify(r.equip));for(const k of['exec','resp'])if(r.sig?.[k]?.nome)n.sig[k]={nome:r.sig[k].nome,reg:r.sig[k].reg||''};open(n,true)}
 if(b.dataset.a==='del'&&r)confirmDlg('Excluir relatório?',`O relatório ${r.id_?.reg||''} de ${r.id_?.cliente||'sem cliente'} (${brDate(r.id_?.data)}) será apagado para todos. Isso não pode ser desfeito.`,'Excluir',async()=>{try{await removeRep(r.id);reports=reports.filter(x=>x.id!==r.id);renderList()}catch(err){if(err.message!=='auth')toast(err.message)}},true);return}
 const tr=e.target.closest('tr.open');if(tr)openId(tr.dataset.id)});
async function openId(id){try{const r=await getFull(id);if(r)open(r)}catch(err){if(err.message!=='auth')toast(err.message)}}
$('#q').addEventListener('input',renderList);
$('#bNew').addEventListener('click',()=>newDlg());

/* ---------- Diálogos ---------- */
let dlgFn=null;
function confirmDlg(title,text,ok,fn,danger){dlgFn=fn;$('#modal').innerHTML=`<div class="modal" role="dialog" aria-modal="true"><div><h3>${esc(title)}</h3><p>${esc(text)}</p><div class="tools"><button class="btn" data-m="no">Cancelar</button><button class="btn pri" data-m="yes" ${danger?'style="background:var(--bad);border-color:var(--bad)"':''}>${esc(ok)}</button></div></div></div>`;$('#modal [data-m=no]').focus()}
$('#modal').addEventListener('click',e=>{const nb=e.target.closest('[data-nco]');if(nb){document.querySelectorAll('[data-nco]').forEach(x=>x.setAttribute('aria-pressed',x===nb));return}
 const g2=e.target.closest('[data-go2]');if(g2){$('#modal').innerHTML='';openId(g2.dataset.go2);return}
 const m=e.target.dataset.m;if(!m&&!e.target.classList.contains('modal'))return;
 if(m==='new'){const t=$('#nTipo').value,c=document.querySelector('[data-nco][aria-pressed=true]')?.dataset.nco||'biomed';$('#modal').innerHTML='';open(blank(t,c),true);return}
 const fn=m==='yes'?dlgFn:null;dlgFn=null;$('#modal').innerHTML='';if(fn)fn()});
const modelOpts=sel=>MKEYS.map(k=>`<option value="${k}" ${k===sel?'selected':''}>${MODELS[k].label||k}</option>`).join('');
function newDlg(){dlgFn=null;$('#modal').innerHTML=`<div class="modal" role="dialog" aria-modal="true"><div><h3>Novo relatório</h3><p class="muted" style="margin-top:0">Escolha o modelo do equipamento e a empresa que emite o relatório.</p><label class="fl">Modelo do relatório<select id="nTipo">${modelOpts($('#impMod')?.value||'EEG-1200')}</select></label><div class="co sm">${Object.entries(CO).map(([k,c],i)=>`<button type="button" data-nco="${k}" aria-pressed="${i===0}"><img src="${c.logo}" alt="${c.nome}"></button>`).join('')}</div><div class="tools"><button class="btn" data-m="no">Cancelar</button><button class="btn pri" data-m="new">Criar relatório</button></div></div></div>`;$('#nTipo').focus()}
let tt;function toast(t){const el=$('#toast');el.textContent=t;el.hidden=false;clearTimeout(tt);tt=setTimeout(()=>el.hidden=true,4000)}

/* ---------- Navegação ---------- */
function show(v){const ed=v==='edit';$('#vList').hidden=ed;$('#vEdit').hidden=!ed;$('#dock').hidden=!ed;$('#tabList').setAttribute('aria-selected',!ed);$('#tabEdit').setAttribute('aria-selected',ed);if(!ed&&cur&&timer){clearTimeout(timer);timer=null;persist()}window.scrollTo(0,0)}
$('#tabList').addEventListener('click',()=>show('list'));
$('#tabEdit').addEventListener('click',()=>cur&&show('edit'));
function open(r,isNew){cur=r;r.tipo=MODELS[r.tipo]?r.tipo:'EEG-1200';for(const k of['m','chk','obs','amb','fim','id_','sig','adj'])r[k]=r[k]||{};r.equip=r.equip||[];r.sig.exec=r.sig.exec||{};r.sig.resp=r.sig.resp||{};r.id_.empresa=r.id_.empresa||'biomed';
 if(r.id_.tecnico&&!r.sig.exec.nome)r.sig.exec.nome=r.id_.tecnico;
 for(const k of['exec','resp'])if(r.sig[k].reg)r.sig[k].reg=regFix(r.sig[k].reg);
 const F=flat(r);curTest=F.tests[0]?.k||'';$('#tabEdit').disabled=false;$('#saveSt').textContent=isNew?'Novo relatório — ainda não salvo':r.status==='concluido'?'Concluído em '+stampTxt(r.concluidoEm||r.updatedAt):r.updatedAt?'Salvo em '+stampTxt(r.updatedAt):'Salvo';renderForm();show('edit')}

/* ---------- Editor ---------- */
function secList(){const F=flat(cur);return[['s-id','Identificação'],...F.chk.map(g=>['s-'+g.k,g.t.replace(' do equipamento','')]),...(F.tests.length?[['s-med','Medições por canal']]:[]),...(F.adj.length?[['s-adj','Ajustes de ganho e estimulações']]:[]),['s-amb','Condições ambientais'],['s-eq','Padrões utilizados'],['s-fim','Conclusão e assinaturas']]}
function fld([k,l,cls,type],obj,ph){return`<label class="${cls||''}">${l}<input data-p="${obj}.${k}" type="${type||'text'}" value="${esc(cur[obj]?.[k]??'')}" ${ph?`placeholder="${esc(ph)}"`:''}></label>`}
function segBtns(path,val,x){const o=[['ok',okTxt(x)],['fail',failTxt(x)],['na','N.A.']];return`<div class="seg" role="group">${o.map(([v,l])=>`<button type="button" class="${v}" data-seg="${path}" data-v="${v}" aria-pressed="${val===v}">${l}</button>`).join('')}</div>`}
function catalog(){const seen=new Set(cur.equip.map(e=>e.d)),out=[];const add=(d,c)=>{if(d&&!seen.has(d)){seen.add(d);out.push([d,c])}};
 co(cur).cat.forEach(([d,c])=>add(d,c));for(const r of reports)if(r.id_?.empresa===cur.id_.empresa)(r.equip||[]).forEach(e=>add(e.d,e.c));for(const k in CO)CO[k].cat.forEach(([d,c])=>add(d,c));return out}
function sigCard(k,title){const s=cur.sig[k]||{},ok=typeof s.img==='string'&&s.img.startsWith('data:image/png;base64,');
 return`<div class="sig"><h3>${title}</h3><div class="fields"><label>Nome<input data-p="sig.${k}.nome" list="${k==='exec'?'dlExec':'dlResp'}" value="${esc(s.nome||'')}"></label><label>Registro (CFT / CREA)<input data-p="sig.${k}.reg" value="${esc(s.reg||'')}"></label></div>${k==='resp'&&!ok?`<div class="tools" role="group" aria-label="Escolher o responsável técnico" style="margin:0">${PEOPLE.resp.map(p=>`<button class="btn" data-resp="${esc(p[0])}" aria-pressed="${s.nome===p[0]}">${s.nome===p[0]?'✓ ':''}${esc(p[0])}</button>`).join('')}</div>`:''}
 ${ok?`<div class="signed"><img src="${esc(s.img)}" alt="Assinatura de ${esc(s.nome||'')}"></div><span class="stamp">Assinado eletronicamente em ${stampTxt(s.at)}${s.byName?' · '+esc(s.byName):''}</span><div class="tools" style="margin:0"><button class="btn gh" data-unsign="${k}">Refazer assinatura</button></div>`
 :`<div class="pad"><canvas id="pad-${k}" width="600" height="180"></canvas><span>Assine aqui com o dedo, a caneta ou o mouse</span></div><div class="tools" style="margin:0"><label class="btn">Importar imagem<input type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg" data-sigimg="${k}" hidden></label><button class="btn" data-clr="${k}">Limpar</button><button class="btn pri" data-sign="${k}">Confirmar assinatura</button></div><p class="muted" style="font-size:13px;margin:6px 0 0">Ou importe uma imagem da assinatura (JPG ou PNG, até 10 MB).</p>`}</div>`}
function renderForm(){
 const done=cur.status==='concluido',F=flat(cur);
 $('#form').innerHTML=
 `<section class="sec" id="s-id"><h2>Identificação</h2><p class="sub">Modelo do equipamento e empresa que emite o relatório. O logotipo, o rodapé e as informações gerais do PDF seguem essa escolha.</p>
  <div class="fields" style="margin-bottom:14px"><label>Modelo do relatório<select data-tipo>${modelOpts(cur.tipo)}</select></label></div>
  <div class="co" role="group" aria-label="Empresa">${Object.entries(CO).map(([k,c])=>`<button type="button" data-co="${k}" aria-pressed="${cur.id_.empresa===k}"><img src="${c.logo}" alt="${c.nome}"><small>${c.razao} · CNPJ ${c.cnpj}</small></button>`).join('')}</div>
  ${cur.src?`<p class="srcf">Criado a partir da planilha <strong>${esc(cur.src.nome)}</strong> em ${stampTxt(cur.src.em)}. <button class="lnk" id="bSrc">Baixar planilha</button></p>`:''}
  <div class="fields">${ID.map(x=>fld(x,'id_',x[0]==='reg'?'Ex.: 01170/2026':'')).join('')}</div></section>`+
 F.chk.map(g=>`<section class="sec" id="s-${g.k}"><h2>${g.t}</h2><p class="sub">${g.sub||'Marque a condição de cada item.'}</p><div class="chk">${g.items.map((x,i)=>`<div class="ci"><span>${String.fromCharCode(97+i)}) ${x.l}</span>${segBtns('chk.'+g.k+i,cur.chk[g.k+i],x)}</div>`).join('')}</div><button class="allok" data-all="${g.k}">Marcar todos como “${g.items[0].o==='Sem erros'?'Sim / Sem erros':g.items.length>1&&g.items[0].o!==g.items[1].o&&/\d/.test(g.items[0].o)?'medido':g.items[0].o}”</button>${g.obs?`<label class="obs">${g.obs}<textarea data-p="obs.${g.k}">${esc(cur.obs[g.k]||'')}</textarea></label>`:''}</section>`).join('')+
 (F.tests.length?`<section class="sec" id="s-med"><h2>Medições por canal</h2><p class="sub">${F.tests[0]?.two?'Ruído, impedância, sensibilidade, constante de tempo e filtros, por POD.':'Ruído, impedâncias, modo diferencial e modo comum.'} Digite “-” quando a entrada não se aplica.</p><div class="ttabs" id="ttabs" role="tablist"></div><div id="tbody"></div></section>`:'')+
 (F.adj.length?`<section class="sec" id="s-adj"><h2>Ajustes de ganho e estimulações</h2><p class="sub">Digite o valor medido ou ajustado, só o número. Use “-” quando não se aplica (por exemplo, canais 3 e 4 em aparelhos de 2 canais).</p>${F.adj.map(a=>`<div class="adj"><h3>${a.t}</h3><div class="grid ag">${a.rows.map((row,i)=>`<div class="cell" id="a-${a.k}-${i}"><label for="ai-${a.k}-${i}">${row.l}${row.vr?` <small>${esc(row.vr)}</small>`:''}</label><small class="std">Padrão: ${row.std}</small><div class="uin"><input id="ai-${a.k}-${i}" inputmode="decimal" autocomplete="off" data-adj="${a.k}" data-i="${i}" value="${esc(cur.adj[a.k]?.[i]??'')}"><span>${row.u}</span></div><em></em></div>`).join('')}</div><p class="note">${a.note}</p>${a.obs?`<label class="obs">OBS<textarea data-p="obs.${a.k}" placeholder="Ex.: Canais 1 e 2 apresentam deslocamento de linha de base">${esc(cur.obs[a.k]||'')}</textarea></label>`:''}</div>`).join('')}</section>`:'')+
 `<section class="sec" id="s-amb"><h2>Condições ambientais</h2><p class="sub">Condições no momento da verificação. Se ficar em branco, a seção não aparece no PDF.</p><div class="fields">${AMB.map(([k,l,ph])=>fld([k,l],'amb',ph)).join('')}</div></section>`+
 `<section class="sec" id="s-eq"><h2>Padrões utilizados</h2><p class="sub">Instrumentos de medição e seus certificados de calibração.</p><div class="eq" id="eqList"></div><div class="cat" id="eqCat"></div><div class="tools"><button class="btn" id="bEqAdd">Adicionar instrumento</button></div></section>`+
 `<section class="sec" id="s-fim"><h2>Conclusão e assinaturas</h2><p class="sub">As informações gerais da empresa responsável entram no PDF automaticamente.</p><div class="fields"><label>Data recomendada para nova verificação/calibração<input type="date" data-p="fim.proxima" value="${esc(cur.fim.proxima||'')}"></label><label class="wide">Parecer técnico (opcional)<textarea data-p="fim.conclusao" placeholder="Ex.: equipamento apto para uso clínico.">${esc(cur.fim.conclusao||'')}</textarea></label></div>
  <div class="sigs" id="sigs"></div></section>`;
 $('#bDone').textContent=done?'Reabrir como rascunho':'Concluir relatório';$('#bDraft').textContent=done?'Salvar alterações':'Salvar rascunho';
 renderEq();renderSigs();if(F.tests.length)renderTest();refresh();fillLists();
 readOnly=cur.status==='concluido'&&!canReopen();$('#bDraft').hidden=readOnly;$('#bDone').hidden=readOnly;
if(typeof afterRender==='function')afterRender();
 if(readOnly){$('#form').querySelectorAll('input,textarea,select,button').forEach(el=>{if(!el.matches('[data-t],[data-js],#bSrc'))el.disabled=true});$('#form').insertAdjacentHTML('afterbegin','<p class="rob">Relatório concluído: somente leitura. Só um administrador pode reabrir ou alterar.</p>')}
 else if(isLimited()){$('#bDone').hidden=true;$('#form').querySelectorAll('input,textarea,select,button').forEach(el=>{if(!el.matches('[data-t],[data-js],#bSrc,'+LIVRES))el.disabled=true});$('#form').insertAdjacentHTML('afterbegin','<p class="rob">Perfil administrativo: você pode alterar só os dados do cliente, o Reg. Nº e as datas.</p>')}
}
function fillLists(){const g=k=>{const m=new Map(PEOPLE[k].map(p=>[p[0],p[1]]));for(const r of reports){const s=r.sig?.[k];if(s?.nome&&!m.has(s.nome))m.set(s.nome,s.reg||'')}return m};
 for(const[k,id]of[['exec','#dlExec'],['resp','#dlResp']]){const m=g(k);$(id).innerHTML=[...m.keys()].map(n=>`<option value="${esc(n)}">`).join('')}}
function personReg(k,name){for(const p of PEOPLE[k])if(p[0]===name&&p[1])return p[1];for(const r of reports){const s=r.sig?.[k];if(s?.nome===name&&s.reg)return s.reg}return null}
function renderEq(){
 $('#eqList').innerHTML=cur.equip.length?cur.equip.map((e,i)=>`<div class="eqr"><label>Instrumento (descrição, marca, modelo, nº de série)<input data-eq="${i}" data-f="d" value="${esc(e.d||'')}"></label><label>Certificado de calibração Nº<input data-eq="${i}" data-f="c" value="${esc(e.c||'')}"></label><button class="x" data-eqdel="${i}" aria-label="Remover instrumento">×</button></div>`).join(''):'<p class="muted" style="margin:0">Nenhum instrumento. Se ficar vazio, a seção não aparece no PDF.</p>';
 const c=catalog();$('#eqCat').innerHTML=c.map(([d],i)=>`<button data-cat="${i}">+ ${esc(d)}</button>`).join('');
}
function renderSigs(){$('#sigs').innerHTML=sigCard('exec','Técnico executor')+sigCard('resp','Responsável técnico');['exec','resp'].forEach(initPad)}
const ink={};
function initPad(k){const c=document.getElementById('pad-'+k);if(!c)return;const x=c.getContext('2d');ink[k]=false;x.lineWidth=2.6;x.lineCap='round';x.lineJoin='round';x.strokeStyle='#0b1d3a';let on=false;
 const pt=e=>{const b=c.getBoundingClientRect();return[(e.clientX-b.left)*c.width/b.width,(e.clientY-b.top)*c.height/b.height]};
 c.addEventListener('pointerdown',e=>{e.preventDefault();on=true;c.setPointerCapture(e.pointerId);const[a,b]=pt(e);x.beginPath();x.moveTo(a,b);x.lineTo(a+.1,b+.1);x.stroke();ink[k]=true});
 c.addEventListener('pointermove',e=>{if(!on)return;e.preventDefault();const[a,b]=pt(e);x.lineTo(a,b);x.stroke()});
 const end=()=>{on=false};c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end)}
/* Assinatura a partir de imagem (JPG/PNG até 10 MB): ajustada ao quadro e com o fundo branco removido */
document.addEventListener('change',e=>{const inp=e.target.closest?.('input[data-sigimg]');if(!inp)return;const k=inp.dataset.sigimg,f=inp.files[0];inp.value='';if(!f||readOnly)return;
 if(!/^image\/(png|jpeg)$/.test(f.type)&&!/\.(png|jpe?g)$/i.test(f.name)){toast('Use uma imagem JPG ou PNG.');return}
 if(f.size>10*1024*1024){toast('A imagem tem mais de 10 MB. Use uma imagem menor.');return}
 const rd=new FileReader();rd.onerror=()=>toast('Não foi possível ler a imagem.');rd.onload=()=>{const im=new Image();im.onerror=()=>toast('Arquivo de imagem inválido.');im.onload=()=>{
  const c=document.getElementById('pad-'+k);if(!c)return;const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);
  const pad=8,r=Math.min((c.width-2*pad)/im.width,(c.height-2*pad)/im.height),w=im.width*r,h=im.height*r;x.drawImage(im,(c.width-w)/2,(c.height-h)/2,w,h);
  try{const d=x.getImageData(0,0,c.width,c.height),a=d.data;for(let i=0;i<a.length;i+=4){const m=Math.min(a[i],a[i+1],a[i+2]);if(m>235)a[i+3]=0;else if(m>200)a[i+3]=Math.round(a[i+3]*(235-m)/35)}x.putImageData(d,0,0)}catch{}
  ink[k]=true;toast('Imagem carregada. Confira e clique em Confirmar assinatura.')};im.src=rd.result};rd.readAsDataURL(f)});
function renderTest(){
 const t=EEGT[curTest],vals=cur.m[t.k]||{};
 $('#tbody').innerHTML=`<div class="meas"><div class="head"><svg id="headSvg" viewBox="0 0 300 312" role="img" aria-label="Mapa dos eletrodos 10-20" ${t.two?'style="display:none"':''}></svg><div class="xch" id="xch"></div><div class="lg"><span style="--c:var(--ok)">Normal</span><span style="--c:var(--bad)">Anormal</span><span style="--c:var(--line)">Sem medida</span></div></div>
 <div><div class="tinfo"><h3>${t.t}</h3><span class="muted">Unidade: ${t.u}</span></div><div class="grid">${t.ch.map(c=>`<div class="cell" id="c-${c}"><label for="i-${c}">${c}<small>${t.tol(c)}</small></label><input id="i-${c}" inputmode="decimal" autocomplete="off" data-m="${c}" value="${esc(vals[c]??'')}"><em></em></div>`).join('')}</div>
 <p class="note">${t.note}</p><div class="tools"><button class="btn" id="bPaste">Colar coluna de valores</button><button class="btn gh" id="bClr">Limpar este teste</button></div><div id="pasteBox"></div></div></div>`;
 if(readOnly||isLimited())$('#tbody').querySelectorAll('input,button').forEach(el=>el.disabled=true);
}
const POS={FP1:[-31,-95],FP2:[31,-95],F7:[-81,-59],F3:[-40,-52],FZ:[0,-50],F4:[40,-52],F8:[81,-59],T1:[-110,-27],T2:[110,-27],T3:[-100,4],C3:[-50,2],CZ:[0,0],C4:[50,2],T4:[100,4],T5:[-81,61],P3:[-40,54],PZ:[0,50],P4:[40,54],T6:[81,61],O1:[-31,96],O2:[31,96],A1:[-136,22],A2:[136,22],PG1:[-34,-130],PG2:[34,-130]};
const col=s=>s==='ok'?'var(--ok)':s==='fail'?'var(--bad)':s==='na'?'var(--mut)':'var(--soft)';
function drawHead(t,e){
 const cx=150,cy=172;let s=`<defs><radialGradient id="hg" cx=".5" cy=".38" r=".7"><stop offset="0" stop-color="var(--bg)"/><stop offset="1" stop-color="var(--soft)"/></radialGradient></defs>
 <path d="M${cx-16} ${cy-118} L${cx} ${cy-142} L${cx+16} ${cy-118}" fill="url(#hg)" stroke="var(--mut)" stroke-width="1.5"/>
 <ellipse cx="${cx-122}" cy="${cy+8}" rx="10" ry="26" fill="url(#hg)" stroke="var(--mut)" stroke-width="1.5"/><ellipse cx="${cx+122}" cy="${cy+8}" rx="10" ry="26" fill="url(#hg)" stroke="var(--mut)" stroke-width="1.5"/>
 <circle cx="${cx}" cy="${cy}" r="120" fill="url(#hg)" stroke="var(--mut)" stroke-width="1.5"/>
 <circle cx="${cx}" cy="${cy}" r="100" fill="none" stroke="var(--line)" stroke-dasharray="3 4"/><line x1="${cx}" y1="${cy-120}" x2="${cx}" y2="${cy+120}" stroke="var(--line)" stroke-dasharray="3 4"/><line x1="${cx-120}" y1="${cy}" x2="${cx+120}" y2="${cy}" stroke="var(--line)" stroke-dasharray="3 4"/>`;
 for(const c of t.ch){const p=!t.two&&POS[c];if(!p)continue;const st=e.out[c];s+=`<g class="el" data-go="${c}"><circle cx="${cx+p[0]}" cy="${cy+p[1]}" r="13" fill="${col(st)}" stroke="${st?'none':'var(--mut)'}" stroke-width="1.2"/><text x="${cx+p[0]}" y="${cy+p[1]+3.5}" text-anchor="middle" font-size="9" font-weight="700" font-family="Literata,serif" fill="${st?'#fff':'var(--ink)'}">${c}</text></g>`}
 $('#headSvg').innerHTML=s;
 $('#xch').innerHTML=t.ch.filter(c=>t.two||!POS[c]).map(c=>{const st=e.out[c];return`<button class="tag ${st==='ok'?'t-ok':st==='fail'?'t-bad':'t-mut'}" data-go="${c}" style="border:0;min-height:30px">${c}</button>`}).join('');
}
function refresh(){
 const v=verdict(cur),filled=v.tot-v.pend,c=co(cur),F=flat(cur),[sl]=stLabel(cur);
 $('#verd').className='verd '+(v.v==='Aprovado'?'ok':v.v==='Reprovado'?'bad':'pend');
 $('#verd').innerHTML=`<b>${v.v}</b><span><strong>${esc(cur.id_.modelo||cur.tipo)}</strong>${cur.id_.reg?' · Reg. Nº '+esc(cur.id_.reg):''} · ${filled} de ${v.tot} itens preenchidos · ${v.fail?`<strong style="color:var(--bad)">${v.fail} fora da tolerância</strong>`:'nenhum fora da tolerância'} · ${signedCount(cur)}/2 assinaturas · ${sl}<br><small class="muted">Este selo aparece só na tela; não vai para o PDF.</small></span><img class="lg" src="${c.logo}" alt="${c.nome}">${v.bad.length?`<div class="chips">${v.bad.slice(0,12).map(b=>`<button class="tag t-bad" ${b.test?`data-jt="${b.test}" data-jc="${b.c}"`:`data-js="${b.sec}"`}>${esc(b.l)}</button>`).join('')}${v.bad.length>12?`<span class="tag t-mut">+${v.bad.length-12}</span>`:''}</div>`:''}`;
 $('#toc').innerHTML=secList().map(([id,l])=>{let s='';const g=F.chk.find(x=>'s-'+x.k===id);if(g){const e=evalChk(g,cur);s=e.fail?`<small class="bad">${e.fail} NC</small>`:`<small>${g.items.length-e.pend}/${g.items.length}</small>`}
  if(id==='s-med'){let fl=0,pd=0,tt=0;for(const t of F.tests){const e=evalTest(t,cur);fl+=e.fail;pd+=e.pend;tt+=t.ch.length}s=fl?`<small class="bad">${fl} fora</small>`:`<small>${tt-pd}/${tt}</small>`}
  if(id==='s-adj'){let fl=0,pd=0,tt=0;for(const a of F.adj){const e=evalAdj(a,cur);fl+=e.fail;pd+=e.pend;tt+=a.rows.length}s=fl?`<small class="bad">${fl} fora</small>`:`<small>${tt-pd}/${tt}</small>`}
  if(id==='s-eq')s=`<small>${cur.equip.length}</small>`;if(id==='s-fim')s=`<small>${signedCount(cur)}/2</small>`;return`<button data-js="${id}">${l}${s}</button>`}).join('');
 if(F.tests.length){$('#ttabs').innerHTML=F.tests.map(t=>{const e=evalTest(t,cur);return`<button role="tab" data-t="${t.k}" aria-selected="${t.k===curTest}">${t.n}${e.fail?`<i>${e.fail}</i>`:e.pend===0?' ✓':''}</button>`}).join('');
  const t=EEGT[curTest],e=evalTest(t,cur);
  for(const ch of t.ch){const el=document.getElementById('c-'+ch);if(!el)continue;el.className='cell '+(e.out[ch]||'');const raw=cur.m[t.k]?.[ch];el.querySelector('em').textContent=e.out[ch]==='ok'?'Normal':e.out[ch]==='na'?'N.A.':e.out[ch]==='fail'?(isNaN(num(raw))?'Valor inválido':'Anormal'):''}
  drawHead(t,e)}
 for(const a of F.adj){const e=evalAdj(a,cur);e.out.forEach((s,i)=>{const el=document.getElementById(`a-${a.k}-${i}`);if(!el)return;el.className='cell '+(s||'');const raw=cur.adj[a.k]?.[i];el.querySelector('em').textContent=s==='ok'?'Dentro do padrão':s==='na'?'N.A.':s==='fail'?(isNaN(num(raw))?'Valor inválido':'Fora do padrão'):''})}
}
function setPath(p,v){const s=p.split('.');let o=cur;for(let i=0;i<s.length-1;i++){o[s[i]]=o[s[i]]||{};o=o[s[i]]}o[s[s.length-1]]=v}
$('#form').addEventListener('input',e=>{const el=e.target;
 if(el.dataset.eq!==undefined){cur.equip[+el.dataset.eq][el.dataset.f]=el.value;touch();return}
 if(el.dataset.adj){cur.adj[el.dataset.adj]=cur.adj[el.dataset.adj]||{};cur.adj[el.dataset.adj][el.dataset.i]=el.value.trim();touch();refresh();return}
 if(el.dataset.p){setPath(el.dataset.p,el.value);const p=el.dataset.p;
  if(p==='id_.data'&&el.value){cur.fim.proxima=nextDue(el.value);const px=$('[data-p="fim.proxima"]');if(px)px.value=cur.fim.proxima}
  if(/^sig\.(exec|resp)\.nome$/.test(p)){const k=p.split('.')[1],at=cur.sig[k].reg,rg=personReg(k,el.value)||(PEOPLE[k].some(p=>p[1]&&p[1]===at&&p[0]!==el.value)?'':null);if(rg!==null){cur.sig[k].reg=rg;const ri=$(`[data-p="sig.${k}.reg"]`);if(ri)ri.value=rg}}
  touch();if(p==='id_.reg'||p==='id_.modelo'||!p.startsWith('id_'))refresh();return}
 if(el.dataset.m){cur.m[curTest]=cur.m[curTest]||{};cur.m[curTest][el.dataset.m]=el.value.trim();touch();refresh()}});
$('#form').addEventListener('change',e=>{if(e.target.dataset.tipo===undefined)return;const nt=e.target.value,old=cur.tipo;
 const hasData=Object.keys(cur.chk).length||Object.values(cur.m).some(o=>Object.values(o||{}).some(Boolean))||Object.values(cur.adj).some(o=>Object.values(o||{}).some(Boolean));
 const apply=()=>{const om=MODELS[old];cur.tipo=nt;cur.chk={};cur.m={};cur.adj={};cur.obs={};if(!cur.id_.modelo||cur.id_.modelo===om.modelo)cur.id_.modelo=MODELS[nt].modelo;if(!cur.id_.equipamento||cur.id_.equipamento===om.equip)cur.id_.equipamento=MODELS[nt].equip;renderForm();touch();toast('Relatório trocado para '+nt+'.')};
 if(hasData){e.target.value=old;confirmDlg('Trocar o modelo do relatório?',`As respostas e medições já preenchidas do ${old} serão apagadas. A identificação, os instrumentos e as assinaturas continuam.`,'Trocar para '+nt,apply,true)}else apply()});
$('#form').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.target.dataset.m||e.target.dataset.adj)){e.preventDefault();const ins=[...document.querySelectorAll('.grid input')];const i=ins.indexOf(e.target);(ins[i+1]||ins[i]).focus();ins[i+1]?.select()}});
function jump(id){document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'})}
function goCh(test,c){if(test&&test!==curTest){curTest=test;renderTest();refresh()}jump('s-med');setTimeout(()=>{const i=document.getElementById('i-'+c);if(i){i.focus({preventScroll:true});i.select();i.scrollIntoView({block:'center',behavior:'smooth'})}},350)}
document.addEventListener('click',async e=>{
 if($('#vEdit').hidden)return;const b=e.target.closest('[data-seg],[data-all],[data-t],[data-js],[data-jt],[data-go],[data-co],[data-cat],[data-eqdel],[data-clr],[data-sign],[data-unsign],[data-resp],#bPaste,#bClr,#bApply,#bEqAdd,#bSrc');if(!b)return;
 const d=b.dataset;
 if(d.seg){const k=d.seg.split('.')[1];cur.chk[k]=cur.chk[k]===d.v?'':d.v;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',cur.chk[k]===x.dataset.v));touch();refresh()}
 else if(d.all){const g=flat(cur).chk.find(x=>x.k===d.all);g.items.forEach((_,i)=>cur.chk[g.k+i]='ok');renderForm();touch();jump('s-'+g.k)}
 else if(d.co){cur.id_.empresa=d.co;document.querySelectorAll('[data-co]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.co===d.co));renderEq();refresh();touch()}
 else if(d.cat!==undefined){const c=catalog()[+d.cat];if(c){cur.equip.push({d:c[0],c:c[1]});renderEq();refresh();touch()}}
 else if(d.eqdel!==undefined){cur.equip.splice(+d.eqdel,1);renderEq();refresh();touch()}
 else if(b.id==='bEqAdd'){cur.equip.push({d:'',c:''});renderEq();refresh();touch();document.querySelector(`[data-eq="${cur.equip.length-1}"]`)?.focus()}
 else if(b.id==='bSrc'){if(cur.src.b64){const bin=atob(cur.src.b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);save(cur.src.nome||'planilha.xlsx',new Blob([u]))}else save(cur.src.nome||'planilha.csv',cur.src.texto||'')}
 else if(d.clr){const c=document.getElementById('pad-'+d.clr);c.getContext('2d').clearRect(0,0,c.width,c.height);ink[d.clr]=false}
 else if(d.sign){const k=d.sign;if(!cur.sig[k].nome){toast('Preencha o nome antes de assinar.');return}if(!ink[k]){toast('Faça a assinatura no quadro.');return}
  const c=document.getElementById('pad-'+k),w=await whoSigns();cur.sig[k].img=c.toDataURL('image/png');cur.sig[k].at=Date.now();cur.sig[k].by=w.by;cur.sig[k].byName=w.byName;renderSigs();refresh();touch();toast('Assinatura registrada.')}
 else if(d.resp){cur.sig.resp.nome=d.resp;cur.sig.resp.reg=personReg('resp',d.resp)||'';renderSigs();refresh();touch();if(!cur.sig.resp.reg){toast('Preencha o registro (CREA ou CFT) de '+d.resp+'.');$('[data-p="sig.resp.reg"]')?.focus()}}
 else if(d.unsign){const k=d.unsign;for(const f2 of['img','at','by','byName'])delete cur.sig[k][f2];renderSigs();refresh();touch()}
 else if(d.t){curTest=d.t;renderTest();refresh()}
 else if(d.jt)goCh(d.jt,d.jc);
 else if(d.js)jump(d.js);
 else if(d.go)goCh(null,d.go);
 else if(b.id==='bPaste'){$('#pasteBox').innerHTML=`<div class="paste"><label for="pv" class="muted" style="font-size:14px">Cole os valores na ordem dos canais (${EEGT[curTest].ch.join(', ')}), um por linha ou separados por espaço/tab.</label><textarea id="pv"></textarea><div class="tools"><button class="btn pri" id="bApply">Preencher</button></div></div>`;$('#pv').focus()}
 else if(b.id==='bApply'){const t=EEGT[curTest];const vals=$('#pv').value.split(/[\s;]+/).filter(Boolean);cur.m[t.k]=cur.m[t.k]||{};t.ch.forEach((c,i)=>{if(vals[i]!==undefined)cur.m[t.k][c]=vals[i]});renderTest();refresh();touch();toast(Math.min(vals.length,t.ch.length)+' canais preenchidos')}
 else if(b.id==='bClr'){cur.m[curTest]={};renderTest();refresh();touch()}
});
$('#bDraft').addEventListener('click',async()=>{if(!cur)return;const b=$('#bDraft');b.disabled=true;clearTimeout(timer);timer=null;while(saving)await new Promise(r=>setTimeout(r,100));cur.updatedAt=Date.now();await persist();b.disabled=false;
 const ok=/^Salvo/.test($('#saveSt').textContent);if(!ok){toast($('#saveSt').textContent);return}const v=verdict(cur);toast(cur.status==='concluido'?'Alterações salvas.':v.pend?`Rascunho salvo (faltam ${v.pend} itens). Continue depois pela lista de relatórios.`:'Rascunho salvo. Falta concluir o relatório.')});
$('#bDone').addEventListener('click',()=>{if(cur.status==='concluido'){cur.status='rascunho';cur.reabertoEm=Date.now();delete cur.concluidoEm}else{const v=verdict(cur);if(v.pend){toast(`Ainda faltam ${v.pend} itens. Preencha ou use N.A. / “-” antes de concluir.`);return}if(!cur.id_.reg){toast('Preencha o Reg. Nº antes de concluir.');jump('s-id');return}if(signedCount(cur)<2){toast('Faltam as assinaturas do técnico executor e do responsável técnico.');jump('s-fim');return}if(!String(cur.sig.resp.reg||'').trim()){toast('Preencha o registro (CREA ou CFT) do responsável técnico antes de concluir.');jump('s-fim');return}if(!cur.fim.proxima)cur.fim.proxima=nextDue(cur.id_.data||today());cur.status='concluido';cur.concluidoEm=Date.now();toast('Relatório concluído.')}clearTimeout(timer);persist();renderForm()});

/* ---------- Planilha CSV: modelo e importação ---------- */
function csvLine(a){return a.map(v=>{v=String(v??'');return/[";\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(';')}
function templateRows(tipo,empresa){const M=MODELS[tipo],r={tipo,secs:M.secs},F=flat(r),rows=[['codigo','descricao','valor']];
 rows.push(['meta.modelo','Modelo do relatório ('+MKEYS.join(', ')+')',tipo],['meta.empresa','Empresa que emite (biomed ou eletromed)',empresa]);
 const dflt={equipamento:M.equip,marca:'Nihon Kohden',modelo:M.modelo};
 ID.forEach(([k,l])=>rows.push(['id.'+k,l+(k==='data'?' (dd/mm/aaaa)':''),dflt[k]||'']));
 F.chk.forEach(g=>{g.items.forEach((x,i)=>{rows.push([`chk.${g.k}${i}`,`${g.t} · ${String.fromCharCode(97+i)}) ${x.l} [${okTxt(x)} / ${failTxt(x)} / N.A.]`,''])});if(g.obs)rows.push([`obs.${g.k}`,`${g.t} · ${g.obs}`,''])});
 F.tests.forEach(t=>t.ch.forEach(c=>rows.push([`m.${t.k}.${c}`,`${t.t} · ${c} (${t.u}) [${t.tol(c)}]`,''])));
 F.adj.forEach(a=>{a.rows.forEach((row,i)=>rows.push([`adj.${a.k}.${i}`,`${a.t} · ${row.l}${row.vr?' '+row.vr:''} (${row.u}) [${row.std}]`,'']));if(a.obs)rows.push([`obs.${a.k}`,`${a.t} · OBS`,''])});
 AMB.forEach(([k,l])=>rows.push(['amb.'+k,l,'']));
 const cat=CO[empresa].cat;for(let i=1;i<=6;i++){rows.push([`equip.${i}.d`,`Instrumento ${i} (descrição, marca, modelo, nº de série)`,cat[i-1]?.[0]||'']);rows.push([`equip.${i}.c`,`Instrumento ${i} · certificado de calibração Nº`,cat[i-1]?.[1]||''])}
 rows.push(['fim.proxima','Data recomendada para nova verificação (dd/mm/aaaa; em branco = 1 ano depois, menos 1 dia)',''],['fim.conclusao','Parecer técnico (opcional)',''],['sig.exec.nome','Técnico executor · nome',''],['sig.exec.reg','Técnico executor · registro (CFT)',''],['sig.resp.nome','Responsável técnico · nome',PEOPLE.resp[0][0]],['sig.resp.reg','Responsável técnico · registro (CREA)',PEOPLE.resp[0][1]]);
 return rows}
async function needXLSX(){if(!window.XLSX)await loadScript(/*@@XLSXURL@@*/)}
$('#bTpl').addEventListener('click',async()=>{const t=$('#impMod').value,c=$('#impCo').value,rows=templateRows(t,c);const b=$('#bTpl');b.disabled=true;
 try{await needXLSX();const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=[{wch:16},{wch:78},{wch:42}];for(let i=1;i<rows.length;i++){const a=XLSX.utils.encode_cell({r:i,c:2});ws[a]={t:'s',v:String(rows[i][2]??''),z:'@'}}
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Relatorio');const out=XLSX.write(wb,{bookType:'xlsx',type:'array'});await save(`Planilha modelo ${t} ${CO[c].nome}.xlsx`,new Blob([out]))}catch(e){toast('Não foi possível gerar a planilha.')}b.disabled=false});
$('#bTplCsv').addEventListener('click',()=>{const t=$('#impMod').value,c=$('#impCo').value;save(`Planilha modelo ${t} ${CO[c].nome}.csv`,'﻿'+templateRows(t,c).map(csvLine).join('\r\n'))});
function parseCSV(txt){txt=txt.replace(/^﻿/,'');const first=txt.split(/\r?\n/)[0]||'';const cnt=ch=>first.split(ch).length;const dl=cnt(';')>=cnt(',')&&cnt(';')>=cnt('\t')?';':cnt('\t')>cnt(',')?'\t':',';
 const out=[];let row=[],v='',q=false;for(let i=0;i<txt.length;i++){const ch=txt[i];if(q){if(ch==='"'){if(txt[i+1]==='"'){v+='"';i++}else q=false}else v+=ch}else if(ch==='"')q=true;else if(ch===dl){row.push(v);v=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&txt[i+1]==='\n')i++;row.push(v);out.push(row);row=[];v=''}else v+=ch}
 if(v!==''||row.length){row.push(v);out.push(row)}return out}
function decodeFile(buf){try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{return new TextDecoder('windows-1252').decode(buf)}}
const parseDate=s=>{s=String(s||'').trim();let m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/);if(m){let y=+m[3];if(y<100)y+=2000;return`${y}-${pad2(m[2])}-${pad2(m[1])}`}m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[0]:''};
function chkVal(x,v){const n=norm(v);if(!n)return'';if(['-','–','na','n.a.','n.a','n/a','nao se aplica','nao aplicavel'].includes(n))return'na';
 if(x.o==='Sem erros'){if(['sem erros','sem erro','nao','ok','conforme','c','nenhum'].includes(n))return'ok';if(['com erro','com erros','sim','nc','nao conforme'].includes(n))return'fail'}
 const okS=['ok','sim','conforme','c','integro','integros','integra','integras','realizada','realizado','ajustada','ajustadas','ajustado','ajustados',norm(x.o)];
 const failS=['nao','nao conforme','nc','com erro','nao realizada','danificado','danificados','danificada','danificadas',norm(x.x||'')];
 if(okS.includes(n))return'ok';if(failS.includes(n))return'fail';
 if(/\d/.test(x.o)&&n.replace(/\s/g,'')===norm(x.o).replace(/\s/g,''))return'ok';if(/\d/.test(x.o)&&n.replace(/\s/g,'')===norm(x.o).replace(/[^\d.,]/g,''))return'ok';return null}
function buildFromRows(allRows,nome,dCo,dTipo,src){
 const rows=allRows.map(r=>r.map(c=>c==null?'':String(c))).filter(r=>r.length>=2&&r[0].trim());const map={};let hasHeader=false;
 for(const r of rows){const k=r[0].trim();if(norm(k)==='codigo'){hasHeader=true;continue}map[k]=(r.length>=3?r[2]:r[1]??'').trim()}
 const tk=Object.keys(MODELS).find(k=>norm(k)===norm(map['meta.modelo']).replace(/k$/,'').toUpperCase().toLowerCase())||MKEYS.find(k=>norm(map['meta.modelo']||'').startsWith(norm(k)))||dTipo;
 const ck=['biomed','eletromed'].includes(norm(map['meta.empresa']))?norm(map['meta.empresa']):dCo;
 const r=blank(tk,ck),F=flat(r),items={},warn=[];F.chk.forEach(g=>g.items.forEach((x,i)=>items[g.k+i]=x));
 const eq={};let used=0;
 for(const[k,v]of Object.entries(map)){if(!v)continue;const p=k.split('.');
  if(p[0]==='meta')continue;
  if(p[0]==='id'&&p[1]){r.id_[p[1]]=p[1]==='data'?(parseDate(v)||r.id_.data):v;used++}
  else if(p[0]==='chk'&&items[p[1]]){const c=chkVal(items[p[1]],v);if(c===null)warn.push(`${k}: “${v}” não reconhecido`);else if(c){r.chk[p[1]]=c;used++}}
  else if(p[0]==='obs'&&p[1]){r.obs[p[1]]=v;used++}
  else if(p[0]==='m'&&p[2]){if(!F.tests.find(t=>t.k===p[1]))continue;r.m[p[1]]=r.m[p[1]]||{};r.m[p[1]][p[2]]=v;used++}
  else if(p[0]==='adj'&&p[2]!==undefined){if(!F.adj.find(a=>a.k===p[1]))continue;r.adj[p[1]]=r.adj[p[1]]||{};r.adj[p[1]][p[2]]=v;used++}
  else if(p[0]==='amb'&&p[1]){r.amb[p[1]]=v;used++}
  else if(p[0]==='equip'&&p[2]){eq[p[1]]=eq[p[1]]||{};eq[p[1]][p[2]]=v}
  else if(k==='fim.proxima'){r.fim.proxima=parseDate(v);used++}
  else if(k==='fim.conclusao'){r.fim.conclusao=v;used++}
  else if(p[0]==='sig'&&(p[1]==='exec'||p[1]==='resp')&&(p[2]==='nome'||p[2]==='reg')){r.sig[p[1]][p[2]]=v}}
 if(Object.keys(eq).length||'equip.1.d' in map)r.equip=Object.keys(eq).sort((a,b)=>a-b).map(i=>({d:eq[i].d||'',c:eq[i].c||''})).filter(x=>x.d||x.c);
 if(!map['fim.proxima'])r.fim.proxima=nextDue(r.id_.data);
 for(const k of['exec','resp'])if(r.sig[k].reg)r.sig[k].reg=regFix(r.sig[k].reg);
 if(r.sig.exec.nome&&!r.sig.exec.reg)r.sig.exec.reg=personReg('exec',r.sig.exec.nome)||'';
 if(!used)warn.unshift('Nenhum dado reconhecido na planilha: o rascunho foi criado em branco para preencher no app.');
 r.src={nome,em:Date.now(),...src};return{r,warn,used}}

/* ---------- Leitura das planilhas de campo (Nihon Kohden) ---------- */
const numLike=c=>{if(typeof c==='number')return isFinite(c)?c:null;const t=String(c??'').trim();return/^-?\d+([.,]\d+)?$/.test(t)?Number(t.replace(',','.')):null};
const fmtN=n=>String(Math.round(n*100)/100);
function fromNK(wb,fname,dTipo){
 const grid=ws=>{const cells=Object.keys(ws).filter(k=>k[0]!=='!').map(k=>[XLSX.utils.decode_cell(k),ws[k]]);let mr=0,mc=0;cells.forEach(([a])=>{mr=Math.max(mr,a.r);mc=Math.max(mc,a.c)});mr=Math.min(mr,2000);mc=Math.min(mc,60);
  const raw=Array.from({length:mr+1},()=>Array(mc+1).fill('')),txt=Array.from({length:mr+1},()=>Array(mc+1).fill(''));cells.forEach(([a,c])=>{if(a.r>mr||a.c>mc)return;txt[a.r][a.c]=c.w??String(c.v??'');if(!c.f)raw[a.r][a.c]=c.v??''});return{raw,txt}};
 const sh=wb.SheetNames.map(n=>({n,...grid(wb.Sheets[n])}));
 const all=sh.flatMap(x=>x.txt.flat().map(String)).join('\n');
 let tipo=null;for(const src of [all,fname]){const m=String(src).match(/\b(EEG|MEB)[-\s]?(\d{4})/i);if(m&&MODELS[`${m[1].toUpperCase()}-${m[2]}`]){tipo=`${m[1].toUpperCase()}-${m[2]}`;break}}
 {const pods=sh.map(x=>(x.n.trim().match(/^pod\s*([a-d])$/i)||[])[1]).filter(Boolean).map(c=>'ABCD'.indexOf(c.toUpperCase())+1);if(pods.length)tipo='EEG-1200-'+Math.max(...pods)*64}
 tipo=tipo||dTipo;const F=flat({tipo}),out=[['meta.modelo','',tipo]],have=new Set();
 const put=(k,v)=>{v=String(v??'').trim();if(v&&v!=='-'&&!have.has(k)){have.add(k);out.push([k,'',v])}};
 // Identificação
 for(const x of sh)for(const row of x.txt)for(const c of row){const t=String(c).replace(/\s+/g,' ').trim();if(!t)continue;let m;
  if(m=t.match(/^cliente\s*:\s*(.+)$/i))put('id.cliente',m[1]);
  if(m=t.match(/^(?:cnpj|cpf)[^:]*:\s*(.+)$/i))put('id.doc',m[1]);
  if(m=t.match(/^endere[çc]o\s*:\s*(.+)$/i))put('id.endereco',m[1]);
  if(m=t.match(/^cep\s*:\s*(.+)$/i))put('id.cep',m[1]);
  if(m=t.match(/^equipamento verificado\s*:\s*(.+)$/i))put('id.equipamento',m[1]);
  if(m=t.match(/^marca\s*:\s*(.+)$/i))put('id.marca',m[1]);
  if(m=t.match(/^modelo\s*:\s*(.+?)(?=\s+vers[aã]o|\s+n[°ºo]\.?\s*(de\s*)?s[ée]rie|$)/i))put('id.modelo',m[1]);
  if(m=t.match(/vers[aã]o\s*(?:de\s*)?software\s*:?\s*([^\s:]+(?:\s[^\sN:][^\s:]*)?)/i)){const v=m[1].replace(/^n[°º]$/i,'');if(!/^n[°º]/i.test(v))put('id.software',v)}
  if(m=t.match(/n[°ºo]\.?\s*(?:de\s*)?s[ée]rie\s*:?\s*([A-Z0-9][A-Z0-9-]*)/i))put('id.serie',m[1]);
  if(m=t.match(/reg\.?\s*n[°ºo]?\.?\s*:?\s*(\d[\d\/.-]*)/i))put('id.reg',m[1]);
  if(m=t.match(/data[^:]*:\s*(\d{1,2}\/\d{1,2}\/\d{2,4})/i))put('id.data',m[1])}
 {const m=fname.match(/(?:^|[_\s-])N[-_]?S[_\s-]+([A-Z0-9]+)/i);if(m)put('id.serie',m[1])}
 // Itens de verificação (rótulo numa célula, resposta na próxima preenchida)
 const key=t=>norm(t).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim().replace(/^painel$/,'paineis');
 const items=[];F.chk.forEach(g=>g.items.forEach((x,i)=>items.push({k:g.k+i,n:key(x.l)})));
 const sim=(a,b)=>{const A=a.split(' '),B=new Set(b.split(' '));return A.filter(w=>B.has(w)).length/Math.max(A.length,B.size)};
 const findItem=t=>{const n=key(t);if(n.length<4)return null;return items.find(x=>x.n===n)||items.find(x=>n.length>=10&&(x.n.startsWith(n)||n.startsWith(x.n)))||items.find(x=>x.n.replace(/ /g,'')===n.replace(/ /g,''))||(n.split(' ').length>=3?items.find(x=>sim(n,x.n)>=.75):null)};
 for(const x of sh)for(const row0 of x.raw){const row=row0.map(v=>v instanceof Date?'':String(v));for(let i=0;i<row.length;i++){const t=String(row[i]).trim();if(!t)continue;
   let m;if(m=t.match(/^obs\s*:?\s*(.*)$/i)){const rest=(m[1]||row.slice(i+1).find(v=>String(v).trim())||'').trim();if(/integridade/i.test(x.n)&&rest)put('obs.fis',rest);break}
   if(m=t.match(/^descri[çc][aã]o do erro\s*:?\s*(.*)$/i)){const rest=(m[1]||row.slice(i+1).find(v=>String(v).trim())||'').trim();if(rest)put('obs.op',rest);break}
   const it=findItem(t);if(it){const v=row.slice(i+1).map(v=>String(v).trim()).find(Boolean);if(v)put('chk.'+it.k,v);break}}}
 // Medições por canal (EEG): usa a média (último número da linha)
 const testOf=n=>{const t=norm(n);if(/diferencial/.test(t))return'dif';if(/comum/.test(t))return'cm';if(/imp/.test(t)){const m=t.match(/(\d+)(?:[.,]\d+)?\s*k/);return m?'imp'+(+m[1]):null}if(/noise|ruido/.test(t))return'noise';return null};
 for(const x of sh){const tk=testOf(x.n+' '+(x.txt.flat().find(c=>String(c).trim())||''));const T=tk&&F.tests.find(t=>t.k===tk);if(!T)continue;
  const hi=x.txt.findIndex(r=>r.some(c=>/eletrodo/i.test(String(c))));const mcols=hi<0?[]:x.txt[hi].map((c,i)=>/medida/i.test(String(c))&&!/m[ée]dia/i.test(String(c))?i:-1).filter(i=>i>=0);
  for(const row of x.raw){const ch=String(row.find(c=>String(c).trim())??'').trim().toUpperCase();if(!T.ch.includes(ch))continue;
   let nums=(mcols.length?mcols.map(i=>numLike(row[i])):row.slice(1).map(numLike)).filter(v=>v!==null);if(!mcols.length&&nums.length>1)nums=nums.slice(-1);if(nums.length)put(`m.${T.k}.${ch}`,fmtN(nums.reduce((a,b)=>a+b,0)/nums.length))}}
 // EEG-1200 com JE-120A: abas POD A–D, duas colunas (entrada, medida) por bloco
 const jeOf=t=>{t=norm(t);if(/ruido/.test(t))return'noise';if(/impedancia/.test(t))return'imp';if(/sensibilidade/.test(t))return'sens';if(/constante de tempo/.test(t))return'tc';if(/alta frequencia/.test(t))return'hf';if(/hum/.test(t))return'hum';return null};
 for(const x of sh){const pm=x.n.trim().match(/^pod\s*([a-d])$/i);if(!pm)continue;const P=pm[1].toUpperCase();let blk=null;
  x.txt.forEach((tr,ri)=>{const first=String(tr[0]||'').replace(/\s+/g,' ').trim();if(/^verifica/.test(norm(first))){const b=jeOf(first);blk=b?'je'+b+P:null;return}
   if(!blk||!F.tests.find(t=>t.k===blk))return;const row=x.raw[ri]||[];for(const ci of[0,4]){const ch=String(tr[ci]||'').trim().toUpperCase();if(!/^[A-D]\d{1,2}$/.test(ch))continue;const v=numLike(row[ci+1]);if(v!==null)put(`m.${blk}.${ch}`,fmtN(v))}})}
 if(/^EEG-1200-/.test(tipo)){const o=out.find(r=>r[0]==='id.modelo');if(o&&!/JE/i.test(o[2]))o[2]+=' (JE-120A)'}
 // Ajustes (MEB): blocos identificados pelos títulos
 const adjK=new Set(F.adj.map(a=>a.k));let audN=0;
 for(const x of sh){let blk=/ganho/i.test(x.n)?'gain':null,eleI=0,corI=0;
  for(let ri=0;ri<x.raw.length;ri++){const row=x.raw[ri],tr=x.txt[ri]||[];const first=String(tr.find(c=>String(c).trim())||'').trim(),nf=norm(first);
   if(/ajuste de ganho/.test(nf))blk='gain';else if(/intensidade de estimulo auditivo/.test(nf)){audN++;blk=audN===1?'aud':'aud2'}else if(/estimulacao eletrica|estimulo eletrico/.test(nf)){if(blk!=='ele'){blk='ele';eleI=0}}else if(/corrente de saida/.test(nf)){blk='cor';corI=0}else if(/estimulacao visual/.test(nf))blk='vis';else if(/medidas? (de )?temperatura/.test(nf))blk='temp';else if(/condicoes ambientais/.test(nf))blk=null;
   const nums=row.map(numLike);const firstNum=(from=1)=>{for(let i=from;i<nums.length;i++)if(nums[i]!==null)return nums[i];return null};
   const blkOk=blk&&adjK.has(blk);let m;
   if(blkOk&&blk==='gain'&&(m=nf.match(/^canal\s*(\d+)/))){const v=firstNum();if(v!==null)put(`adj.gain.${+m[1]-1}`,fmtN(v))}
   else if(blkOk&&(blk==='aud'||blk==='aud2')&&/^(estimulo|mascaramento)/.test(nf)){const v=firstNum();if(v!==null)put(`adj.${blk}.${/^mascar/.test(nf)?1:0}`,fmtN(v))}
   else if(blkOk&&blk==='ele'&&/^(somato|estimulo)/.test(nf)){const v=firstNum();if(v!==null)put(`adj.ele.${eleI}`,fmtN(v));eleI++}
   else if(blkOk&&blk==='cor'&&/^somato/.test(nf)){const v=firstNum(2);if(v!==null)put(`adj.cor.${corI}`,fmtN(v));corI++}
   else if(blkOk&&blk==='vis'&&/^lado/.test(nf)){const v=firstNum();if(v!==null)put(`adj.vis.${/esquerdo/.test(nf)?1:0}`,fmtN(v))}
   else if(blkOk&&blk==='temp'&&/\d/.test(nf)&&!/escala/.test(nf)){const v=firstNum();if(v!==null)put('adj.temp.0',fmtN(v))}}}
 // Condições ambientais
 for(const x of sh)for(const tr of x.txt){const first=norm(tr[0]||tr.find(c=>String(c).trim())||'');const v=String(tr.slice(1).find(c=>String(c).trim())||'').trim();if(!v)continue;
  if(/^temperatura ambiente/.test(first))put('amb.temp',/^[\d.,]+$/.test(v)?v.replace('.',',')+' °C':v);
  else if(/^umidade relativa/.test(first))put('amb.umid',/^[\d.,]+$/.test(v)?v+'%':v);
  else if(/^tensao do equipamento/.test(first))put('amb.tensao',/^[\d.,]+$/.test(v)?v+' V':v.replace(/v$/i,' V').replace(/\s+V/,' V'))}
 return out}
async function importFiles(files){const res=[];
 for(const file of files){try{if(file.size>8e6)throw new Error('arquivo grande demais (máximo 8 MB)');const buf=await file.arrayBuffer();let rows,src;if(/\.xlsx?$/i.test(file.name)){await needXLSX();const wb=XLSX.read(buf,{type:'array',cellDates:true});const ws=wb.Sheets[wb.SheetNames[0]];rows=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:''}).map(r=>r.map(c=>c instanceof Date?(d2=>`${pad2(d2.getDate())}/${pad2(d2.getMonth()+1)}/${d2.getFullYear()}`)(new Date(c.getTime()+432e5)):c));if(norm(rows[0]?.[0])!=='codigo')rows=fromNK(wb,file.name,$('#impMod').value);const u=new Uint8Array(buf);let bs='';for(let i=0;i<u.length;i+=32768)bs+=String.fromCharCode.apply(null,u.subarray(i,i+32768));src={b64:btoa(bs)}}else{const text=decodeFile(buf);rows=parseCSV(text);src={texto:text}}const{r,warn,used}=buildFromRows(rows,file.name,$('#impCo').value,$('#impMod').value,src);await saveRep(JSON.parse(JSON.stringify(r)));upsert(r);const v=verdict(r);res.push({ok:1,name:file.name,r,warn,used,v})}catch(err){res.push({ok:0,name:file.name,err:err.message==='auth'?'faça login de novo':err.message})}}
 renderList();dlgFn=null;
 $('#modal').innerHTML=`<div class="modal" role="dialog" aria-modal="true"><div><h3>Importação concluída</h3>${res.map(x=>x.ok?`<div class="ires"><strong>${esc(x.name)}</strong><br>${esc(x.r.tipo)} · ${esc(x.r.id_.cliente||'sem cliente')} · ${x.v.pend?`<span style="color:var(--warn)">faltam ${x.v.pend} itens</span>`:'todos os itens preenchidos'}${x.v.fail?` · <span style="color:var(--bad)">${x.v.fail} fora da tolerância</span>`:''} · <strong>${x.v.pend?'salvo como rascunho':'aguardando assinaturas'}</strong>${x.warn.length?`<br><small style="color:var(--warn)">${x.warn.slice(0,5).map(esc).join('<br>')}${x.warn.length>5?'<br>…':''}</small>`:''}<br><button class="lnk" data-go2="${esc(x.r.id)}">Abrir para revisar e assinar</button></div>`:`<div class="ires"><strong>${esc(x.name)}</strong><br><span style="color:var(--bad)">Não importado: ${esc(x.err)}</span></div>`).join('')}<div class="tools"><button class="btn pri" data-m="no">Fechar</button></div></div></div>`}
$('#impFile').addEventListener('change',e=>{const fs=[...e.target.files];e.target.value='';if(fs.length)importFiles(fs)});
const drop=$('#drop');['dragenter','dragover'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add('on')}));['dragleave','drop'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove('on')}));
drop.addEventListener('drop',e=>{const fs=[...e.dataTransfer.files].filter(x=>/\.(csv|txt|xlsx|xls)$/i.test(x.name));if(fs.length)importFiles(fs);else toast('Envie um arquivo .xlsx ou .csv')});
$('#impMod').innerHTML=modelOpts('EEG-1200');

/* ---------- Exportação ---------- */
/*@@SAVE@@*/
const clean=s=>String(s||'').replace(/[\/\\]/g,'-').replace(/[^\p{L}\p{N} ._-]/gu,'').trim();
const fname=ext=>{const d=(cur.id_.data||today()).replace(/-/g,'');return`${d}CP_Relatório_${clean(cur.id_.reg)||'sem-reg'}_${clean(cur.id_.modelo)||cur.tipo}_NS_${clean(cur.id_.serie)||'sem-serie'}_${clean(cur.id_.cliente).replace(/ +/g,'_')||'cliente'}.${ext}`};
const condTxt=(s,x)=>s==='ok'?okTxt(x):s==='fail'?failTxt(x):s==='na'?'-':'—';
const valTxt=(raw,u)=>{const v=num(raw);if(v===null)return'—';if(v==='na')return'-';return/[a-zA-Zµ]/.test(raw)?raw:`${raw} ${u}`};
$('#bCsv').addEventListener('click',()=>{const rows=templateRows(cur.tipo,cur.id_.empresa).map(r=>[r[0],r[1],'']);const F=flat(cur);
 const get=k=>{const p=k.split('.');if(k==='meta.modelo')return cur.tipo;if(k==='meta.empresa')return cur.id_.empresa;if(p[0]==='id')return p[1]==='data'?brDate(cur.id_.data):cur.id_[p[1]];if(p[0]==='chk'){const g=F.chk.find(g=>p[1].startsWith(g.k)&&g.items[+p[1].slice(g.k.length)]);if(!g)return'';return condTxt(cur.chk[p[1]],g.items[+p[1].slice(g.k.length)]).replace('—','')}if(p[0]==='obs')return cur.obs[p[1]];if(p[0]==='m')return cur.m[p[1]]?.[p[2]];if(p[0]==='adj')return cur.adj[p[1]]?.[p[2]];if(p[0]==='amb')return cur.amb[p[1]];if(p[0]==='equip')return cur.equip[+p[1]-1]?.[p[2]];if(k==='fim.proxima')return brDate(cur.fim.proxima);if(k==='fim.conclusao')return cur.fim.conclusao;if(p[0]==='sig')return cur.sig[p[1]]?.[p[2]];return''};
 rows.slice(1).forEach(r=>r[2]=get(r[0])??'');save(fname('csv'),'﻿'+rows.map(csvLine).join('\r\n'))});
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
async function b64(url){const buf=await(await fetch(url)).arrayBuffer();const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}
let fontCache=null;
$('#bPdf').addEventListener('click',async()=>{
 const b=$('#bPdf');b.disabled=true;b.textContent='Gerando…';
 try{
  if(!window.jspdf){/*@@JSPDF@@*/}
  if(!fontCache)fontCache=await Promise.all(['fonts/LiberationSans-Regular.ttf','fonts/LiberationSans-Bold.ttf','fonts/LiberationSans-Italic.ttf'].map(b64));
  const C=co(cur),M=model(cur),[logo,foot]=await Promise.all([b64(C.logo),b64(C.foot)]);
  const{jsPDF}=window.jspdf,doc=new jsPDF({unit:'mm',format:'a4'});
  doc.addFileToVFS('LS-R.ttf',fontCache[0]);doc.addFont('LS-R.ttf','LS','normal');doc.addFileToVFS('LS-B.ttf',fontCache[1]);doc.addFont('LS-B.ttf','LS','bold');doc.addFileToVFS('LS-I.ttf',fontCache[2]);doc.addFont('LS-I.ttf','LS','italic');
  /* ABNT NBR 14724/10719: A4, margens 3 cm (sup./esq.) e 2 cm (inf./dir.), Arial 12, entrelinha 1,5, seções numeradas (NBR 6024) */
  const reg=cur.id_.reg||'',L=30,R=190,CW=160,lh=CW*C.lr,fh=CW*C.fr,fy=297-8-fh,TOP=Math.max(30,8+lh+14),LIM=fy-6,BLUE=[11,79,138],LB=[234,242,250],LH=6.4,INK=[20,20,20];
  let y=TOP;const ensure=h=>{if(y+h>LIM){doc.addPage();y=TOP}};
  const font=(st,sz,c=INK)=>{doc.setFont('LS',st);doc.setFontSize(sz);doc.setTextColor(...c)};
  const jline=(ln,x,yy,w,last)=>{const ws=ln.split(' ').filter(Boolean);if(last||ws.length<2){doc.text(ws.join(' '),x,yy);return}const tw=ws.reduce((a,s)=>a+doc.getTextWidth(s),0),g=(w-tw)/(ws.length-1);let cx=x;ws.forEach(s=>{doc.text(s,cx,yy);cx+=doc.getTextWidth(s)+g})};
  const para=(t,opt={})=>{font(opt.st||'normal',opt.sz||12);const ind=opt.noIndent?0:12.5;const first=doc.splitTextToSize(t,CW-ind)[0]||'';const rest=t.slice(first.length).trim();const lines=[first,...(rest?doc.splitTextToSize(rest,CW):[])];
   lines.forEach((ln,i)=>{ensure(LH);jline(ln,L+(i?0:ind),y,CW-(i?0:ind),i===lines.length-1);y+=LH});y+=2};
  const h1=(n,t,need=30)=>{ensure(need);y+=LH*.6;font('bold',12,BLUE);doc.text(`${n} ${t.toUpperCase()}`,L,y);y+=LH*1.1};
  const h2=(n,t,need=30)=>{ensure(need);font('normal',12,BLUE);const ls=doc.splitTextToSize(`${n} ${t.toUpperCase()}`,CW);ls.forEach((l,i)=>{if(i)y+=LH*.8;doc.text(l,L,y)});y+=LH*1.0};
  const after=(nota)=>{y=doc.lastAutoTable.finalY+4.5;if(nota){font('normal',10);const ls=doc.splitTextToSize(nota,CW);doc.text(ls,L,y);y+=ls.length*4.5}y+=LH*1.1};
  const base={margin:{left:L,right:210-R,top:TOP,bottom:297-LIM},styles:{font:'LS',fontSize:10,textColor:INK,cellPadding:1.3,lineColor:[70,70,70],lineWidth:.2},headStyles:{fillColor:BLUE,textColor:255,fontStyle:'bold'}};
  const quadro=(head,body,o={})=>{const full=14+body.length*6.4;ensure(full<LIM-TOP?full:8+7+3*6.5);doc.autoTable({...base,theme:'grid',startY:y,head:[head],body,...o});after(o.nota)};
  const tabela=(head,body,o={})=>{doc.autoTable({...base,theme:'plain',startY:y,head:[head],body,styles:{...base.styles,halign:'center',cellPadding:.75,lineWidth:0},headStyles:{...base.headStyles,halign:'center',valign:'middle',fontSize:9.5},alternateRowStyles:{fillColor:LB},
    didParseCell:d=>{if(d.section==='body'&&(d.cell.raw==='Anormal'||(o.bad&&o.bad[d.row.index]&&d.column.index===d.table.columns.length-1))){d.cell.styles.textColor=[193,18,31];d.cell.styles.fontStyle='bold'}},...o});const t=doc.lastAutoTable;doc.setDrawColor(...BLUE);doc.setLineWidth(.5);doc.line(L,t.finalY,R,t.finalY);after(o.nota?'Nota: '+o.nota:'')};
  const rowsH=n=>12+n*4.9+16;
  const chkQuadro=g=>{const body=[];g.items.forEach((x,i)=>{if(g.k==='fis'&&i===g.obsAt)body.push([{content:'OBS: '+(cur.obs.fis||''),colSpan:2}]);body.push([`${String.fromCharCode(97+i)}) ${x.l}`,condTxt(cur.chk[g.k+i],x)]);if(g.k==='op'&&i===0)body.push([{content:'Descrição do erro: '+(cur.obs.op||''),colSpan:2,styles:{cellPadding:{left:7,top:1.3,bottom:1.3}}}])});
   quadro(['Item verificado','Condição'],body,{columnStyles:{1:{cellWidth:38,halign:'center',fontStyle:'bold'}},headStyles:{...base.headStyles,halign:'left'},didParseCell:d=>{if(d.section==='head'&&d.column.index===1)d.cell.styles.halign='center';if(d.section==='body'&&d.column.index===1&&['Não conforme','Não','Com erro','Não realizada'].includes(d.cell.raw))d.cell.styles.textColor=[193,18,31]}})};
  const chRows=t=>{const e=evalTest(t,cur);return t.ch.map(c=>{const r=[c];if(t.ptol)r.push(t.ptol(c));const raw=cur.m[t.k]?.[c];r.push(e.out[c]==='na'?'-':raw||'');r.push(e.out[c]==='ok'?'Normal':e.out[c]==='fail'?'Anormal':e.out[c]==='na'?'-':'—');return r})};
  const chanTable=t=>{if(!t.two)return tabela(t.cols,chRows(t),{nota:t.nota});const rs=chRows(t),h=Math.ceil(rs.length/2),body=rs.slice(0,h).map((r,i)=>[...r,...(rs[i+h]||['','','',''])]);tabela([...t.cols,...t.cols],body,{nota:t.nota,styles:{...base.styles,halign:'center',cellPadding:.55,lineWidth:0,fontSize:8.5},headStyles:{...base.headStyles,halign:'center',valign:'middle',fontSize:8},columnStyles:{0:{fontStyle:'bold'},4:{fontStyle:'bold'}},didDrawCell:d=>{if(d.section==='body'&&d.column.index===4){doc.setDrawColor(...BLUE);doc.setLineWidth(.3);doc.line(d.cell.x,d.cell.y,d.cell.x,d.cell.y+d.cell.height)}}})};
  const adjTable=a=>{const e=evalAdj(a,cur);tabela(a.cols,a.rows.map((row,i)=>[row.l,...(row.vr?[row.vr]:[]),row.std,valTxt(cur.adj[a.k]?.[i],row.u)]),{bad:e.out.map(s=>s==='fail'),nota:a.note+(a.obs&&cur.obs[a.k]?' OBS: '+cur.obs[a.k]:''),columnStyles:{0:{fontStyle:'bold'}}})};
  // Título
  font('bold',12);{const tt=`RELATÓRIO DE VERIFICAÇÃO/CALIBRAÇÃO DO ${(cur.id_.modelo||M.modelo).toUpperCase()}`,tw=doc.getTextWidth(tt);doc.text(tt,L+CW/2,y,{align:'center'});doc.setDrawColor(...BLUE);doc.setLineWidth(.4);doc.line(L+CW/2-tw/2,y+1.2,L+CW/2+tw/2,y+1.2)}y+=LH;
  font('normal',12);doc.text(`Reg. Nº ${reg}`,L+CW/2,y,{align:'center'});y+=LH*1.6;
  // 1 Identificação
  const docLab=/^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/.test((cur.id_.doc||'').trim())?'CPF':'CNPJ';
  h1('1','Identificação');
  const kv=(items)=>{ensure(LH);let x=L;const gap=8;items.forEach(([l,v,w],i)=>{const lab=l+': ';font('bold',11);const lw=doc.getTextWidth(lab);doc.text(lab,x,y);font('normal',11);const val=String(v||'—');
    if(items.length===1){const ls=doc.splitTextToSize(val,CW-lw);doc.text(ls[0],x+lw,y);for(let j=1;j<ls.length;j++){y+=LH*.85;ensure(LH);doc.text(ls[j],L,y)}}else{doc.text(doc.splitTextToSize(val,w-lw-gap)[0]||'',x+lw,y);x+=w}});y+=LH};
  kv([['Cliente',cur.id_.cliente]]);kv([[docLab,cur.id_.doc,95],['CEP',cur.id_.cep,65]]);kv([['Endereço',cur.id_.endereco]]);
  y+=2;kv([['Equipamento verificado',cur.id_.equipamento,95],['Marca',cur.id_.marca,65]]);
  kv([['Modelo',cur.id_.modelo,50],['Versão software',cur.id_.software,55],['Nº de série',cur.id_.serie,55]]);kv([['Data da verificação',brDate(cur.id_.data)]]);
  y+=LH*.8;
  // Seções do modelo
  let n=1;
  for(const s of M.secs){n++;
   if(s.c){h1(n,s.c.t,Math.min(40+s.c.items.length*6.4,LIM-TOP));chkQuadro(s.c)}
   else if(s.t){const t=EEGT[s.t];doc.addPage();y=TOP;h1(n,t.h);chanTable(t)}
   else if(s.a){ensure(22+s.a.rows.length*5.2+14+LH*2);h1(n,s.a.t,0);adjTable(s.a)}
   else if(s.g){if(s.page){doc.addPage();y=TOP}h1(n,s.g,40);s.ch.forEach((c,j)=>{const nn=`${n}.${j+1}`;
     if(c.c){h2(nn,c.c.t,Math.min(36+c.c.items.length*6.4,LIM-TOP));chkQuadro(c.c)}
     else if(c.t){const t=EEGT[c.t];ensure(rowsH(t.two?Math.ceil(t.ch.length/2)*.9:t.ch.length)+LH*(t.method?4:1.4));h2(nn,t.h,0);if(t.method)para('Método: '+t.method);chanTable(t)}
     else if(c.a){ensure(22+c.a.rows.length*5.2+14);h2(nn,c.a.t,0);adjTable(c.a)}})}}
  if(AMB.some(([k])=>cur.amb[k])){n++;h1(n,'Condições ambientais',50);quadro(['Grandeza','Valor'],AMB.map(([k,l])=>[l,cur.amb[k]||'']),{columnStyles:{1:{halign:'center',fontStyle:'bold',cellWidth:50}},didParseCell:d=>{if(d.section==='head'&&d.column.index===1)d.cell.styles.halign='center'}})}
  const eqs=cur.equip.filter(x=>x.d||x.c);if(eqs.length){n++;h1(n,'Padrões utilizados',Math.min(26+eqs.length*9,LIM-TOP));quadro(['Padrão','Certificado de calibração Nº'],eqs.map(x=>[x.d||'',x.c||'']),{columnStyles:{1:{cellWidth:48,halign:'center'}},didParseCell:d=>{if(d.section==='head'&&d.column.index===1)d.cell.styles.halign='center'}})}
  n++;h1(n,'Conclusão',50);if(cur.fim.conclusao&&cur.fim.conclusao.trim())para(cur.fim.conclusao.trim());
  ensure(24);doc.setFillColor(...LB);doc.setDrawColor(...BLUE);doc.setLineWidth(.4);doc.rect(L,y-1,CW,20,'FD');font('italic',12,BLUE);doc.text(['Data recomendada para nova verificação/calibração no equipamento:',extenso(cur.fim.proxima)],L+CW/2,y+6,{align:'center',lineHeightFactor:1.5});y+=20+LH*1.4;
  n++;h1(n,'Informações gerais',62);
  quadro(['Campo','Informação'],[['Empresa responsável',C.razao],['CNPJ',C.cnpj],['Endereço',C.end1+' – '+C.end2]],{columnStyles:{0:{cellWidth:48,fontStyle:'bold'}}});
  ensure(70);font('normal',12);doc.text(`Rio de Janeiro, ${extenso(cur.id_.data)}.`,R,y,{align:'right'});y+=40;
  [['exec',L,'Técnico executor'],['resp',L+90,'Responsável técnico']].forEach(([k,x,role])=>{const s=cur.sig[k]||{};
   if(typeof s.img==='string'&&s.img.startsWith('data:image/png'))doc.addImage(s.img,'PNG',x+5,y-21,60,18);
   doc.setDrawColor(30);doc.setLineWidth(.3);doc.line(x,y,x+70,y);font('normal',10);doc.text(s.nome||'',x+35,y+4.8,{align:'center'});doc.text(regFix(s.reg),x+35,y+9.3,{align:'center'});font('bold',10);doc.text(role,x+35,y+13.8,{align:'center'});
   if(s.at){font('normal',7.5,[90,90,90]);doc.text(`Assinado eletronicamente em ${stampTxt(s.at)}`,x+35,y+18,{align:'center'})}});
  const np=doc.getNumberOfPages();for(let i=1;i<=np;i++){doc.setPage(i);doc.addImage(logo,'JPEG',L,8,CW,lh);
   doc.setDrawColor(...BLUE);doc.setLineWidth(.6);doc.line(L,8+lh+1.5,R,8+lh+1.5);font('normal',9,BLUE);doc.text(`Reg. Nº ${reg}`,L,8+lh+6);doc.text(`Página ${i} de ${np}`,R,8+lh+6,{align:'right'});doc.text(cur.status==='concluido'?`Concluído em ${stampTxt(cur.concluidoEm||cur.updatedAt||Date.now())}`:`Rascunho · gerado em ${stampTxt(Date.now())}`,L+CW/2,8+lh+6,{align:'center'});
   doc.addImage(foot,'JPEG',L,fy,CW,fh)}
  await save(fname('pdf'),doc.output('blob'))
 }catch(err){console.error(err);toast('Não foi possível gerar o PDF.')}
 b.disabled=false;b.textContent='Baixar PDF'});

renderList();initStore();
}
