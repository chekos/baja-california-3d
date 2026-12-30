"""Annotate the place-specific description produced by OpenCities' ready script.

This only writes a local review draft. Keep the actual measurements and do not
mark the walking tour or source verification as done by inference.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
REVIEW = ROOT / 'review' / 'upstream'
NOTES = {
    'mexicali': ('The tour starts at the gate to La Chinesca, follows the historic center past the cathedral '
                 'and the old school and ends at Plaza Calafia. The gate spans a road. The map keeps '
                 'the valley’s negative elevations and clips the north edge at the international boundary. '
                 'Check the two first stops separately, 183 m apart.'),
    'tijuana': ('This is an independent proposal. The existing #1291 also covers Tijuana. '
                'The [first public export](https://github.com/chekos/baja-california-3d/blob/'
                '64c155c4f198502ebd6c705698f4a569061d93d1/contributions/opencities/tijuana.patch.gz) '
                'predated both issues. I missed the claim-before-building step. Please decide how to handle the overlap. '
                'This proposal includes no work from the other issue.\n\n'
                'At CECUT the dome, fountain, steps and El Cubo share one campus. The 1988 replica of the Torre de Agua '
                'Caliente is a separate stop from the two high-rise hotel towers. For the latter the published '
                '89.9 m architectural heights supersede the conflicting 110 m OSM tags.'),
    'ensenada': ('Riviera and Caracol stand 171 m apart on different footprints. The waterfront includes the harbor, '
                 'fish market, pier outlines and the municipal plaza. The port authority reports 105 m for the mast. '
                 'The OSM node records 100 m. The modeled height uses the published value.'),
    'playas-de-rosarito': ('The tour links the hotel and traditional market to the park, municipal offices and '
                           'aquatic center. The pier line reflects the mapped alignment. The outer section was reported '
                           'restricted in December 2026. The map makes no claim about current access.'),
}
HEIGHTS = {
    'Las Torres de Agua Caliente': (
        '89.9 m each', '[Grand Hotel](https://www.skyscrapercenter.com/building/grand-hotel-tijuana/49076) '
        'and [Torres de Aguacaliente](https://www.skyscrapercenter.com/building/torres-de-aguacaliente/49075)'),
    'Asta de Ventana al Mar': ('105 m', '[Port authority](https://es.puertoensenada.com.mx/malecon-y-ventana-al-mar)'),
}


def prepare(slug, generated, revision):
    directory = REVIEW / slug
    gate = json.loads((directory / 'gate.json').read_text())
    place = json.loads((ROOT / 'places' / (slug + '.json')).read_text())
    result = gate['officialReady']
    assert re.fullmatch(r'[a-f0-9]{40}', revision)
    pic = 'site.jpg'
    stored = subprocess.check_output(['git', 'show', revision + ':review/upstream/' + slug + '/' + pic], cwd=ROOT)
    assert hashlib.sha256(stored).hexdigest() == gate['pictureSha256'][pic]
    assert gate['place'] == 'mx/' + slug
    text = generated.read_text()
    assert '\n'.join(result['speedTable']) in text
    landmark_list = text.split('## Five landmarks')[1].split('## Heights and sources')[0]
    names = [s['name'] for s in place['stops']]
    assert len(names) == 5 and all(str(i) + '. ' + n in landmark_list for i,n in enumerate(names,1))
    ref = 'https://raw.githubusercontent.com/chekos/baja-california-3d/' + revision + '/review/upstream/' + slug
    intro = 'Addresses #' + gate['issue'].split('/')[-1] + '. ' + NOTES[slug] + '\n\n'
    intro += ('Only `places/mx/' + slug + '/` changes. The five authored models are original MIT work. '
              'See `SOURCES.md` in that folder for the reference links and visual estimates. '
              'Map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. '
              'Elevation via Mapzen Terrain Tiles, USGS and NOAA. Fuente: INEGI, Relieve continental, 2016.')
    if slug != 'tijuana':
        intro += ' Supplemental detections from [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), CDLA-Permissive-2.0.'
    if result['exit'] != 0 or not gate['siteTour']['ok']:
        intro += ('\n\n**Draft under review.** The official speed check failed with software rendering. The camera selected all five models. '
                  'The badge tour remains unverified. See the [check receipt](' + ref + '/gate.json).')
    for label, replacement in [('Anything a reviewer',intro),('Drag in the pictures',
            '![' + place['name'] + ' overview and five detailed selections](' + ref + '/' + pic + ')'),
            ('One or two lines', place['lesson'])]:
        text, changed = re.subn(r'<!-- ' + label + '.*?-->', lambda _: replacement, text, count=1)
        assert changed == 1
    for name in names:
        h, evidence = HEIGHTS.get(name, ('Estimate', 'Visual study in SOURCES.md'))
        row = '| ' + name + ' |  |  | '
        assert row in text
        text = text.replace(row, '| ' + name + ' | ' + h + ' | ' + evidence + ' | ')
    assert not re.search(r'(?<![\w/])/(?:[\w.-]+/)+|file:|localhost|<!--', text)
    assert ('- [x] speed' in text) == (result['exit'] == 0)
    (directory / 'pull-request.md').write_text(text.rstrip() + '\n')
    print('Add ' + place['name'] + ', Baja California', gate['tree'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('slug', choices=NOTES)
    parser.add_argument('generated', type=Path)
    parser.add_argument('revision', help='Full commit ID containing the verified site sheet')
    args = parser.parse_args()
    prepare(args.slug, args.generated, args.revision)
