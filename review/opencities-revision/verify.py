"""Check candidate geometry, retained rows, source files and negative controls. Run in the sibling worktree directory."""
import hashlib
import json
import re
import subprocess as sp
from itertools import combinations
from pathlib import Path
from urllib.parse import urlparse
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union
from adapt import Candidate, CITIES, HERE, TORRES, read, write

FIRST = {'tijuana':'92d116361ccbf7a82f6b4a664dc7f672ca4fc297',
         'mexicali':'3ade34fbbe3ce1243bc115e96c9d8e446d2470f4',
         'playas-de-rosarito':'713fa0da7d45a5c03df122cd9e01c77af7679612'}
def digest(data):
    return hashlib.sha256(data).hexdigest()

def hash_rows(rows):
    return digest(json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode())

def ground(z,points):
    # Reuse the engine's drawn terrain interpolator. It expects half metres.
    js="""
import {readFileSync} from 'node:fs'
import {groundFrom} from './official/packages/opencities/src/builder/bridges.mjs'
const [city,points]=JSON.parse(readFileSync(0))
const {hills}=JSON.parse(readFileSync(city+'/places/mx/'+city+'/scene.json'))
const height=groundFrom(hills,true)
console.log(JSON.stringify(points.map(([x,y])=>+height([x*2,y*2]).toFixed(4))))
"""
    return json.loads(sp.check_output(['node','--input-type=module','-e',js],input=json.dumps([z.slug,points]).encode()))

def at(z,commit,file):
    return json.loads(z.git('show',commit+':'+z.rel+file))

def points(z,array):
    return [z.xy([lon,lat]) for lat,lon in array]

def shapes(z,edits,key):
    return [Polygon(points(z,s['outline'])) for s in edits[key]['sections']]

def tj(z,edits):
    # Test the actual serialized outlines. The earlier candidate must fail the same tests.
    hall, museum, cubo, dome = ('w511176426','w685729074','w685729073','w32455876')
    cells = [p for k in (hall,museum,cubo,dome) for p in shapes(z,edits,k)]
    overlap = sum(a.intersection(b).area for a,b in combinations(cells,2))
    twins=['w484667407','w413771906']
    podium='w60788236'
    h=float(z.osm[podium]['tags']['height'])
    assert h==20
    bases=[]
    for index,key in enumerate(twins):
        section,=edits[key]['sections']
        base=section.get('base',0)
        bases.append(base)
        assert z.footprint(key).within(z.footprint(podium))
        assert float(z.osm[key]['tags']['height'])==110
        assert section['top']==89.9==edits[key]['facts']['height']['value']
        assert edits[key]['facts']['height']['source']==TORRES[index]
    return dict(roofIntersectionM2=round(overlap,4),towerBasesM=bases,clear=overlap<.001 and bases==[h,h])

def check_tijuana(z,edits):
    first={k:at(z,FIRST[z.slug],'buildings/'+k+'.json') for k in edits}
    before=tj(z,first)
    after=tj(z,edits)
    assert before['roofIntersectionM2']>6300 and before['towerBasesM']==[0,0] and not before['clear']
    assert after['clear'],after
    for keys,height in [(['w511176426','w685729074','w685729073','w32455876'],13.5),
                        (['w484667407','w413771906','w60788236'],29.7)]:
        elevations=ground(z,[p for k in keys for p in z.footprint(k).exterior.coords])
        assert max(abs(v-height) for v in elevations)<.02, (min(elevations),max(elevations))
    return dict(first=before,current=after,podiumGroundM=29.7,campusGroundM=13.5)

def pick(z,place):
    out={}
    for key in ['w892985276','w285604273']:
        item=next(l for l in place['landmarks'] if l['id']==key)
        shape,=item['shape']
        xy=points(z,shape['ends'])
        heights=ground(z,[*xy,LineString(xy).centroid.coords[0]])
        groundOK=all(abs(v-shape['low'])<.02 for v in heights)
        heightOK=shape['high']>max(heights)
        if key=='w892985276':
            assert LineString(xy).buffer(shape['width']/2,cap_style='flat').within(z.footprint('w561630241'))
            heightOK=heightOK and abs(shape['high']-max(heights)-z.blocks['w561630241'])<.02
        out[key]=dict(groundM=heights,lowM=shape['low'],highM=shape['high'],widthM=shape['width'],
                      lengthM=round(LineString(xy).length,1),aligned=groundOK and heightOK)
    return out

def check_rosarito(z,place,edits,scene):
    before=pick(z,at(z,FIRST[z.slug],'place.json'))
    after=pick(z,place)
    assert not any(a['aligned'] for a in before.values())
    assert all(a['aligned'] for a in after.values()),after
    assert [(k,'ten mapped levels' in e['notes']) for k,e in sorted(edits.items()) if k.startswith('w56394270')]==[
       ('w563942702',False),('w563942704',False),('w563942707',True)]
    assert len(scene['models'])==1 and scene['models'][0]['id']=='w561628755'
    assert scene['models'][0]==next(m for m in z.original['models'] if m['id']=='w561628755')
    for f in ['models/mercado.json','near/mercado.bin','near/mercado-small.bin']:
        assert (z.dest/f).read_bytes()==z.old(f)
    return dict(first=before,current=after,unchangedMarketFiles=3)

