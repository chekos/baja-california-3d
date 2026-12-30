"""Create local review text from the exact official runner outputs. No network or PR actions."""
import json
import os
import re
import sys
from pathlib import Path
from hashlib import sha256

here = Path(__file__).resolve().parent
data = Path(os.environ['D']) / 'receipts'
notes = {
    "tijuana": [
        "Fixes #1411. This is an independent contribution. The [first public export](https://github.com/chekos/baja-california-3d/tree/64c155c4f198502ebd6c705698f4a569061d93d1) predates the separate #1291 claim for the same place.",
        "All 29,840 original building rows are present again, including the 16,565 previously omitted. Removing the earlier detailed models reveals 12 more outlines. Those 29,852 plain rows and 19 distinct groups give 29,871 structures. Both hotel towers reach the 89.9 m architectural height in the two linked records. The OSM tags read 110 m. The separate Torre de Agua Caliente is stop three.",
        "Plain sections replace the five detailed models. CECUT has a simple spherical cinema. The main hall excludes the museum and El Cubo. Four grouped sections leave the Estadio Caliente pitch clear. Street and About add 848 shops and 94 building records.",
        "Counting individual sections as separate buildings overstates the total. Grouping the stadium as one structure also keeps the pitch open."
    ],
    "mexicali": [
        "Fixes #1404. The five earlier detailed models have been removed. Two posts support the gate beam, with a raised middle and an estimated 6.5 m clearance. Three paths through the opening are clear in the collision test. The cathedral has a low envelope, a simple nave and one tower. Four grouped parts leave the center of Plaza Calafia open.",
        "The gate and cathedral use broad shapes and approximate colors informed by two photographs by ProtoplasmaKid, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), linked in the source table. No photos, textures, trim or lettering are embedded.",
        "Street and About add 377 shops and 42 building records within the mapped area.",
        "The gate and cathedral tour anchors are 194 m apart. Both registered separately on desktop and touch emulation."
    ],
    "playas-de-rosarito": [
        "Fixes #1406. The hotel uses four plain volumes. Only the outline w563942707 has ten mapped levels. The Palacio Municipal and Centro Acuático use plain sections. These plain buildings omit decorative details inferred from image descriptions. The park follows mapped paths and buildings. Current construction may differ.",
        "The market keeps generic stalls with seven mapped footways. The entrance label “ARTESANÍAS” describes the market category. [The procedural source](https://github.com/chekos/baja-california-3d/blob/3b47d6b9585772e1a0bbe9cb7c372253eeac8386/models/playas-de-rosarito.mjs) is MIT licensed. The place includes its notice.",
        "Street and About add 144 shops and 25 building records. One unrelated advertising label was removed.",
        "Checking the hotel entrance and park targets against the local terrain helped place the selection boxes above the ground."
    ]
}
receipt = sys.argv[1]
assert receipt == 'a4376eb9c9d522cb64c1058d9077d9f83fc16d48'
verified = {
    "tijuana": [
        "2145468068f93ea81c9e71fbc08760d5727c989a1f48b08c60456233ae225496",
        "85b6623a160a968d02c6ad8b2a013033f70ea7873b330bbffc36dbfe110764b8"
    ],
    "mexicali": [
        "42ebd0b0011af69b6d8ec54e8a099c657d991a78e3d25ae02e66d633130e5536",
        "74a3e70d487f1c85e8c93dac87afe8465dadc212861fbe0a2a68998545a81f71"
    ],
    "playas-de-rosarito": [
        "41c173861eefaae7ab2f4e6ec2a20dd4e3dce52f790c2585852150a42daa3a45",
        "59dc965ab7af1b01e3709d5c99f34cea1a7383507155929ecfac01ae49d6495b"
    ]
}
project = 'chekos/baja-california-3d'
evidence = f'{project}/{receipt}/review/opencities-metal-20261230'
sources = 'https://github.com/' + project + '/blob/fab7a2c2b7241b78d71dc80f9f9617c135b673b0/review/opencities-revision'
raw = 'https://raw.githubusercontent.com/' + evidence
page = 'https://github.com/' + project + '/tree/' + receipt + '/review/opencities-metal-20261230'
credit = json.loads((here.parent / 'opencities-revision/evidence/source-links.json').read_text())


