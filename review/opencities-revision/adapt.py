"""Build one OpenCities review candidate in an isolated city worktree from public inputs."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import argparse
import json
import math
import subprocess as sp
from shapely.geometry import Polygon, LineString, box
from shapely.affinity import scale
from shapely.ops import unary_union, orient, split
from shapely import set_precision

HERE=Path(__file__).resolve().parent
CITIES=['tijuana','mexicali','playas-de-rosarito']
SNAPSHOT='6f4181b0a9718dc08b2d3de2b0494592d437437f'
WEB='https://github.com/chekos/baja-california-3d/blob/'+SNAPSHOT+'/review/opencities-revision/osm/'
CATHEDRAL='https://commons.wikimedia.org/wiki/File:Catedral_de_Mexicali_01.jpg'
GATE='https://commons.wikimedia.org/wiki/File:Arco_chino_en_La_Chinesca,_Mexicali.jpg'
CECUT='https://www.cecut.gob.mx/oit/pdf/manual_organizacion_.pdf'
TORRES=['https://www.skyscrapercenter.com/building/grand-hotel-tijuana/49076',
        'https://www.skyscrapercenter.com/building/torres-de-aguacaliente/49075']


def read(f):
    return json.loads(f.read_bytes())


def write(f,data):
    f.parent.mkdir(parents=True,exist_ok=True)
    f.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')


class Candidate:
    def __init__(self,root,slug):
        self.slug=slug
        self.root=root.resolve()
        self.repo=self.root/slug
        self.rel='places/mx/'+slug+'/'
        self.dest=self.repo/self.rel
        self.ref=read(HERE/'intake.json')['prs'][slug]
        self.head=self.ref['head']
        expected='atlas/revision-'+slug+'-20261230'
        allowed=[expected,expected+'-clean'] if slug=='playas-de-rosarito' else [expected]
        assert self.git('branch','--show-current').decode().strip() in allowed
        self.git('merge-base','--is-ancestor',self.head,'HEAD')
        assert self.git('rev-parse',self.head+':'+self.rel[:-1]).decode().strip()==self.ref['placeTree']
        self.snapshot=WEB+slug+'.json'
        self.osm=read(HERE/'osm'/(slug+'.json'))
        self.place=json.loads(self.old('place.json'))
        self.facts=json.loads(self.old('facts.json'))
        self.original=json.loads(self.old('scene.json'))
        self.base=read(self.root/'baseline'/(slug+'.json'))
        self.scene=self.base['scene']
        self.counts=self.base['counts']
        assert self.base['details']==self.ref['restored']
        assert not self.scene.get('gone') and not self.scene.get('models')
        self.lat,self.lon=self.place['center']
        self.wide=111320*math.cos(math.radians(self.lat))
        self.blocks={row[0]:row[1]/2 for row in self.scene['buildings'] if row[0]}
        self.blocks.update({row[9]:row[0]/2 for row in self.scene['parts'] if row[9]})
        self.edits={}
        self.attest=[]
        self.kept=set()
        self.venues=[]
        self.landmarks={row['id']:row for row in self.place['landmarks']}
        population=self.osm['n'+self.place['osm'].split('/')[-1]]
        assert population['population:date']=='2020' and int(population['population'])==self.place['population']
        self.place['populationSource']=self.snapshot
        self.place['sources']=[x for x in self.place['sources'] if x['name']!='Baja California 3D']
        self.place['sources'][0]['used']='Streets, buildings, land, water, shops and building information'
        self.place['counts']=self.counts

    def git(self,*args):
        return sp.check_output(['git',*args],cwd=self.repo,stderr=sp.PIPE)

    def old(self,file):
        return self.git('show',self.head+':'+self.rel+file)

    def xy(self,point):
        lon,lat=point
        return ((lon-self.lon)*self.wide,(lat-self.lat)*111320)

    def latlon(self,xy):
        x,y=xy
        return [round(self.lat+y/111320,7),round(self.lon+x/self.wide,7)]

    def footprint(self,key):
        points=[self.xy(q) for q in self.osm[key]['xy']]
        assert points[0]==points[-1]
        p=Polygon(points)
        assert p.is_valid and p.area>1
        return p

    def section(self,p,top,**options):
        p=orient(p,1)
        assert p.is_valid and p.area>1 and not p.interiors
        sec=dict(outline=[self.latlon(v) for v in list(p.exterior.coords)[:-1]],top=top,**options)
        assert Polygon(sec['outline']).is_valid
        return sec

    def edit(self,key,name,sections,note,*,height=None,refs=()):
        assert key in self.blocks and len(sections)<=4 and key not in self.edits
        assert self.osm[key]['tags'].get('building')
        info=dict(id=key,name=name,by='chekos')
        if height:
            assert height[0]==max(s['top'] for s in sections)
            info['facts']={'height':dict(value=height[0],source=height[1],checked='2026-12-30')}
        info.update(shapeSources=[self.snapshot,*refs],notes=note,sections=sections)
        self.edits[key]=info

    def block(self,key,name,note,**options):
        self.edit(key,name,[self.section(self.footprint(key),self.blocks[key],**options)],note)

    def area_pick(self,key,way,also):
        # The site's invisible picking block for a feature which is not itself a building.
        line=LineString([self.xy(p) for p in self.osm[way]['xy']])
        a,b=[line.interpolate(x,normalized=True) for x in (.26,.74)]
        assert self.footprint(key).buffer(1).covers(line.interpolate(.5,normalized=True))
        self.landmarks[key].update(also=also,shape=[dict(ends=[self.latlon(v.coords[0]) for v in (a,b)],
                                                      width=4,low=8.5,high=12)])
    def stands(self,key,pitch,estimate):
        # These are leisure areas in the extract. There is no mapped building to
        # override. Encode four native SceneData.parts with a shared OSM way ID.
        assert key not in self.blocks and self.osm[key]['tags']['leisure']=='stadium'
        outside=self.footprint(key)
        field=self.footprint(pitch)
        assert field.within(outside)
        seats=outside.difference(field.buffer(2,join_style='mitre'))
        for row in self.scene['buildings']:
            if max(row[2::2])/2<outside.bounds[0] or min(row[2::2])/2>outside.bounds[2]:
                continue
            ring=Polygon([(x/2,y/2) for x,y in zip(row[2::2],row[3::2])])
            if seats.intersects(ring):
                seats=seats.difference(ring.buffer(.7,join_style='mitre'))
        a,b=field.centroid.coords[0]
        group=self.counts['drawn']+1
        assert all(r[8]!=group for r in self.scene['parts'])
        strips=[]
        for dx,dy in [(1,1),(-1,1),(-1,-1),(1,-1)]:
            region=box(min(a,a+dx*300),min(b,b+dy*300),max(a,a+dx*300),max(b,b+dy*300))
            section=set_precision(seats.intersection(region).simplify(.35),.5)
            assert section.geom_type=='Polygon' and not section.interiors and section.area>50
            assert section.disjoint(field) and section.is_valid
            strips.append(section)
            outline=[round(n*2) for v in list(orient(section,1).exterior.coords)[:-1] for n in v]
            self.scene['parts'].append([estimate*2,0,0,0,0,3,'','',group,key,*outline])
        assert abs(unary_union(strips).area-sum(r.area for r in strips))<.01
        # One additional mapped venue, with four part rows and an estimated top.
        for name in ('mapped','drawn','guessed'):
            self.counts[name]+=1
        self.counts['sections']+=len(strips)
        self.venues.append(dict(id=key,field=pitch,nativeParts=len(strips),estimatedHeight=estimate))

    def tijuana(self):
        # The district map shows a circle including its apron. The dome itself is an estimate.
        self.edit('w32455876','La Bola del CECUT',[
            self.section(scale(self.footprint('w32455876'),.82,.82).simplify(.5),29,
                         roof='dome',roofHeight=18,wall='#c5a272',roofColor='#c5a272',windows='none')],
            'Round cinema on the mapped site. The CECUT manual describes its spherical form. The diameter, rise, top and sand tone are illustrative. No facade, stair or image is reproduced.',refs=[CECUT])
        # The parent way also covers both child buildings. Use a cut across its
        # interior ring to express the difference as ordinary hole-free sections.
        hall=self.footprint('w511176426').difference(self.footprint('w685729074')).difference(self.footprint('w685729073'))
        corners=self.footprint('w685729073').exterior.coords
        cut=LineString([(-70,910),corners[0],corners[2],(-12,852)])
        pieces=[]
        for shell in hall.geoms:
            if shell.interiors:
                pieces.extend(split(shell,cut).geoms)
            else:
                pieces.append(shell)
        assert len(pieces)==3 and abs(sum(s.area for s in pieces)-hall.area)<.01
        self.edit('w511176426','Centro Cultural Tijuana',
                  [self.section(s,self.blocks['w511176426']) for s in pieces],
                  'The main hall excludes the separate museum and El Cubo outlines. The height is approximate.')
        self.block('w685729074','Museo de las Californias','Mapped museum outline. Height and finish are schematic.')
        self.edit('w685729073','El Cubo',[self.section(self.footprint('w685729073'),16,windows='none')],
                  'Single block on the mapped outline. The height is an estimate.')
        self.landmarks['w32455876']['also']=['w511176426','w685729073','w685729074']
        self.block('w743075883','Casa de la Cultura','The mapped outline of the former school. Height and finish are approximate. No architectural ornament.')
        base=self.footprint('w972113425')
        self.edit('w972113425','Torre de Agua Caliente',[
            self.section(base,4,windows='none'),
            self.section(base.centroid.buffer(3.6,quad_segs=2),22,base=4,windows='none')],
            'A cross-shaped base and a plain shaft. The heights and shaft radius are estimates. This is separate from Las Torres.')
        for i,key in enumerate(('w484667407','w413771906')):
            assert self.osm[key]['tags']['height']=='110'
            tower=self.footprint(key)
            assert self.osm['w60788236']['tags']['height']=='20'
            self.edit(key,('Grand Hotel Tijuana','Torres de Aguacaliente')[i],
                      [self.section(tower,89.9,base=20,windows='bands')],
                      'One extrusion per mapped tower above the 20 m OSM podium. The published architectural height of 89.9 m takes precedence over the 110 m OSM tag. Window styling is symbolic.',
                      height=(89.9,TORRES[i]))
        self.landmarks['w484667407']['also']=['w413771906','w60788236']
        self.stands('w415386530','w224519515',18)
        self.landmarks['w415386530']['also']=['w685700132','w1067732003','w1067732004']

    def mexicali(self):
        gate=self.footprint('w1230836990')
        x0,y0,x1,y1=gate.bounds
        edge=[gate.intersection(box(x0-1,y0-1,x1+1,y0+1.45)),
              gate.intersection(box(x0-1,y1-1.45,x1+1,y1+1))]
        # The first neutral study read as an unpainted concrete span. Use just
        # four plain prisms. The observed colors and raised middle are schematic.
        high=gate.intersection(box(x0-1,y0+(y1-y0)*.24,x1+1,y1-(y1-y0)*.24))
        self.edit('w1230836990','Umbral de La Chinesca',[
            *(self.section(s,6.5,windows='none',wall='#ae2638') for s in edge),
            self.section(gate,9,base=6.5,windows='none',wall='#9e2434',roofColor='#233947'),
            self.section(high,11.5,base=9,windows='none',wall='#ac2d38',roofColor='#233947')],
            'Two plain piers, a beam and a raised middle. The street stays open beneath. Red supports and dark roof tones refer to the March 2026 view by ProtoplasmaKid. Dimensions above the ground are estimates. No lettering, lattice, brackets, eaves or texture.',refs=[GATE])
        self.place['view'].update(distance=46,rise=.23,lookUp=5.5)
        # The OSM polygon covers the side buildings as well. The upper nave
        # and one northern tower sit entirely within that mapped envelope.
        site=self.footprint('w558315991')
        x0,y0,x1,y1=site.bounds
        x,y=(x0+x1)/2,(y0+y1)/2
        nave=box(x-18.9,y-8.9,x+18.3,y+1.9)
        tower=box(x+13.4,y+2.7,x+18.8,y+8.2)
        assert site.contains(nave) and site.contains(tower) and nave.disjoint(tower)
        self.edit('w558315991','Catedral de Guadalupe',[
            self.section(site,7.5,windows='none',wall='#ad5736',roofColor='#d3b69d'),
            self.section(nave,14.5,base=7.5,roof='gable',roofHeight=2,windows='none',wall='#b45d3a',roofColor='#cfb59b'),
            self.section(tower,24.5,base=7.5,roof='dome',roofHeight=2,windows='none',wall='#b45d3a',roofColor='#d3c4a8')],
            'One mapped envelope with a plain gabled nave and a single northern tower. The March 2026 view by ProtoplasmaKid shows the ochre tone and upper silhouette. Placement within the outline and all heights are estimates. No clock, arches, sign or religious art.',refs=[CATHEDRAL])
        assert self.osm['w373200189']['tags']['height']=='7'
        self.edit('w373200189','Escuela Cuauhtémoc',[self.section(self.footprint('w373200189'),7)],
                  'The OSM height tag gives 7 m and two levels. This is a mapped value without an independent survey. No ornamental details.',
                  height=(7,self.snapshot))
        self.block('w194026755','Rectoría de la UABC','One block on the mapped footprint. The height is estimated and the facade is generic.')
        self.stands('w194043382','w610293952',11)

    def rosarito(self):
        entrance='w561630241'
        hotel=['w563942702','w563942704','w563942707']
        self.block(entrance,'Acceso del Hotel Rosarito','The mapped entrance wing as a plain extrusion. Height is the base map estimate.')
        for i,key in enumerate(hotel):
            levels=self.osm[key]['tags'].get('building:levels')
            assert levels==('10' if i==2 else None)
            note='The L-shaped outline has ten mapped levels. Its height is estimated from the level count.' if levels else 'The height is a generic estimate.'
            self.block(key,'Hotel Rosarito · '+('A','B','C')[i],'Plain extrusion. '+note+' No tower names are inferred from room listings.')
        # Pick the hotel on its entrance, never on the centre of the entire parcel.
        line=LineString([(-139,-2168),(-116,-2223)])
        assert line.buffer(5,cap_style='flat').within(self.footprint(entrance))
        assert self.blocks[entrance]==10
        self.landmarks['w892985276'].update(also=[entrance,*hotel],
            shape=[dict(ends=[self.latlon(v) for v in line.coords],width=10,low=11.5,high=21.5)])
        self.area_pick('w285604273','w561346039',['w561626201','w561390089','w561390091'])
        self.block('w558301231','Palacio Municipal','One outline from the OSM town hall. Height is approximate. Glazing, trim, ramps, palms, lettering and arches have been omitted.',windows='none')
        self.block('w559596428','Centro Acuático Rosarito','One plain mapped envelope. Height is approximate. No trusses, translucent strips, tile or pool interior.',windows='none')
        # The market is an original procedural illustration based only on public OSM lanes.
        market='w561628755'
        aisles=[563960070,563960072,563960074,563960076,563960080,563960083,563960085]
        assert self.osm[market]['tags']['amenity']=='marketplace'
        for n in aisles:
            way=self.osm['w'+str(n)]
            assert way['tags']['highway']=='footway'
            assert self.footprint(market).intersects(LineString([self.xy(p) for p in way['xy']]))
        self.scene['models']=[m for m in self.original['models'] if m['id']==market]
        assert len(self.scene['models'])==1 and self.scene['models'][0]['open']
        self.kept={'models/mercado.json','near/mercado.bin','near/mercado-small.bin'}
        model=json.loads(self.old('models/mercado.json'))
        assert model['license']=='MIT' and model['building']==market
        self.place['sources'].append(dict(name='Baja California 3D',license='MIT',url=model['source'],
                                          used='Original procedural stalls in Mercado de Artesanías only'))
    def save(self):
        {'tijuana':self.tijuana,'mexicali':self.mexicali,'playas-de-rosarito':self.rosarito}[self.slug]()
        assert self.counts['drawn']==sum(self.counts[k] for k in ('recorded','floors','guessed'))
        assert self.counts['drawn']==len(self.scene['buildings'])+len({r[9] for r in self.scene['parts']})
        assert self.counts['sections']==len(self.scene['parts'])
        assert self.counts['mapped']==sum(bool(row[0]) for row in self.scene['buildings'])+len({r[9] for r in self.scene['parts']})
        assert self.dest.is_dir() and not self.dest.is_symlink()
        # Remove only reviewed files from the original PR. Never erase an unexpected edit.
        incoming=self.git('ls-tree','-r','--name-only',self.head,'--',self.rel).decode().splitlines()
        assert len(incoming)==self.ref['changes']
        for name in incoming:
            short=name.removeprefix(self.rel)
            if not short.startswith(('near/','models/')):continue
            path=self.dest/short
            if path.exists():
                assert self.old(short)==path.read_bytes() and not path.is_symlink()
                if short not in self.kept:
                    path.unlink()
        write(self.dest/'place.json',self.place)
        for k,data in self.edits.items():
            write(self.dest/'buildings'/(k+'.json'),data)
        # Store one row per feature so future edits remain reviewable.
        def compact(v):
            return json.dumps(v,ensure_ascii=False,separators=(',',':'))
        def format_rows(name,v):
            if name not in ('buildings','parts','roads','green','water','decks','banks','posts','models'):
                return compact(v)
            return '[\n'+',\n'.join(map(compact,v))+'\n]'
        text='{\n'+',\n'.join(compact(k)+':'+format_rows(k,v) for k,v in self.scene.items())+'\n}\n'
        assert json.loads(text)==self.scene
        (self.dest/'scene.json').write_text(text)
        self.docs()
        print(self.slug,self.counts,'edits',len(self.edits),'venues',self.venues,'kept',sorted(self.kept))

    def docs(self):
        name=self.place['name']
        original=self.old('SOURCES.md').decode()
        start=original.partition('## Landmark references')[0].strip()
        start=start.replace('Model dimensions are visual estimates unless the reference documents a height.',
                            'Vertical dimensions are estimates except where a specific source is given.')
        start=start.replace('The display grid levels the foundations of authored models and blends into the original samples over two cells.',
                            'The original display grid levels landmark foundations and blends into the surrounding samples over two cells.')
        start=start.replace('OSM tree points remain. Generated tree symbols are excluded from the modeled foundations.',
                            'Mapped tree points remain. Generated tree symbols avoid the original landmark sites.')
        start=start.replace('OpenStreetMap supplies 1 pier centerlines. Drawn as 6 m map strokes.', 'The pier centerline is a symbolic 6 m map stroke.')
        start=start.replace(' Their widths are symbolic.', '') if self.slug=='playas-de-rosarito' else start
        md=[start,'','## Reproducible map data','',
            f'The [source selection]({self.snapshot}) gives each public way, its coordinates and the 2020 population tag on {self.place["osm"]}. Checked 2026-12-30.',
            'OpenStreetMap France distributed the [Baja California extract](https://download.openstreetmap.fr/extracts/north-america/mexico/).',
            'Its SHA-256 is `bdde371391c161bc33e26e920392005ae5b508d55f1b9d0ae4a7332f58149458`. The distributor rotates the latest file.',
            'The official street and about commands read this extract. The read date records processing. Hours and addresses can change.',
            'Linked records were checked via [Wikidata](https://www.wikidata.org/wiki/Wikidata:Licensing) under CC0. No website or official record was added to the building panel by that step.' if self.slug!='playas-de-rosarito' else 'The building information comes from OSM. No linked Wikidata records were available in the facts file for this extract.',
            '','## Landmark geometry','',
            'All section outlines use the referenced OSM ways. Neutral colors and renderer window styles are schematic. No third-party photograph, texture, logo or artwork is included.',
            'The building totals count unique mapped structures and supplemental outlines. Multiple parts of a single structure share one ID. Contributed sections replace their base building at display time. They do not add another building.','']
        for key,e in self.edits.items():
            md.append(f'- {e["name"]} (`{key}`). {e["notes"]}')
            for href in e['shapeSources'][1:]:
                md.append(f'  [Shape reference]({href}) checked 2026-12-30.')
            if e.get('facts') and e['facts']['height']['source']!=self.snapshot:
                md.append(f'  [Architectural height]({e["facts"]["height"]["source"]}) checked 2026-12-30.')
        for v in self.venues:
            title=self.landmarks[v['id']]['name']
            md+=['',f'{title} uses four plain native sections of one structure. The exterior follows OSM `{v["id"]}`. The central opening follows pitch `{v["field"]}` with a 2 m display margin. The {v["estimatedHeight"]} m stand height is illustrative. Both ways were checked on 2026-12-30. The sports area is tagged as leisure in OSM, so it is counted here once in addition to the base building extract, with an estimated height.']
        if self.slug=='mexicali':
            md+=['','The [13 March 2026 gate photograph by ProtoplasmaKid]('+GATE+') and [15 March 2026 cathedral photograph by the same author]('+CATHEDRAL+') are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The schematic colors and massing reflect visual observations. No part of either photograph is embedded.']
        if self.slug=='tijuana':
            lesson=('All 29,840 ordinary building rows from the dense candidate are present in their original order. '
                    'Removing detailed models also returns 12 previously covered outlines. The resulting 29,852 ordinary rows and 18 existing part buildings represent 29,870 structures. '
                    'The four stadium sections add one mapped venue, bringing the drawn total to 29,871. '
                    'The base classification gives 513 recorded heights, 28,069 floor-based estimates and 1,289 other estimates including the venue. '
                    'The 89.9 m architectural height replaces both towers’ 110 m map tags when displayed. '
                    'The separate Torre de Agua Caliente is a different stop.')
        elif self.slug=='mexicali':
            lesson=('The Chinesca gate spans the street. Leave its middle open beneath the beam. '
                    'The two school levels and the 7 m height are OSM tags. '
                    'Plaza Calafia is a mapped leisure area. Its four native sections share one ID and leave the ring open. '
                    'The 26,324 base structures and the arena make 26,325 drawn structures.')
        else:
            market=original.split('### Mercado de Artesanías',1)[1].split('### Parque',1)[0].strip().split('\n')[0]
            m=json.loads(self.old('models/mercado.json'))
            md+=['','### Hotel, park and market','',
                 'The hotel parcel is `w892985276`. Its entrance and three connected tour targets use the separate building ways above. Their individual names and floor counts are not inferred from marketing descriptions.',
                 'The park uses the mapped paths and the original plain OSM buildings. A selection area follows path `w561346039` in park `w285604273`. No new cultural centre or historic stage is reconstructed. This map may predate recent work.',
                 '',market,'',f'The [original procedural market]({m["source"]}#L162-L241) is the only retained model. The market boundary and seven OSM paths above were independently checked against the source extract on 2026-12-30. The generic booths are illustrations. They do not identify individual vendors or reproduce an architect’s design. The artwork is MIT licensed. The underlying map is ODbL.']
            lesson=('The mapped hotel parcel covers considerably more ground than its buildings. '
                    'Anchor the tour at the entrance and include the separate hotel outlines as other clickable parts. '
                    'The mapped park paths and market aisles are distinct from the building outlines. '
                    'The municipal and aquatic buildings use plain envelopes with no details inferred from picture descriptions.')
        if self.slug=='mexicali':
            md+=['','## Street coverage','','The shop search extends beyond the northern edge of the map. Seventeen shop centers fell outside the area used for the streets and buildings and were omitted. The remaining 377 records are unchanged.']
        elif self.slug=='playas-de-rosarito':
            md+=['','## Street coverage','','One label describes a furniture service instead of the mapped shop and was omitted. The remaining 144 records come from the street command.']
        if '## Supplemental building outlines' in original:
            license_text=original.split('## Supplemental building outlines',1)[1].split('## Original landmark models')[0].strip()
            md+=['','## Supplemental building outlines','',license_text]
        if self.kept:
            mit=original.split('## Original landmark models',1)[1]
            mit=mit[mit.index('MIT License'):]
            md+=['','## License for the procedural market','',mit.strip()]
        (self.dest/'SOURCES.md').write_text('\n'.join(md).rstrip()+'\n')
        (self.dest/'LESSONS.md').write_text('# '+name+'\n\n'+lesson+'\n')


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('workspace',type=Path)
    ap.add_argument('city',choices=CITIES)
    args=ap.parse_args()
    Candidate(args.workspace,args.city).save()
