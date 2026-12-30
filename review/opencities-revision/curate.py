"""Limit the official street export to the mapped area. Preserve all retained records byte for byte."""
from pathlib import Path
from hashlib import sha256
import gzip
import json
import math
import subprocess as sp
import sys
from shapely.geometry import Point, Polygon

HERE=Path(__file__).resolve().parent
ROOT=Path.cwd()
PIN='ef1ba3c15b29dcbe03988f54e6ef777ce7c9021c'
def digest(p):return sha256(p.read_bytes()).hexdigest()
def load(p):return json.loads(p.read_bytes())
def stats(p):
    items=load(p)['shops']
    return dict(sha256=digest(p),bytes=p.stat().st_size,recordCount=len(items),
                addresses=sum(bool(i.get('address')) for i in items),hours=sum(bool(i.get('hours')) for i in items))

def restrict(slug,atlas,apply):
    folder=Path(slug)/'places/mx'/slug
    raw=ROOT/'recheck'/folder/'street.json'
    dest=ROOT/folder/'street.json'
    assert not raw.is_symlink() and not dest.is_symlink()
    envelope=atlas/'sources'/slug/'osm.json.gz'
    coverage=json.loads(gzip.decompress(envelope.read_bytes())).get('coverage')
    mask=Polygon(zip(coverage[::2],coverage[1::2])) if coverage else None
    lat,lon=load(dest.parent/'place.json')['center']
    scale=111320*math.cos(math.radians(lat))
    shops=load(raw)['shops']
    # This marker advertises a furniture service as a vehicle repair shop.
    # It is not a usable business name. Do not infer a name or new category.
    invalid={'n5243356924'} if slug=='playas-de-rosarito' else set()
    outside={}
    for item in shops:
        y,x=item['at']
        point=Point(round((x-lon)*scale*2),round((y-lat)*111320*2))
        if mask and not mask.covers(point):
            outside[item['id']]=mask.distance(point)/2
    assert len(outside)==(17 if slug=='mexicali' else 0)
    assert all(v>53 for v in outside.values())
    assert invalid<={item['id'] for item in shops if item['kind']=='car_repair'}
    drop=invalid|set(outside)
    head,rows=raw.read_bytes().split(b'"shops":[\n')
    assert rows.endswith(b'\n]}\n')
    strings=rows[:-4].split(b',\n')
    assert [json.loads(b) for b in strings]==shops
    kept=[line for line,item in zip(strings,shops) if item['id'] not in drop]
    current=head+b'"shops":[\n'+b',\n'.join(kept)+b'\n]}\n'
    if apply:
        assert dest.read_bytes() in (raw.read_bytes(),current)
        if current!=dest.read_bytes():dest.write_bytes(current)
    assert dest.read_bytes()==current
    assert load(dest)['shops']==[item for item in shops if item['id'] not in drop]
    assert (raw.parent/'about.json').read_bytes()==(dest.parent/'about.json').read_bytes()
    detail=dict(raw=stats(raw),kept=stats(dest),outside=len(outside),invalidLabels=len(invalid),
                coverageSource='sources/'+slug+'/osm.json.gz' if mask else None,
                coverageSourceSHA256=digest(envelope) if mask else None)
    if outside:detail['outsideMetres']=[round(min(outside.values()),1),round(max(outside.values()),1)]
    return detail

if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    atlas=Path(sys.argv[1]).resolve()
    assert sp.check_output(['git','rev-parse','HEAD'],cwd=atlas,text=True).strip()==PIN
    rows={s:restrict(s,atlas,'--apply' in sys.argv) for s in ['tijuana','mexicali','playas-de-rosarito']}
    print([(s,r['outside'],r['invalidLabels'],r['kept']['recordCount']) for s,r in rows.items()])
    (HERE/'street-audit.json').write_text(json.dumps(dict(coverageRevision=PIN,
       builder='0e0424416ae8077020dbd130110bf3b151e54ea8',places=rows),indent=2)+'\n')
