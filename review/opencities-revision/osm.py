"""Read only public place and landmark geometry from the recorded OpenStreetMap snapshot."""
import json
from pathlib import Path
import sys
import hashlib
import osmium
from shapely.geometry import Polygon
from collections import defaultdict

workspace, atlas, path = map(Path, sys.argv[1:])
assert hashlib.sha256(path.read_bytes()).hexdigest() == 'bdde371391c161bc33e26e920392005ae5b508d55f1b9d0ae4a7332f58149458'
cities = ['tijuana','mexicali','playas-de-rosarito','ensenada']
wanted, town, guides = {},{},defaultdict(list)
for slug in cities:
    meta = json.loads((atlas / 'places' / (slug+'.json')).read_text())
    town[meta['node']] = slug
    for stop in meta['stops']:
        for i in [stop['osm']]+stop.get('replace',[]):
            if i.startswith('w'):
                wanted[int(i[1:])]=slug
for n in (563960070,563960072,563960074,563960076,563960080,563960083,563960085,*range(561346038,561346050)):
    wanted[n]='playas-de-rosarito'
result=defaultdict(dict)
class Select(osmium.SimpleHandler):
    def node(self,n):
        if str(n.id) in town or n.id in town:
            s=town.get(n.id,town.get(str(n.id)))
            result[s]['n'+str(n.id)]={k:str(n.tags[k]) for k in ['name','population','population:date','wikidata'] if k in n.tags}
    def way(self,w):
        if w.id not in wanted:
            return
        s=wanted[w.id]
        valid=('name','building','building:levels','height','min_height','amenity','tourism','highway','leisure','start_date','opening_date','wikidata','man_made','building:part','roof:shape','roof:height','natural','surface')
        row={'tags':{k:str(w.tags[k]) for k in valid if k in w.tags},'version':w.version,
             'at':str(w.timestamp),'xy':[[n.lon,n.lat] for n in w.nodes]}
        assert len(row['xy'])>1
        result[s]['w'+str(w.id)]=row
Select().apply_file(str(path),locations=True,idx='flex_mem')
for slug in cities:
    print(slug,len(result[slug]),{k:v for k,v in result[slug].items() if k.startswith('n')})
    print('absent', [i for i,s in wanted.items() if s==slug and 'w'+str(i) not in result[slug]])
    (workspace/'baseline'/(slug+'-osm.json')).write_text(json.dumps(result[slug],ensure_ascii=False,sort_keys=True)+'\n')
