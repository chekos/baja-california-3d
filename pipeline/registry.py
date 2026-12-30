"""Validate official México 3D fields offline. Emit a submission only with an approved live URL."""
import argparse
import json
import re
import subprocess
from urllib.parse import urlsplit

from jsonschema import Draft202012Validator
from setup import ROOT, PINS


RELEASE = 'e1d3b81b5b347595acfcbc90ef8973abde2decb1'
PROJECT = 'https://github.com/chekos/baja-california-3d'
AREAS = ['tijuana', 'mexicali', 'ensenada', 'playas-de-rosarito', 'valle-de-guadalupe']


def release_data(path):
    return json.loads(subprocess.check_output(['git', 'show', RELEASE + ':' + path], cwd=ROOT))


def card(slug):
    """Prepare a draft from the exact standalone atlas revision, with its actual denominators."""
    if slug not in AREAS:
        raise ValueError('Unreviewed release area')
    original = release_data(f'contributions/mexico-3d/baja-{slug}.draft.json')
    place = release_data(f'places/{slug}.json')
    manifest = release_data('review/tijuana-extension/tijuana.json' if slug == 'tijuana'
                            else f'review/{slug}/assets.json')
    x, y = place['center']
    west, south, east, north = manifest['bbox']
    if not (west < x < east and south < y < north):
        raise ValueError('The proposed center is outside its map')
    data = original.copy()
    if place['center'] != original['center']:
        raise ValueError('Review the center')
    data['name'] = original['name'] + ' · Baja California 3D'
    data['repo_url'] = PROJECT + '/tree/' + RELEASE
    data['summary'] += ' WebGL 2 para las maquetas y mapa 2D alternativo.'
    if slug == 'tijuana':
        areas = [manifest, release_data('review/tijuana-extension/tijuana-playas.json')]
        # Distinct map windows. Do not count the historic interpretation as an extra stop.
        coast = release_data('extensions/tijuana/playas.json')
        if areas[1]['bbox'][2] >= areas[0]['bbox'][0]:
            raise ValueError('Recount overlapping map windows')
        data['stats'] = {
            'Huellas en dos sectores': sum(a['stats']['footprints'] for a in areas),
            'Tramos en dos sectores': sum(a['stats']['roads'] for a in areas),
            'Paradas': areas[0]['stats']['models'] + len(coast['stops']),
        }
        data['summary'] = ('Del CECUT al Mercado Hidalgo y Plaza Río. Compara dos épocas de El Toreo y recorre '
                           '1,186 m del malecón en Playas. WebGL 2 para las maquetas y mapa 2D alternativo.')
    else:
        stats = manifest['stats']
        expected = {'Edificios en la capa base': stats['footprints'],
                    'Tramos viales': stats['roads'], 'Paradas': len(place['stops'])}
        if original['stats'] != expected:
            raise ValueError('Recheck published quantities for ' + slug)
        if slug == 'valle-de-guadalupe':
            data['summary'] = (f"Atlas regional de {stats['landscape']['localities']} localidades y "
                               f"{stats['landscape']['vineyards']} polígonos de viñedo en OSM. "
                               'La línea del programa sectorial de 2018 es aproximada. WebGL 2 para las maquetas y mapa 2D alternativo.')
            data['stats'] = {'Polígonos de viñedo': stats['landscape']['vineyards'],
                             'Localidades de referencia': stats['landscape']['localities'],
                             'Paradas': len(place['stops'])}
    return data


def approve_link(url, slug):
    """Check syntax only. Public access and ownership must be reviewed independently."""
    if slug not in AREAS:
        raise ValueError('Unreviewed release area')
    p = urlsplit(url)
    host = p.hostname or ''
    if (not re.fullmatch(r'(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}', host)
            or re.search(r'\.(test|invalid|local|example|localhost)$|(^|\.)example\.(com|net|org)$', host)
            or url != 'https://' + host + '/?lugar=' + slug):
        raise ValueError('Use only the approved public HTTPS origin with /?lugar=' + slug)


def prepare(slug, url=None, release=False, show=False):
    if not re.fullmatch(r"[a-z0-9-]+", slug):
        raise ValueError("Invalid id")
    upstream = ROOT / "work/mx"
    actual = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=upstream, text=True).strip()
    if actual != PINS["upstream"]["mx"]["revision"]:
        raise ValueError("Unreviewed registry revision")
    schema = json.loads((upstream / "spec/city.schema.json").read_text())
    if release:
        data = card(slug)
    else:
        data = json.loads((ROOT / f"contributions/mexico-3d/baja-{slug}.draft.json").read_text())
    if data["id"] != "baja-" + slug or data.get("live_url") is not None:
        raise ValueError("Expected a matching unpublished draft")
    if (upstream / "cities" / (data["id"] + ".json")).exists():
        raise ValueError("An entry already exists")
    validator = Draft202012Validator(schema)
    if not url:
        errors = list(validator.iter_errors(data))
        if [list(e.path) for e in errors] != [["live_url"]]:
            raise ValueError([e.message for e in errors])
        print(json.dumps(data, ensure_ascii=False, indent=2) if show else slug + " draft checked. Only live_url remains pending.")
        return
    if show:
        raise ValueError('Review an unpublished draft separately from exporting a link')
    approve_link(url, slug)
    data["live_url"] = url
    validator.validate(data)
    target = ROOT / "work/exports/mexico-3d/cities" / (data["id"] + ".json")
    target.parent.mkdir(exist_ok=True, parents=True)
    target.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    print(target)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("slug")
    parser.add_argument("--approved-url")
    parser.add_argument("--release", action="store_true", help="Use the checked Tijuana expansion and four other release chapters")
    parser.add_argument("--show", action="store_true", help="Print unpublished JSON for review")
    args = parser.parse_args()
    prepare(args.slug, args.approved_url, args.release, args.show)
