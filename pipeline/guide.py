"""Build a linked, small-screen PDF from actual browser frames, using only the atlas fonts."""
import argparse
import io
import json
import os
from datetime import datetime, timezone
from urllib.parse import quote, urlparse

from fontTools.ttLib import TTFont as Woff
from fontTools.varLib.instancer import instantiateVariableFont
from pypdf import PdfReader
from reportlab import rl_config
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics as fonts
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

from guide_frames import BOOK, OUT
from qa import ROOT, WEB, signature

# The reference collection remains fixed even when newer experiments exist.
TREE = 'https://github.com/chekos/baja-california-3d/tree/63c442dca01d55edee0765ec6dd89038f1b51df3/'
BASE = TREE.replace('/tree/', '/blob/')
OSM = 'https://www.openstreetmap.org/'
W, H, M = 390, 806, 19
BODY = W-2*M
PAPER, INK, SAGE, WASH = '#FAF7EF', '#153A33', '#4C6256', '#E7EBDF'
RUST, LINE, WHITE = '#9D341F', '#D3D7C9', '#FFFDF6'
SERIF, NORMAL, BOLD, MONO = 'Fraunces', 'Manrope', 'ManropeBold', 'PlexMono'
rl_config.useA85 = False


def register_fonts():
    for key, family, weight in [(SERIF,'fraunces',530),(NORMAL,'manrope',500),(BOLD,'manrope',775),
                                 (MONO,'ibm-plex-mono',None)]:
        group = '@fontsource-variable' if weight else '@fontsource'
        suffix = 'wght' if weight else '400'
        file = ROOT / f'node_modules/{group}/{family}/files/{family}-latin-{suffix}-normal.woff2'
        font = Woff(file, recalcTimestamp=False)
        if weight:
            font = instantiateVariableFont(font, {'wght': weight}, inplace=True)
        font.flavor = None
        # Distinguish the two embedded Manrope subsets even in readers that cache by PostScript name.
        font['name'].setName(key, 6, 3, 1, 0x409)
        ttf = io.BytesIO()
        font.save(ttf)
        ttf.seek(0)
        fonts.registerFont(TTFont(key,ttf))


def width(words, face, size):
    return fonts.stringWidth(words, face, size)


def lines(text, face, size, span):
    out = ['']
    for word in text.split():
        candidate = (out[-1] + ' ' + word).strip()
        if width(candidate,face,size) > span:
            out.append(word)
        else:
            out[-1] = candidate
    if len(out)>1 and len(out[-1])<7 and len(out[-2].split())>1:
        lead,last=out[-2].rsplit(' ',1)
        joined = last+' '+out[-1]
        if width(joined,face,size) <= span:
            out[-2:] = [lead, joined]
    return out


def evidence(s):
    return s.get('evidence') or {
        'casa-de-la-cultura': 'La fachada de ladrillo, el pórtico y la escalinata siguen las fotografías de referencia. La altura y el arbolado son aproximados.',
        'torre-agua-caliente': 'El arco y los balcones siguen la referencia fotográfica. La altura del cuerpo de la torre y el remate son aproximaciones.',
        'estadio-caliente': 'Las tribunas, la cubierta y las dimensiones generales son aproximadas. La vista describe la forma del recinto. Consulta la fotografía para comparar las gradas.'
    }[s['id']]


