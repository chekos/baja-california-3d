"""Second browser engine on the staged Worker, with all bytes served locally."""
import json
import runpy
from hashlib import sha256
from types import SimpleNamespace

from playwright.sync_api import sync_playwright
from occidente_qa import ROOT, OUT, CITIES, tour


def run():
    stage = runpy.run_path(str(ROOT/'social/check-browser.py'))
    answers = []
    args = SimpleNamespace(first=False,visual=False,accessibility=False)
    with stage['local']() as base, sync_playwright() as pw:
        # On Linux the installed Playwright browser selects headless WPE.
        browser = pw.webkit.launch(executable_path=pw.webkit.executable_path,headless=True)
        try:
            for w,h in [(390,844),(1280,800)]:
                for key in CITIES:
                    city = stage['areas'][key]
                    result = tour(browser,base,city,w,h,args)
                    frames = result['samples']
                    assert len(frames)==12 and len(result['tests'])==6
                    assert all(v['draws']>0 and v['triangles']>0 for v in frames)
                    assert not result['problems']
                    answers.append(dict(city=key,viewport=[w,h],frames=len(frames),
                                        tests=result['tests'],errors=result['problems']))
            summary = dict(webSha256=sha256((ROOT/'social/review/web.sha256').read_bytes()).hexdigest(),
                           browser='WebKit',version=browser.version,profiles=answers)
            (OUT/'webkit.json').write_text(json.dumps(summary,indent=2)+'\n')
        finally:
            browser.close()


if __name__=='__main__':
    run()
