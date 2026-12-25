"""Gera o aula.pdf de uma aula a partir do aula.json.
Uso: python3 ferramentas/gerar_pdf.py enem/matematica/mmc-e-mdc
Precisa de: pip install playwright && playwright install chromium, e das fontes Inter e Poppins instaladas.
A ordem das páginas vem do campo "pdf" do aula.json. Se algo passar do pé da página, o script para e avisa."""
import base64,json,re,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parent.parent;F=R/'ferramentas/pdf';ABC='ABCDE'
def linhas(n):return '<div class="linhas">'+'<i></i>'*n+'</div>'
def alts(a):
    if a==['Certo','Errado']:return '<p class="ce">( ) Certo &nbsp;&nbsp; ( ) Errado &nbsp;&nbsp; ( ) Em branco</p>'
    return '<ol class="alts">'+''.join(f'<li><b>{ABC[i]}</b>{t}</li>' for i,t in enumerate(a))+'</ol>'
def origem(q):
    o=q['origem'];return ('Item autoral no formato da Quadrix: certo ou errado. Não é item oficial.' if o.get('estilo')=='Quadrix' else 'Treino autoral estilo Cebraspe. Não é questão oficial.' if o.get('estilo')=='Cebraspe' or len(q['alternativas'])==2 else 'Treino autoral, criado para o Afinco.') if o['tipo']=='autoral' else ('Reescrita com nossas palavras. Original: ' if o.get('reescrita') else '')+f"{o['exame']} {o['ano']}"+(f", {o['dia']}º dia" if o.get('dia') else '')+(f", caderno {o['caderno']}" if o.get('caderno') else '')+(f", {'item' if len(q['alternativas'])==2 else 'questão'} {o['numero']}" if o.get('numero') else '')+'.'+(f" Gabarito conferido por {o['conferido_por']}." if o.get('conferido_por') else '')+(' '+o['aviso'] if o.get('aviso') else '')
