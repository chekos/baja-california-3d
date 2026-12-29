"""Test small-screen controls, map markers and place switching in a local offline build."""
import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

from qa import ROOT, FLAGS, PROFILES, click, frame, idle, session, signature

CHECK = """() => {
 const box=id=>document.getElementById(id).getBoundingClientRect()
 const visible=id=>box(id).width>0 && box(id).height>0
 const intersects=(a,b)=>a.x<b.right && a.right>b.x && a.y<b.bottom && a.bottom>b.y
 const fail=[]
 for(const id of ['places','help','credits','switches','mapcredit','tools','legend','overview','street','title','next','sources']) {
   if(!visible(id))continue
   const b=box(id)
   if(b.x<-.51 || b.right>innerWidth+.51)fail.push(id+' clipped horizontally')
 }
 for(const [a,b] of [['switches','overview'],['switches','street'],['places','help'],['street','tools'],
                    ['mapcredit','tools'],['switches','tools'],['mapcredit','street']]) {
   if(visible(a)&&visible(b)&&intersects(box(a),box(b)))fail.push(a+' overlaps '+b)
 }
 const picker=document.getElementById('places'), style=getComputedStyle(picker)
 const probe=document.createElement('canvas').getContext('2d')
 probe.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily
 probe.letterSpacing=style.letterSpacing
 if(probe.measureText(picker.selectedOptions[0].text).width>box('places').width-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)+1)fail.push('place name ellipsis')
 if(visible('next') && (box('next').bottom>innerHeight+.51||box('next').top<0))fail.push('next requires scrolling')
 const tools=document.querySelector('#tools .group').getBoundingClientRect()
 if(Math.max(box('center').height*3,box('center').width*3)+4<Math.max(tools.width,tools.height)
    || Math.min(tools.width,tools.height)>box('center').height+4)fail.push('zoom bar stretched')
 if(document.documentElement.scrollWidth>innerWidth)fail.push('horizontal viewport overflow')
 const panel=document.querySelector('#panel')
 return {fail,scrollingPanel:panel.scrollHeight>panel.clientHeight+1,stageHeight:box('stage').height}
}"""


def screens(browser, html, area, folder):
    report = []
    for w, h in [(320, 568), (568, 320), (844, 390), (390, 844)]:
        PROFILES["phone"] = [w, h]
        p, errors = session(browser, "phone", html.as_uri() + "?lugar=" + area["id"], True)
        idle(p, area['stops'][0]['id'])
        a = p.evaluate(CHECK)
        prefix = f"{area['id']}-{w}x{h}"
        p.screenshot(path=str(folder/(prefix+'.jpg')), quality=83)
        click(p, "map-mode")
        frame(p)
        p.screenshot(path=str(folder/(prefix+'-map.jpg')), quality=83)
        b = p.evaluate(CHECK)
        for i, stop in enumerate(area["stops"]):
            frame(p)
            coords = p.evaluate("atlasMetrics().mapTargets")
            assert len(coords) == len(area['stops'])
            x, y = coords[i]
            try:
                p.locator("#flat").tap(position=dict(x=x, y=y), timeout=2500)
                if p.evaluate("atlasMetrics().stop") != stop["id"] or p.evaluate("atlasMetrics().mode") != 'tour':
                    b["fail"].append("wrong stop for " + stop["id"])
                else:
                    idle(p, stop["id"])
                    a['fail'].extend(stop['id']+': '+msg for msg in p.evaluate(CHECK)['fail'])
                click(p, "map-mode")
            except Exception as error:
                b["fail"].append("covered marker " + stop["id"]+': '+str(error).splitlines()[0])
        p.close()
        assert not errors, errors
        record = {"size": [w,h], "tour": a, "map": b, "markers": len(coords)}
        report.append(record)
        print(prefix,record,flush=True)
    return report


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("file", type=Path)
    parser.add_argument("--chromium", type=Path)
    parser.add_argument("--area")
    args = parser.parse_args()
    html = args.file.resolve()
    folder = ROOT / "work/screen-review"
    folder.mkdir(parents=True, exist_ok=True)
    all_places = json.loads((ROOT / "dist/catalog.json").read_text())
    areas = [a for a in all_places if not args.area or a["id"] == args.area]
    assert areas
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium.resolve() if args.chromium else None, args=FLAGS)
        receipt = dict(sha256=signature(html), chromium=browser.version, screens={}, switches=[])
        for area in areas:
            receipt["screens"][area["id"]] = screens(browser,html,area,folder)
        if len(areas)>1:
            p, errors = session(browser,"phone",html.as_uri(),True)
            idle(p,areas[0]["stops"][0]["id"])
            for area in areas[1:]+areas[:1]:
                p.locator("#places").select_option(area["id"])
                p.wait_for_function("id=>window.atlasMetrics?.().id===id", arg=area['id'], timeout=35000)
                idle(p, area["stops"][0]["id"])
                receipt["switches"].append(area["id"])
            assert not errors, errors
            p.close()
        browser.close()
    (folder/"report.json").write_text(json.dumps(receipt, indent=2)+"\n")
    assert all(not sample[k]["fail"] for sections in receipt["screens"].values()
               for sample in sections for k in ["tour","map"]), "See the report and individual captures"


if __name__ == "__main__":
    main()
