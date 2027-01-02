"""Typeset locally rendered scenes with the site's own font in an isolated browser."""
import argparse
import os
import hashlib
import json
from pathlib import Path
import shutil
import subprocess

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
SOCIAL=ROOT/'social'
WORK=ROOT/'work/cards'
OUT=WORK/'printed'
OUT.mkdir(exist_ok=True)
parser=argparse.ArgumentParser()
parser.add_argument('--install',action='store_true',help='Write the versioned public assets to the checkout only')
parser.add_argument('--only',nargs='+')
parser.add_argument('--add',action='store_true',help='Install new cards without replacing existing artwork')
parser.add_argument('--refresh',metavar='SHA256',help='Retype one existing model card after checking its previous digest')
opt=parser.parse_args()
if opt.refresh and (opt.install or opt.add or len(opt.only or [])!=1):
    parser.error('--refresh requires one key and the exact original JPEG digest')
if opt.install and opt.only:
    parser.error('A complete collection is required')
if opt.add and (opt.install or not opt.only or len(set(opt.only))!=len(opt.only)):
    parser.error('--add requires unique new keys with --only')
installing=opt.install or opt.add or bool(opt.refresh)
jobs=json.loads((WORK/'plan.json').read_text())
routes=json.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {routes} from './social/catalog.mjs';console.log(JSON.stringify(routes()))"],cwd=ROOT))
lookup={job['key']:job for job in jobs}
assert set(lookup)=={r['key'] for r in routes if r['kind']!='region'}
assert not opt.only or set(opt.only)<=set(lookup)
digest=lambda file:hashlib.sha256(file.read_bytes()).hexdigest()
rows,receipt=[],{}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('ATLAS_CHROMIUM'))
    context=browser.new_context(viewport={'width':1200,'height':630},device_scale_factor=1,
                                offline=True,service_workers='block')
    page=context.new_page()
    net=[]
    page.on('request',lambda req:net.append(req.url) if not req.url.startswith('file:') else None)
    page.goto((SOCIAL/'poster.html').as_uri())
    for r in routes:
        key=r['key']
        if opt.only and key not in opt.only:continue
        if r.get('image'):
            image=ROOT/'app'/r['image']
            assert digest(image)==r['digest']
        else:
            job=lookup[key]
            frame=WORK/'frames'/(key+'.png')
            if not frame.exists() and not installing:
                frame=WORK/'draft'/(key+'.png')
            if not frame.exists() and not installing:continue
            report=json.loads(frame.with_suffix('.json').read_text())
            assert report['key']==key and digest(frame)==report['sha256']
            if installing:assert report['samples']>=24
            if 'mapDigest' in job:
                assert report['glbSha256']==job['digest'] and report['mapSha256']==job['mapDigest']
            if 'neighbor' in job:
                assert report['neighborSha256']==job['neighbor']['digest']
            layout=page.evaluate('paint',{'frame':frame.as_uri(),'caption':job['caption'],
                'artist':job.get('style',{}).get('artist'),
                'coast':any(lookup[k].get('style',{}).get('coast') for k in job.get('members',[key]))})
            image=OUT/(key+'.jpg')
            page.screenshot(path=str(image),type='jpeg',quality=93,animations='disabled')
            assert 12_000 < image.stat().st_size < 1_000_000
            data={'frame':report,'caption':job['caption'],'layout':layout,
                  'members':job.get('members',[key])}
            receipt[key]=data
            if opt.install:
                bank=SOCIAL/'art'
                bank.mkdir(exist_ok=True)
                shutil.copyfile(image,bank/image.name)
        rows.append([r['title'].split(' | ')[0],image.as_uri()])
    assert rows
    page.set_viewport_size({'width':1610,'height':230})
    page.evaluate('sheet',rows)
    proof=WORK/'contact.jpg'
    page.screenshot(path=str(proof),full_page=True,type='jpeg',quality=91)
    assert not net
    if opt.add or opt.refresh:
        review=SOCIAL/'review'/'render.json'
        saved=json.loads(review.read_text())
        assert set(receipt)==set(opt.only)
        additions=[SOCIAL/'art'/(key+'.jpg') for key in opt.only]
        if opt.refresh:
            assert opt.only[0] in saved['cards'] and digest(additions[0])==opt.refresh
        else:
            assert not set(receipt).intersection(saved['cards']) and not any(f.exists() for f in additions)
        assert saved['browser']==browser.version and saved['fontSha256']==digest(ROOT/'dist/manrope.woff2')
        saved['cards'].update(receipt)
        assert set(saved['cards'])=={r['key'] for r in routes if not r.get('image')}
        for dest in additions:
            shutil.copyfile(OUT/dest.name,dest)
        review.write_text(json.dumps(saved,indent=2,ensure_ascii=False)+'\n')
    if opt.install:
        assert len(rows)==len(routes)
        review=SOCIAL/'review'
        review.mkdir(exist_ok=True)
        (review/'render.json').write_text(json.dumps({
            'browser':browser.version,'fontSha256':digest(ROOT/'dist/manrope.woff2'),
            'cards':receipt},indent=2,ensure_ascii=False)+'\n')
    print(len(rows),'cards inspected,',len(receipt),'typeset, zero external requests')
    browser.close()