def sports(z,scene):
    venue,pitch={'tijuana':('w415386530','w224519515'),'mexicali':('w194043382','w610293952')}[z.slug]
    parts=[r for r in scene['parts'] if r[9]==venue]
    assert len(parts)==4 and len({r[8] for r in parts})==1
    assert sum(r[8]==parts[0][8] for r in scene['parts'])==4
    strips=[Polygon([(x/2,y/2) for x,y in zip(r[10::2],r[11::2])]) for r in parts]
    assert all(p.is_valid and p.area>50 for p in strips)
    seats=unary_union(strips)
    field=z.footprint(pitch)
    assert abs(seats.area-sum(g.area for g in strips))<.001
    assert seats.disjoint(field)
    return dict(venue=venue,field=pitch,group=parts[0][8],strips=len(strips),pitchOverlapM2=0,
                minimumGapM=round(seats.distance(field),2))

def audit(slug):
    z=Candidate(Path('.'),slug)
    def git(*args):
        return z.git(*args).decode().strip()
    def size_at(ref):
        return sum(int(v.split()[3]) for v in git('ls-tree','-l','-r',ref,'--',z.rel).splitlines())
    assert not git('status','--porcelain')
    assert all(path.startswith(z.rel) for path in git('diff','--name-only',z.head,'HEAD').splitlines())
    assert git('rev-parse',z.head+':'+z.rel[:-1])==z.ref['placeTree']
    git('merge-base','--is-ancestor',z.head,'HEAD')
    if slug=='playas-de-rosarito' and git('branch','--show-current').endswith('-clean'):
        clean='d1047a4e61b6f24461955eab2fd3f877c5e7d6f4'
        assert git('rev-parse',clean+'^')==z.head
        git('merge-base','--is-ancestor',clean,'HEAD')
    else:
        git('merge-base','--is-ancestor',FIRST[slug],'HEAD')
    place=read(z.dest/'place.json')
    scene=read(z.dest/'scene.json')
    stats=place['counts']
    assert len(place['landmarks'])==5 and [v['id'] for v in place['landmarks']]==[v['id'] for v in z.place['landmarks']]
    assert all(z.facts[v['id']]['name'] for v in place['landmarks'])
    assert (z.dest/'trees.bin').read_bytes()==z.old('trees.bin')
    assert not scene.get('gone')
    assert scene['buildings']==z.scene['buildings']
    assert hash_rows(scene['buildings'])==z.ref['restored']['plainSHA256']
    dense=read(Path('baseline')/(slug+'-dense.json'))
    hidden=set(dense.get('gone',[]))
    assert [row for i,row in enumerate(scene['buildings']) if i not in hidden]==dense['buildings']
    assert len(scene['buildings'])==len(dense['buildings'])+len(hidden)
    dropped=set(z.original.get('gone',[]))
    assert [row for i,row in enumerate(scene['buildings']) if i not in dropped]==z.original['buildings']
    originalPartCount=len(z.scene['parts'])
    assert scene['parts'][:originalPartCount]==z.scene['parts']
    for key in z.original:
        if key not in ['parts','stadiums','buildings','gone','models']:assert z.original[key]==scene[key],key
    distinct=len({row[9] for row in scene['parts']})
    assert stats['drawn']==len(scene['buildings'])+distinct==sum(stats[k] for k in ('recorded','floors','guessed'))
    assert stats['sections']==len(scene['parts']) and stats['mapped']==sum(bool(r[0]) for r in scene['buildings'])+distinct
    assert size_at('HEAD')<10000000
    before=dict(plain=len(z.original['buildings']),shownInMetadata=z.place['counts']['drawn'],
                models=len(z.original['models']),fileBytes=size_at(z.head))
    edits={p.stem:read(p) for p in sorted((z.dest/'buildings').glob('*.json'))}
    for k,e in edits.items():
        assert k in z.blocks and e['id']==k and e['shapeSources'][0]==z.snapshot
        assert 0<len(e['sections'])<=4
        assert all(p.is_valid and p.area>1 for p in shapes(z,edits,k))
        assert all(s['top']>s.get('base',0) for s in e['sections'])
    after=dict(plain=len(scene['buildings']),denseRetained=len(dense['buildings']),originalGaps=len(dropped-hidden),
               exposedModelOutlines=len(hidden),groups=distinct,counts=stats,plainSHA256=hash_rows(scene['buildings']),
               nativeEdits=len(edits),sections=sum(len(e['sections']) for e in edits.values()),
               models=len(scene.get('models',[])),fileBytes=size_at('HEAD'))
    row=dict(pr=z.ref['request'],prior=z.head,branch=git('branch','--show-current'),first=FIRST[slug],
             head=git('rev-parse','HEAD'),tree=git('rev-parse','HEAD^{tree}'),placeTree=git('rev-parse','HEAD:'+z.rel[:-1]),
             rawBefore=before,verifiedAfter=after)
    if slug=='tijuana':
        assert (after['denseRetained'],after['originalGaps'],after['exposedModelOutlines'])==(29840,16565,12)
        assert before['plain']==13275 and after['plain']==29852 and stats['drawn']==29871
        row['geometry']=check_tijuana(z,edits)
    if slug=='playas-de-rosarito':
        row['geometry']=check_rosarito(z,place,edits,scene)
    else:
        assert not scene.get('models') and not list((z.dest/'near').glob('*.bin'))
        row['sports']=sports(z,scene)
    if slug=='mexicali':
        gate=edits['w1230836990']
        ends=shapes(z,edits,'w1230836990')
        assert len(ends)==4 and all(p.disjoint(ends[2].centroid) for p in ends[:2])
        assert ends[3].difference(ends[2]).area<.1
        assert gate['sections'][3]['base']==gate['sections'][2]['top']==9
        assert all(s['windows']=='none' and s.get('wall') for s in gate['sections'])
        assert all(s.get('roofColor') for s in gate['sections'][2:])
        assert len(gate['shapeSources'])==2 and 'ProtoplasmaKid' in gate['notes']
        unpainted=at(z,FIRST[slug],'buildings/w1230836990.json')
        assert len(unpainted['sections'])==3 and not any(s.get('wall') for s in unpainted['sections'])
        assert [e['top'] for e in gate['sections'][:2]]==[6.5,6.5] and gate['sections'][2]['base']==6.5
        church=edits['w558315991']
        site,nave,tower=shapes(z,edits,'w558315991')
        assert site.contains(nave) and site.contains(tower) and tower.disjoint(nave)
        assert tower.centroid.y>nave.centroid.y and tower.centroid.x>nave.centroid.x
        assert church['sections'][0]['top']==church['sections'][1]['base']==church['sections'][2]['base']
        assert len(church['shapeSources'])==2 and all(s['windows']=='none' for s in church['sections'])
        assert str(edits['w373200189']['facts']['height']['value'])==z.osm['w373200189']['tags']['height']
        row['geometry']=dict(estimatedClearanceM=6.5,openingAtCentre=True,firstSections=3,currentSections=4,observedPalette=True,cathedralSections=3)
    audited=read(HERE/'street-audit.json')['places'][slug]
    street=read(z.dest/'street.json')
    about=read(z.dest/'about.json')
    assert street['license']==about['license']=='ODbL'
    assert not set(about['buildings'])-set(z.blocks)
    assert len({v['id'] for v in street['shops']})==len(street['shops'])
    raw_path=Path('recheck')/slug/z.rel/'street.json'
    assert digest(raw_path.read_bytes())==audited['raw']['sha256']
    previous=read(raw_path)
    assert {k:v for k,v in street.items() if k!='shops'}=={k:v for k,v in previous.items() if k!='shops'}
    retained={r['id'] for r in street['shops']}
    assert street['shops']==[r for r in previous['shops'] if r['id'] in retained]
    assert len(previous['shops'])-len(retained)==audited['outside']+audited['invalidLabels']
    if slug=='tijuana':
        step=next(r for r in read(HERE/'street-checkpoints.json') if r['parent']==z.head)
        previous=at(z,step['sha'],'street.json')
        assert [k for k in street if street[k]!=previous[k]]==['buried']
    assert (z.dest/'about.json').read_bytes()==(raw_path.parent/'about.json').read_bytes()
    for record in street['shops']:
        assert re.fullmatch('[nwr][0-9]+',record['id'])
        assert not set(record).intersection({'email','contact','phone','fax'})
        if record.get('website'):
            url=urlparse(record['website'])
            assert url.scheme in ('https','http') and not url.username and not url.password
    row['buriedIDsBefore']=len(previous['buried'])
    row['buriedIDsAfter']=len(street['buried'])
    for name,items in [('street',street['shops']),('about',list(about['buildings'].values()))]:
        b=(z.dest/(name+'.json')).read_bytes()
        r=dict(sha256=digest(b),bytes=len(b),recordCount=len(items),
               addresses=sum(bool(v.get('address')) for v in items),hours=sum(bool(v.get('hours')) for v in items))
        if name=='about':
            assert all(v==z.ref['generated'][name][k] for k,v in r.items())
        else:
            assert r==audited['kept']
        row[name]=r
    return row

if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    checks={}
    for city in CITIES:
        checks[city]=audit(city)
        record=checks[city]
        print(city,record['head'],record['verifiedAfter']['fileBytes'],record['geometry'])
    write(HERE/'candidate-checks.json',checks)
