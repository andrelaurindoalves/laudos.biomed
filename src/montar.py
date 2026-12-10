# Monta o index.html do site a partir das partes em src/.
# Uso: python3 src/montar.py  (gera ../index.html)
import re
CSS='''<style>
.imp{position:relative;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:14px 24px;padding:18px;border:1px solid var(--line);border-radius:12px;background:var(--soft);margin-bottom:20px}
.imp h2{font-size:20px;margin-bottom:4px}.imp p{margin:0;font-size:14px;color:var(--mut)}
.impc{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}
.fl{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--mut)}
select{min-height:44px;padding:0 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink);font-size:16px}
.drop{position:relative;grid-column:1/-1;display:flex;align-items:center;justify-content:center;min-height:84px;border:2px dashed var(--pr);border-radius:10px;background:var(--bg);color:var(--pr);text-align:center;padding:12px;cursor:pointer;font-size:15px}
.drop.on{background:color-mix(in srgb,var(--pr) 12%,var(--bg))}
.drop input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
.drop:focus-within{outline:3px solid var(--pr);outline-offset:2px}
@media(max-width:760px){.imp{grid-template-columns:minmax(0,1fr)}}
.co.sm{margin:14px 0}.co.sm button{align-items:center;justify-content:center;min-height:64px}
.modal>div{max-height:90vh;overflow:auto}.modal .fl{margin-top:8px}.modal select{width:100%}
.lnk{border:0;background:none;color:var(--pr);font-weight:600;padding:4px 0;min-height:32px;text-decoration:underline;cursor:pointer;font-size:14px}
.ires{padding:10px 0;border-bottom:1px solid var(--line);font-size:14px}
.srcf{font-size:14px;padding:8px 12px;background:var(--soft);border-radius:8px;margin:0 0 14px}
.fields select{width:100%}
.adj{margin-bottom:22px}.adj h3{font-size:18px;margin-bottom:10px}
.grid.ag{grid-template-columns:repeat(auto-fill,minmax(190px,1fr))}
.cell .std{font-size:13px;color:var(--mut)}
.uin{display:flex;align-items:center;gap:6px}.uin span{font-size:14px;color:var(--mut);white-space:nowrap}
.cell.na{border-left-color:var(--mut)}.cell.na em{color:var(--mut)}
.ag .cell label{flex-wrap:wrap}.ag .cell label small{white-space:normal}
.rob{padding:12px 16px;border-radius:10px;background:var(--warnb);color:var(--warn);font-weight:600;margin:0 0 20px}
.bkw{color:var(--warn)}
.papel-adm .imp,.papel-adm #bNew,.papel-adm [data-a=dup]{display:none!important}
.login .logos img{height:56px!important;max-width:85%!important}
.who button.alerta{background:#fff;color:var(--prd);font-weight:700}
</style>
'''
IMP='''  <section class="imp" aria-label="Importar planilha">
    <div><h2>Importar planilha (Excel ou CSV)</h2><p>Envie a planilha preenchida: o relatório é montado sozinho e fica aguardando as assinaturas. O arquivo fica guardado junto com o relatório.</p></div>
    <div class="impc"><label class="fl">Modelo<select id="impMod"></select></label><label class="fl">Empresa<select id="impCo"><option value="biomed">Biomed</option><option value="eletromed">Eletromed</option></select></label><button class="btn" id="bTpl">Planilha modelo (Excel)</button><button class="btn gh" id="bTplCsv">Modelo em CSV</button></div>
    <label class="drop" id="drop"><input type="file" id="impFile" accept=".xlsx,.xls,.csv,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" multiple><span><strong>Arraste a planilha (.xlsx ou .csv) aqui</strong> ou toque para escolher</span></label>
  </section>
'''
def build(shell_path,store,savef,jspdf,out,extra=None,xlsx=''):
    h=open(shell_path).read()
    a=h.index('<script>\n{');z=h.index('</script>',a)
    pre,post=h[:a],h[z:]
    pre=pre.replace('</head>',CSS+'</head>',1)
    pre=pre.replace('  <div class="stats" id="stats"></div>\n','  <div class="stats" id="stats"></div>\n'+IMP,1)
    pre=pre.replace('<h1>Calibração EEG-1200</h1>','<h1>Relatórios de calibração</h1>').replace('Relatório de verificação e calibração · Biomed e Eletromed','EEG e MEB · Biomed e Eletromed')
    pre=pre.replace('placeholder="Buscar por cliente, Reg. Nº, nº de série ou técnico"','placeholder="Buscar por cliente, Reg. Nº, modelo, nº de série ou técnico"')
    pre=pre.replace('.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px}','.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px}')
    pre=pre.replace('<button class="btn" id="bCsv">','<button class="btn" id="bDraft">Salvar rascunho</button>\n  <button class="btn" id="bCsv">',1)
    pre=pre.replace('<img src="assets/biomed-logo.jpg" alt="Biomed"><img src="assets/eletromed-logo.jpg" alt="Eletromed"></div>','<img src="assets/biomed-login.png" alt="Biomed"></div>',1)
    if extra: pre=extra(pre)
    js=core.replace('/*@@STORE@@*/',open(store).read()).replace('/*@@SAVE@@*/',open(savef).read()).replace('/*@@JSPDF@@*/',jspdf).replace('/*@@XLSXURL@@*/',xlsx)
    open(out,'w').write(pre+'<script>\n'+js+'\n'+post)
def claude_extra(p):
    p=re.sub(r'<meta name="claude:search" content="[^"]*">','<meta name="claude:search" content="Aplicativo para preencher relatórios de verificação e calibração de eletroencefalógrafos (EEG-1200, EEG-9100, EEG-9200) e eletroneuromiógrafos (MEB-9600, 9400, 9200, 9100, 2300) em nome de uma de duas empresas, com logotipo e rodapé de cada uma. O técnico escolhe o modelo, marca os testes, digita medições por canal e ajustes de estimulação, ou importa uma planilha CSV que monta o relatório sozinho, e depois colhe as assinaturas eletrônicas e baixa o laudo em PDF no padrão ABNT. Parecido com um sistema de laudos de engenharia clínica.">',p)
    p=p.replace('<title>Calibração EEG-1200</title>','<title>Calibração EEG-1200</title>')
    return p

import os
AQUI=os.path.dirname(os.path.abspath(__file__))
os.chdir(AQUI)
core=open('core.js').read()
def gh_extra(p):
    p=p.replace('<title>Laudos EEG-1200 · Biomed e Eletromed</title>','<title>Laudos · Biomed e Eletromed</title>').replace('<h2>Laudos EEG-1200</h2>','<h2>Relatórios de calibração</h2>')
    p=p.replace('</head>','<script src="config.js"></script>\n<script src="vendor/supabase.js"></script>\n</head>',1)
    return p.replace('</head>','<style>.bnote{font-size:14px;color:var(--mut);margin:0 0 12px}label.btn{display:inline-flex;align-items:center;cursor:pointer}#bMig{margin:0 0 14px}</style>\n</head>',1)
build('shell_server.html','store_hybrid.js','save_server.js',"await loadScript('vendor/jspdf.umd.min.js');await loadScript('vendor/jspdf.plugin.autotable.min.js')",'../index.html',gh_extra,"'vendor/xlsx.full.min.js'")