def generate(city):
    folder = here / city
    assert [sha256((folder / n).read_bytes()).hexdigest() for n in ('gate.json', 'visible.json')] == verified[city]
    gate = json.loads((folder / 'gate.json').read_text())
    build = json.loads((here / 'production.json').read_text())[city]
    assert build['source'] == gate['source'] and build['pages'] == 423
    assert build['buildExit'] == build['siteTypecheckExit'] == 0
    assert gate['readyStatement'] and gate['gate']['exit'] == 0 and gate['officialTour']['ok']
    (run,) = (data / city).glob('gate-*')
    draft = (run / 'ready/pull-request.md').read_text().strip()
    assert (run / 'identity.txt').read_text().splitlines()[0] == gate['source']['localIntegration']
    assert sha256((run / 'ready/names.txt').read_bytes()).hexdigest() == gate['namesQueue']['sha256']
    assert credit[city]['head'] == gate['source']['candidate']
    for value in credit[city]['heightOverrides'].values():
        assert value.get('checked') and str(value['value']) + ' m' in draft and value['source'] in draft
    comparison = (run / 'comparison.log').read_text()
    comparison = comparison[comparison.index('┌'):].strip()
    assert comparison in (folder / 'measurements.txt').read_text() and 'gb/london is within every limit' in comparison
    detail = '\n\n'.join(notes[city][:-1])
    picture = (f'![Opening and five landmarks]({raw}/{city}/views.jpg)\n\n'
               f'[Phone views]({raw}/{city}/phone.jpg) · [Five-stop badge]({raw}/{city}/badge.jpg) · '
               f'[Logs and tested revisions]({page}/{city})')
    if city == 'tijuana':
        picture += f' · [Both towers]({raw}/{city}/torres-desktop.jpg) · [Towers on phone]({raw}/{city}/torres-phone.jpg)'
    placeholders = re.findall(r'<!--.*?-->', draft, flags=re.S)
    assert len(placeholders) == 3
    for block, text in zip(placeholders, (detail, picture, notes[city][-1])):
        draft = draft.replace(block, text)
    credits = ('Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL 1.0). '
               'Terrain includes Mapzen Terrain Tiles via AWS and INEGI Relieve continental 2016. ')
    if city != 'tijuana':
        credits += 'Additional outlines come from Microsoft Global ML Building Footprints (CDLA-Permissive-2.0). '
    credits += f'[Sources, methods and terms]({sources}/SOURCES.md). Empty height fields indicate no separately sourced height override.'
    draft = draft.replace('## Load speed', credits + '\n\n## Load speed')
    compare = ('### Comparison with London\n\n' + chr(96) * 3 + '\n' + comparison + '\n' + chr(96) * 3 + '\n\n'
               'I checked the opening, all five detail pages and return navigation. The official tour, a visible desktop tour '
               'and a 390 × 844 Chrome touch emulation each recorded all five visits and the badge. '
               'I did not test a physical phone. Optional local search returned 503 without a key. Missing Wikidata IDs leave the local names in place. '
               'An earlier software renderer exceeded the pause limit. These tables use hardware WebGL2 on the revised map.\n\n')
    compare += ('The local production build generated 423 pages for this place and the 11 upstream samples. '
                'Site typecheck passed. The GitHub claims and developer metrics data were unavailable during the build.\n\n')
    draft = draft.replace('## What I learned', compare + '## What I learned')
    src = gate['source']
    draft = draft.replace('## Checks', f"Tested city tree `{src['placeTree']}` on OpenCities `{src['base']}`.\n\n## Checks")
    # Specific to these three completed, individually reviewed queues and source ledgers.
    assert 'I read all ' + str(gate['namesQueue']['count']) + ' new names' in draft
    assert draft.count('- [ ]') == 4
    for label in ('I read all ', 'I took the whole tour ', 'I opened every source ', 'Nothing was copied or traced '):
        assert '- [ ] ' + label in draft
        draft = draft.replace('- [ ] ' + label, '- [x] ' + label)
    assert not re.search(r'<!--|/(?:Users|home|private|workspace)/|\.local\b|127\.0\.0\.1|localhost|\[ \]', draft)
    assert len(re.findall(r'^\d\. ', draft, flags=re.M)) == 5
    return draft + '\n'


for name in notes:
    text = generate(name)
    (here / name / 'draft.md').write_text(text)
    print(name, len(text), 'characters')
