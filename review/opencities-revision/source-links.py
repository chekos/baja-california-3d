"""Verify public source pointers, attribution and heights for the three submitted-place revisions."""
from pathlib import Path
from hashlib import sha256
import json
import re
from subprocess import check_output

HERE=Path(__file__).resolve().parent
OWN='https://github.com/chekos/baja-california-3d/blob/'
GEOMETRY='6f4181b0a9718dc08b2d3de2b0494592d437437f'
MARKET='3b47d6b9585772e1a0bbe9cb7c372253eeac8386'
def read(file):return json.loads(file.read_bytes())
def remote(url):
    assert re.fullmatch(re.escape(OWN)+r'[a-f0-9]{40}/[a-z0-9./-]+',url) and '..' not in url
    raw=url.replace(OWN,'https://raw.githubusercontent.com/chekos/baja-california-3d/')
    return check_output(['curl','-q','-fsS','--max-time','45','--retry','1',raw])
def audit(s,r):
    folder=Path(s,'places','mx',s)
    assert check_output(['git','-C',s,'rev-parse','HEAD'],text=True).strip()==r['head']
    assert not check_output(['git','-C',s,'status','--porcelain'])
    p=read(folder/'place.json')
    assert p['maintainers']==['chekos']
    text=(folder/'SOURCES.md').read_text()
    for phrase in ['INEGI, Relieve continental, 2016','Mapzen','3DEP','GMTED2010','SRTM','ETOPO1']:
        assert phrase in text
    terms={entry['name']:entry['license'] for entry in p['sources']}
    assert terms['OpenStreetMap contributors']=='ODbL-1.0'
    assert terms['INEGI, Relieve continental, 2016']=='Libre uso de la información'
    assert terms['Mapzen Terrain Tiles via AWS']=='Various open licenses'
    if s!='tijuana':
        assert terms['Microsoft Global ML Building Footprints']=='CDLA-Permissive-2.0'
        assert 'Community Data License Agreement' in text
    src=OWN+GEOMETRY+'/review/opencities-revision/osm/'+s+'.json'
    assert p['populationSource']==src
    payload=remote(src)
    assert payload==(HERE/'osm'/(s+'.json')).read_bytes()
    elements=json.loads(payload)
    node=elements['n'+p['osm'].split('/')[-1]]
    assert int(node['population'])==int(p['population']) and node['population:date']=='2020'
    facts={}
    for path in sorted((folder/'buildings').glob('*.json')):
        item=read(path)
        assert path.stem in elements and item['by']=='chekos'
        assert src in item['shapeSources']
        height=item.get('facts',{}).get('height')
        if height:
            facts[path.stem]=height
            if height['source']==src:
                assert float(elements[path.stem]['tags']['height'])==height['value']
            else:
                assert s=='tijuana' and height['source'].startswith('https://www.skyscrapercenter.com/building/')
                assert height['value']==89.9 and elements[path.stem]['tags']['height']=='110'
    rec={'head':r['head'],'terms':terms,'publicGeometry':src,'exactPublicBytes':len(payload),
         'geometrySHA256':sha256(payload).hexdigest(),'heightOverrides':facts}
    if s=='playas-de-rosarito':
        code=OWN+MARKET+'/models/playas-de-rosarito.mjs'
        model=read(folder/'models'/'mercado.json')
        assert 'MIT License' in text and terms['Baja California 3D']==model['license']=='MIT'
        assert model['source']==code and p['sources'][-1]['url']==code
        raw=remote(code)
        assert b'mercado' in raw.lower() and b'mercado' in b' '.join(raw.splitlines()[161:241]).lower()
        rec['marketCode']={'source':code,'sha256':sha256(raw).hexdigest(),'bytes':len(raw)}
    return rec

if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    rows={}
    for s,record in read(HERE/'candidate-checks.json').items():
        rows[s]=audit(s,record)
        print(s,rows[s]['exactPublicBytes'],len(rows[s]['heightOverrides']),flush=True)
    (HERE/'evidence'/'source-links.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