def references(s):
    refs = [u for u in s['sources'] if urlparse(u).hostname not in {
        'www.openstreetmap.org','openstreetmap.org','creativecommons.org','github.com'}]
    photos = [u for u in refs if urlparse(u).hostname=='commons.wikimedia.org']
    if s['id']=='cecut':
        return [('Plano',refs[0]),('Informe',refs[1]),('Domo',photos[0]),('El Cubo',photos[2])]
    if s['id']=='las-torres':
        return [('Torre 1',refs[0]),('Torre 2',refs[1]),('Foto',photos[0])]
    if s['id']=='museo' and any('vendimias' in u.lower() for u in refs):
        return [('Museo',refs[0]),('Acceso en 2018',next(u for u in refs if 'vendimias' in u.lower()))]
    if refs[0] in photos and len(photos)>1:
        return [('Fotografía 1',photos[0]),('Fotografía 2',photos[1])]
    if photos:
        return [('Referencia',next(u for u in refs if u not in photos)),('Fotografía',photos[0])]
    return [('Referencia '+str(i+1),u) for i,u in enumerate(refs[:2])]


class Guide:
    def __init__(self, catalog, images, target):
        self.data, self.images = catalog,images
        self.pages = 2 + sum(1+len(a['stops']) for a in catalog)
        self.page = 0
        self.num = 0
        self.file = target
        self.urls = set()
        self.destinations = []
        self.toc = []
        self.map_links = 0
        checked = datetime.fromisoformat(max(a['checked'] for a in catalog)).replace(tzinfo=timezone.utc,hour=12)
        os.environ['SOURCE_DATE_EPOCH'] = str(int(checked.timestamp()))
        self.c = canvas.Canvas(str(target),pagesize=(W,H),pageCompression=1,invariant=1,lang='es-MX')
        self.c.setTitle('Baja California 3D · 25 paradas')
        self.c.setAuthor('chekos')
        self.c.setCreator('Baja California 3D')
        self.c.setSubject('Cuatro recorridos urbanos y el Valle de Guadalupe en mapas y maquetas de datos abiertos')

    def box(self, x,y,w,h,ink,rounding=0):
        self.c.setFillColor(HexColor(ink))
        self.c.roundRect(x,H-y-h,w,h,rounding,fill=1,stroke=0)

    def rule(self, y, color=LINE):
        self.box(M,y,BODY,.7,color)

    def text(self, text, y, face=NORMAL,size=13,ink=INK,x=M,align='left',span=BODY):
        length=width(text,face,size)
        assert length<=span+.01, (self.page,text,length,span)
        left=x if align=='left' else x-length if align=='right' else x-length/2
        assert left>=M-1 and left+length<=W-M+1 and 0<y<H,(self.page,text,left,y)
        self.c.setFont(face,size)
        self.c.setFillColor(HexColor(ink))
        self.c.drawString(left,H-y,text)
        return length

    def para(self, text,y,face=NORMAL,size=13.5,height=18,ink=INK,span=BODY,x=M):
        for line in lines(text,face,size,span):
            self.text(line,y,face,size,ink,x,span=span)
            y+=height
        return y

    def title(self, words,y=74,size=29):
        while width(words,SERIF,size)>BODY and size>19:
            size-=.5
        if width(words,SERIF,size)>BODY:
            raise ValueError(words)
        self.text(words,y,SERIF,size)

    def image(self, key,y):
        info=self.images[key]
        path=OUT/key
        assert signature(path)==info['sha256']
        w,h=info['size']
        high=BODY*h/w
        self.c.drawImage(str(path),M,H-y-high,width=BODY,height=high)
        if 'targets' in info:
            section = '' if key=='norte.jpg' else key.removesuffix('-map.jpg')+'/'
            points=[(section+dest,M+BODY*u/w,y+BODY*v/w) for dest,(u,v) in info['targets'].items()]
            for dest,x,z in points:
                # Expand the hit area around a printed point without overlapping nearby links.
                gap=min(max(abs(x-a),abs(z-b)) for other,a,b in points if other!=dest)
                reach=min(20,(gap-1)/2,x-M,W-M-x,z-y,y+high-z)
                assert reach>6,(key,dest,reach)
                self.link(dest,x-reach,z-reach,2*reach,2*reach)
                self.map_links+=1
        return y+high

    def link(self, dest,x,y,w,h):
        assert x>=0 and x+w<=W and y>=0 and y+h<=H, (dest,x,y,w,h)
        rect=(x,H-y-h,x+w,H-y)
        if dest.startswith('https://'):
            original = urlparse(dest)
            dest=quote(dest, safe=":/#?%[]@!&'()*+,;=-._~")
            assert ' ' not in dest and urlparse(dest).query.count('&') == original.query.count('&')
            self.urls.add(dest)
            self.c.linkURL(dest,rect,relative=0,thickness=0)
        else:
            self.destinations.append(dest)
            self.c.linkRect('',dest,rect,relative=0,thickness=0)

    def external(self,label,dest,y,x=M,size=12):
        assert dest.startswith('https://')
        w=self.text(label,y,BOLD,size,INK,x)
        self.box(x,y+2,w,.6,SAGE)
        self.link(dest,x-2,y-size-3,w+4,size+13)
        return x+w

    def start(self,key,title,level=0):
        self.page+=1
        self.toc.append(key)
        self.c.bookmarkPage(key)
        self.c.addOutlineEntry(title,key,level=level,closed=False)
        self.box(0,0,W,H,PAPER)

    def head(self,lhs,rhs,dest):
        self.text(lhs,28,BOLD,12,INK)
        self.link(dest,M,8,200,30)
        self.text(rhs,28,MONO,10.5,RUST,W-M,'right')
        self.rule(40)

    def footer(self, area=None, back='contents',label='Índice'):
        self.rule(H-65)
        self.text(label,H-44,BOLD,12,INK)
        self.link(back,M,H-62,190,26)
        self.text(f'{self.page:02d} / {self.pages:02d}',H-44,MONO,10.5,SAGE,W-M,'right')
        credit='© OpenStreetMap · ODbL 1.0   /   Mapzen · INEGI · USGS · NOAA'
        self.text(credit,H-26,NORMAL,9.25,SAGE)
        self.link(OSM+'copyright',M,H-36,125,13)
        more = 'Baja California 3D   /   Datos y créditos'
        if area and area.get('extraCredits'):
            more = ' · '.join(c['short'] for c in area['extraCredits'])+'   /   Datos y créditos'
        self.text(more,H-12,NORMAL,9.25,SAGE)
        self.link('credits',M,H-22,BODY,17)
        self.c.showPage()

    def cover(self):
        self.start('contents','Baja California 3D')
        self.text('GUÍA VISUAL    /    25 PARADAS',31,MONO,11,RUST)
        self.text('chekos',31,BOLD,12,SAGE,W-M,'right')
        self.title('Baja California 3D',82,39)
        y=self.para('Del Pacífico a la llanura de Mexicali, cinco recorridos por el norte de Baja California.',109,size=15,height=20)
        y=self.image('norte.jpg',y+3)
        self.text('Toca un lugar para abrir su mapa.',y+27,BOLD,14.5)
        y+=44
        dest=2
        for index,a in enumerate(self.data,1):
            self.rule(y)
            self.text(f'{index:02d}',y+30,MONO,12,RUST)
            self.text(a['name'],y+31,SERIF,21,INK,M+33)
            self.text(f'P. {dest:02d}',y+30,MONO,11,SAGE,W-M,'right')
            self.link(a['id'],M,y,BODY,48)
            y+=48
            dest+=1+len(a['stops'])
        self.rule(y)
        y=self.para('Las imágenes y los planos del atlas están en este archivo. Para comparar las maquetas con fotografías y consultar las fuentes se necesita conexión.',y+24,size=12.3,height=16.2,ink=SAGE)
        assert y<740,y
        self.footer(back='credits',label='Fuentes y método')

    def map_page(self, i, a):
        self.start(a['id'],a['name'])
        self.head('Baja California 3D',f'RECORRIDO {i:02d}', 'contents')
        self.title(a['name'],76)
        y=self.image(a['id']+'-map.jpg',93)
        stats=a['stats']
        self.text(f"{stats['footprints']:,} huellas    /    {stats['roads']:,} tramos viales",y+19,MONO,10.7,RUST)
        y=self.para(a['scope'],y+44,size=13,height=17)
        assert y<521,(a['id'],y)
        self.text('Abre una parada',533,BOLD,12.4,SAGE)
        y=543
        for index,s in enumerate(a['stops'],1):
            self.rule(y)
            self.text(f'{index:02d}',y+23,MONO,11,RUST)
            self.text(s['name'],y+23,BOLD,14,INK,M+32,span=BODY-66)
            self.text(f'{self.page+index:02d}',y+23,MONO,11,SAGE,W-M,'right')
            self.link(a['id']+'/'+s['id'],M,y,BODY,37)
            y+=37
        self.footer(a)

    def stop_page(self, a, ix, s):
        self.num+=1
        self.start(a['id']+'/'+s['id'],s['name'],level=1)
        self.head(a['name'],f'PARADA {ix:02d} / 05',a['id'])
        self.title(s['name'],73)
        lon,lat=s['at']
        link=OSM+('way' if s['osm'][0]=='w' else 'node')+'/'+s['osm'][1:]
        geo=f'{lat:.4f}° N   {abs(lon):.4f}° O'
        self.text(geo,94,MONO,10.2,SAGE)
        self.link(link,M,80,155,20)
        note=(f"Altura publicada · {s['measuredHeight']} m" if s.get('measuredHeight') else 'Altura aproximada')
        self.text(note,94,BOLD,11,RUST,W-M,'right')
        key=a['id']+'-'+s['id']
        close=s.get('ground')
        y=self.image(key+'.jpg',107)
        if close:
            y=self.image(key+'-ground.jpg',y+5)
            caption='Vista oblicua   /   '+s.get('groundLabel','Desde la plaza')
            self.text(caption,y+15,MONO,10.25,SAGE)
            y+=15
        else:
            district = s['district']
            self.text(district.upper(),y+24,MONO,11,RUST)
            y+=32
        desc_size=13.4 if close else 14.7
        y=self.para(s['text'],y+24,face=BOLD,size=desc_size,height=17.7 if close else 20)
        txt=evidence(s)
        size=13.3 if not close else 12
        while y+4+(len(lines(txt,NORMAL,size,BODY))-1)*size*1.29>682 and size>10.8:
            size-=.2
        y=self.para(txt,y+4,face=NORMAL,size=size,height=size*1.29,ink=SAGE)-size*1.29
        if not close:
            y=self.para(s['credit'],y+21,size=11.7,height=14.5,ink=SAGE)-14.5
        assert y<690,(key,y)
        self.rule(696)
        refs=references(s)
        refs.append(('Fuentes',BASE+'review/'+a['id']+'/README.md#'+str(ix)+'-'+slug(s['name'])))
        assert len(set(url for _,url in refs))==len(refs)
        span=sum(width(t,BOLD,12) for t,_ in refs)
        gap=(BODY-span)/(len(refs)-1)
        assert gap>5,(key,span,gap)
        x=M
        for text,url in refs:
            x=self.external(text,url,719,x,size=12)+gap
        self.footer(a,back=a['id'],label='Mapa de '+a['name'])

    def credits(self):
        self.start('credits','Fuentes y método')
        self.head('Baja California 3D','DATOS ABIERTOS','contents')
        self.title('Cómo leer las maquetas',77,27)
        y=106
        groups=[
            ('Las cinco ventanas', 'Cada zona se eligió para estudiar un conjunto de lugares y su paisaje. Las ventanas de Tijuana y Mexicali se recortan en la frontera. La línea del Valle de Guadalupe sigue la tabla simplificada del programa de 2018.',
             'Alcance y poblados del Valle', BASE+'sources/valle-de-guadalupe/README.md'),
            ('Las alturas', 'Las Torres de Agua Caliente y el asta de Ensenada cuentan con alturas publicadas. Los demás modelos son estudios visuales. La capa base distingue etiquetas, pisos y estimaciones. Las huellas sin altura permanecen planas.',
             'Procedencia de la geometría',BASE+'docs/pipeline.md'),
            ('La cartografía','© OpenStreetMap contributors, ODbL 1.0. Relieve de Mapzen Terrain Tiles, INEGI Relieve continental 2016, USGS y NOAA. Detecciones de Microsoft Global ML Building Footprints, CDLA Permissive 2.0.',
             'Créditos y licencias',BASE+'NOTICES.md'),
            ('Las estimaciones', 'Google Research, Open Buildings 2.5D Temporal V1, ODbL 1.0. Contains modified Copernicus Sentinel data (2023). Los datos modelados pueden combinar techos contiguos y omitir cambios recientes.',
             'Investigación y datos', 'https://sites.research.google/gr/open-buildings/temporal/'),
            ('El visor y esta guía', 'Modelos y software originales bajo licencia MIT. Imágenes tomadas del visor local, sin fotos de terceros. Las referencias abren la página de su autor. Tipografías Manrope, Fraunces e IBM Plex Mono, SIL OFL 1.1.',
             'Código y recorridos',TREE)
        ]
        for title,para,link,url in groups:
            self.text(title,y,BOLD,15.4,RUST)
            y=self.para(para,y+20,size=12.4,height=16)
            self.external(link,url,y+2,size=11.8)
            y+=29
        assert y<756,y
        self.footer(back='contents',label='Volver al índice')

    def run(self):
        self.cover()
        for i,a in enumerate(self.data,1):
            self.map_page(i,a)
            for ix,s in enumerate(a['stops'],1):
                self.stop_page(a,ix,s)
        self.credits()
        assert len(set(self.toc))==self.pages==self.page
        assert set(self.destinations) <= set(self.toc)
        self.c.save()
        pdf = PdfReader(str(self.file))
        assert len(pdf.pages)==self.pages
        links=[]
        jumps=0
        for page in pdf.pages:
            for annotation in page.get('/Annots',[]):
                obj=annotation.get_object()
                assert obj['/Subtype']=='/Link'
                if '/A' in obj:
                    uri=obj['/A']['/URI']
                    assert uri.startswith('https://')
                    links.append(uri)
                else:
                    dest=obj['/Dest'][0].get_object()
                    assert pdf.get_page_number(dest)==self.toc.index(self.destinations[jumps])
                    jumps+=1
        assert set(links)==self.urls and len(self.destinations)==jumps
        assert self.map_links==self.num+len(self.data)
        n=sum(bool(s.get('ground')) for a in self.data for s in a['stops'])
        return dict(pages=self.pages, stops=self.num, closeViews=n, mapLinks=self.map_links, internalLinks=jumps, externalLinks=len(links),
                    distinctURLs=len(set(links)),bytes=self.file.stat().st_size,sha256=signature(self.file))


def slug(value):
    return ''.join(c for c in value.lower().replace(' ','-') if c.isalnum() or c=='-')


def run():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--record',action='store_true')
    args=cli.parse_args()
    receipt=json.loads((OUT/'frames.json').read_text())
    assert signature(BOOK)==receipt['offlineSha256'] and signature(WEB/'catalog.json')==receipt['catalogSha256']
    areas=json.loads((WEB/'catalog.json').read_text())
    target=OUT/'Baja California 3D - Guia visual.pdf'
    register_fonts()
    result=Guide(areas,receipt['frames'],target).run()
    print(target,result)
    folder=ROOT/'review/collection' if args.record else OUT
    folder.mkdir(parents=True,exist_ok=True)
    (folder/'guide.json').write_text(json.dumps({'pdf':result,**receipt},ensure_ascii=False,indent=2)+'\n')


if __name__=='__main__':
    run()