def num(i,e):return e.replace('<p>',f'<p><b>{i}.</b> ',1) if e.startswith('<p>') else f'<p><b>{i}.</b> {e}</p>'
def sec(t,h,c=''):return f'<section class="{c}"><h2>{t}</h2>{h}</section>'
def main(cam):
    d=R/'conteudo'/cam;A=json.loads((d/'aula.json').read_text());cc=A['trilha']=='concursos';I=json.loads((R/'conteudo'/A['trilha']/A.get('concurso','')/'indice.json').read_text());m=next(x for x in I['materias'] if x['id']==A['materia']);mat=next((t.get('grupo') for t in m['topicos'] if t['id']==A['topico']),None) or m['nome'];pm=A['trilha']=='pmdf';cor='#1D2B45' if pm else I['areas'][m['id'] if cc else m['area']]
    T={s['tipo']:s for s in A['secoes'] if s['tipo']!='texto'};P={s['id']:s for s in A['secoes']};logo='data:image/png;base64,'+base64.b64encode((R/(f"app/icones/concursos-v3-192.png" if cc else f"app/icones/logo-{A['trilha']}.png")).read_bytes()).decode()
    aq,tr,of=T['aquecimento']['itens'],T['treino']['questoes'],P.get('oficial')
    def bloco(b):
        n,_,v=b.partition(':')
        if n=='capa':return f'<header class="capa">{(F/f"simbolo-{A['trilha']}.svg").read_text()}<div><p class="mat">{mat}</p><h1>{A["titulo"]}</h1><p>{A["objetivo"]}</p></div></header><p class="ficha"><span>Tempo: {A["minutos"]} min</span><span>Nome: <u></u></span><span>Data: <u></u></span></p>'
        if n=='notas':return sec('Suas anotações',linhas(int(v)) if v!='auto' else linhas(0),'auto' if v=='auto' else '')
        if n=='rascunho':return sec('Rascunho',f'<div class="rasc" style="height:{int(v)}mm"></div>')
        if n=='comentario':return sec('Item comentado, passo a passo' if cc else 'Questão comentada, passo a passo',of['passos'])+sec('Onde mora a pegadinha' if cc else 'Por que as outras estão erradas',of['erradas'])
        if n=='comentario2':o2=P['oficial2'];return sec('Item oficial comentado, passo a passo' if cc else 'Segunda questão comentada',o2['passos'])+sec('Onde mora a pegadinha' if cc else 'Por que as outras estão erradas',o2['erradas'])
        if n=='respostas':return sec('Respostas do treino',''.join(f'<p class="resp"><b>{i}. {("C" if q["certa"]=="A" else "E") if cc else q["certa"]}</b> {q["resolucao"]}</p>' for i,q in enumerate(tr,1))+'<p class="resp"><b>Aquecimento.</b> '+' '.join(f'{i}) {x["resposta"]}{"" if x["resposta"].endswith(".") else "."}' for i,x in enumerate(aq,1))+'</p>')
        if n=='revisoes':return sec('Revisões, nas datas que o aplicativo marcar','<table class="rev"><tr>'+''.join(f'<td><b>Revisão {x}</b><br>Data: ____/____<br>Acertei ____ de ____</td>' for x in (1,2,3,4))+'</tr></table>')
        if n=='fontes':return sec('Fontes',''.join(f'<p><b>{f["rotulo"]}:</b> {f["texto"]}. <a href="{f["url"]}">{f["url"].split("//",1)[1]}</a></p>' for f in A['fontes'])+('<p><b>Imagens:</b> '+' '.join(f'<a href="{i["fonte"]}">{i["titulo"]}</a>, {i["autor"]}, {i["licenca"]}.' for i in A['imagens'])+' Arquivos do Wikimedia Commons, adaptados para caber na página.</p>' if A['imagens'] else '')+f'<p>{A["nota"]} O Afinco é independente, sem vínculo com {'a Secretaria de Educação do DF nem com o Instituto Quadrix' if cc else 'o Inep nem com a PMDF'}.</p>','fontes')
        s=P[n];t=s['tipo']
        if t=='texto':return sec(s['titulo'],s['html'])
        if t=='aquecimento':return sec(s['titulo'],''.join(f'<p class="perg">{i}. {x["pergunta"]}</p>{linhas(1)}' for i,x in enumerate(aq,1)),'box')
        if t=='video' and s['video'].get('tipo')=='busca':return f'<section class="video"><div><b>Vídeo do tema</b><br>No YouTube, busque: {s["video"]["busca"]}.</div><a href="{s["video"]["url"]}">Buscar vídeo do tema</a></section>'
        if t=='video':w=s['video'];return f'<section class="video"><div><b>{s["titulo"]}</b><br>{w["titulo"]}{"" if w["titulo"][-1] in ".!?" else "."} Canal {w["canal"]}{", "+w["duracao"] if w["duracao"] else ""}</div><a href="{w["url"]}">{w["url"].split("www.")[-1]}</a></section>'
        if t=='escrita':return sec(s['titulo'],'<p>Responda sem olhar. Só depois volte e corrija com outra cor.</p>'+''.join(f'<p class="perg">{i}. {q}</p>{linhas(int(v or 4))}' for i,q in enumerate(s['perguntas'],1)))
        if t=='oficial':q=s['questao'];return sec(s['titulo'],f'<p>Tente sem ajuda antes de virar a página. Marque até 5 minutos.</p><div class="oficial">{q["enunciado"]}{alts(q["alternativas"])}<p class="fonte">{origem(q)}</p></div>')
        if t=='treino':
            x,_,y=v.partition('-');x,y=int(x or 1),int(y or len(tr))  # "treino:1-4" imprime só da 1 à 4
            return sec(s['titulo'] if x==1 else 'Treino, continuação',''.join(f'<div class="q">{num(i,q["enunciado"])}{alts(q["alternativas"])}<p class="fonte">{origem(q)}</p></div>' for i,q in enumerate(tr,1) if x<=i<=y))
        if t=='resumo':return sec('Resumo para recortar e colar no caderno','<ul>'+''.join(f'<li>{x}</li>' for x in s['itens'])+'</ul>','box')
    n=len(A['pdf']);H=f'<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Afinco: {A["titulo"]}</title><style>:root{{--c:{cor}}}{(F/"estilo.css").read_text()}</style>'+f'<body class="{"pm" if pm else ""}">'+''.join(f'<div class="pg"><div class="aba"></div>{"".join(bloco(b) for b in pg)}<footer><img src="{logo}" alt=""><span>Afinco. {mat}: {A["titulo"]}</span><span class="np">Página {i} de {n}</span></footer></div>' for i,pg in enumerate(A['pdf'],1))
    H=re.sub(r'src="img/([^"]+)"',lambda x:f'src="data:image/{"png" if x[1].endswith("png") else "jpeg"};base64,{base64.b64encode((d/"img"/x[1]).read_bytes()).decode()}"',H).replace(' loading="lazy"','')
    with sync_playwright() as pw:
        b=pw.chromium.launch();g=b.new_page();g.set_content(H);g.wait_for_timeout(500)
        # "notas:auto" preenche o que sobrar da página com linhas. Se couber menos de 3, some
        g.evaluate("document.querySelectorAll('.auto').forEach(a=>{const l=a.querySelector('.linhas'),f=a.closest('.pg').querySelector('footer').getBoundingClientRect().top-30;while(a.getBoundingClientRect().bottom+30<f)l.append(document.createElement('i'));if(l.children.length<3)a.remove()})")
        sobra=g.evaluate("[...document.querySelectorAll('.pg')].map(p=>Math.round((p.querySelector('footer').getBoundingClientRect().top-Math.max(...[...p.querySelectorAll('section')].map(s=>s.getBoundingClientRect().bottom)))/3.78))")
        print('Espaço livre por página, em mm:',sobra)
        print('Altura usada e útil, em mm:',g.evaluate("[...document.querySelectorAll('.pg')].map(p=>{const s=[...p.querySelectorAll('section,header,p.ficha')],t=Math.min(...s.map(x=>x.getBoundingClientRect().top));return[Math.round((Math.max(...s.map(x=>x.getBoundingClientRect().bottom))-t)/3.78),Math.round((p.querySelector('footer').getBoundingClientRect().top-t)/3.78)]})"))
        if min(sobra)<0:sys.exit('Página '+str(sobra.index(min(sobra))+1)+' não coube. Mude o campo "pdf" do aula.json.')
        g.pdf(path=str(d/'aula.pdf'),prefer_css_page_size=True,print_background=True)
    print('Pronto:',d/'aula.pdf')
if __name__=='__main__':main(sys.argv[1].strip('/'))
