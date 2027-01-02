"""Compare the actual Tijuana meshes against the cited controls at two levels of detail."""
import argparse
import json
from pathlib import Path
import subprocess

import numpy as np
import shapely as sh

from alignment import component, controls
from mesh_plan import local_geometry, read_mesh, shadow
from plates import BASE, RED, MUTED, PAPER, PANEL, INK, MID, TOP, MONO, SERIF, Drawing, Viewport, credit
from setup import ROOT, sha

BASELINE = 'd381232c59105216f6b6f1d0dbf2ab1afb4fcf5d'
STADIUM, TOWER = 'estadio-caliente', 'torre-agua-caliente'
ROOFS = ['w1067732004', 'w1067732003', 'w685700132']
TOWER_WAY = 'w972113425'
NAMES = ('north', 'east', 'south', 'west')


def axis(p):
    x, z = p
    return ('north' if z < 0 else 'south') if abs(x) < abs(z) else ('west' if x < 0 else 'east')


def endpoints(points):
    result = {}
    for side in NAMES:
        group = [p for p in points if axis(p) == side]
        if len(group) != 2:
            raise ValueError(f'Review changed tower vertices at {side}')
        result[side] = sh.Point(np.mean(group, axis=0))
    return result


def arm_plan(layers):
    # In the earlier mesh the curved feet shared the tower material. Recover
    # those faces with the original four-arm frame and 1.32 m extrusion.
    t = layers['Apoyos'] if 'Apoyos' in layers else layers['Estuco']
    v = t.reshape(-1, 3)
    xy = v[:, ::2]
    feet = np.isclose(v[:, 1], .35) & (np.linalg.norm(xy, axis=1) > 11.5)
    points = np.unique(xy[feet], axis=0)
    tips = endpoints(points)
    if 'Apoyos' not in layers:
        a = np.deg2rad(84)
        c, s = np.cos(a), np.sin(a)
        local = t[:, :, ::2] @ np.array([[c, s], [-s, c]])
        d = np.sort(abs(local), axis=2)
        mask = np.isclose(d[:, :, 0], .66, atol=.0001) & (d[:, :, 1] >= 5.2799)
        t = t[np.all(mask, axis=1)]
        if not np.isclose(shadow(t).area, 4 * 1.32 * 7.43, atol=.05):
            raise ValueError('Check old profile extraction')
    return shadow(t), tips


def roof_plan(layers):
    # Isolate horizontal faces at the two nominal roof planes, excluding
    # light towers, all standalone masts, the tiered seats and the pitch.
    t = layers['Cubiertas laterales'] if 'Cubiertas laterales' in layers else layers['Estructura']
    tops = np.logical_or.reduce([np.all(np.isclose(t[:, :, 1], y, atol=.0001), axis=1)
                                for y in (19.12, 27.12)])
    surfaces = sh.get_parts(shadow(t[tops]))
    if len(surfaces) != 3:
        raise ValueError('Expected exactly three side roofs')
    return surfaces


def compare(folder, lod, refs):
    base = folder / 'dist/data/tijuana'
    manifest = json.loads((folder / 'review/tijuana/assets.json').read_bytes())
    records = {s['id']: s['levels'][lod] for s in manifest['assets']}
    hashes = {}
    layers = {}
    for stop in (TOWER, STADIUM):
        path = base / stop / f'lod{lod}.glb'
        hashes[stop] = sha(path)
        if hashes[stop] != records[stop]['sha256']:
            raise ValueError(f'Rebuild {stop} at {folder}')
        layers[stop] = read_mesh(path)
    arms, tips = arm_plan(layers[TOWER])
    tower = refs[TOWER_WAY]
    corners = np.array(tower.exterior.coords[:-1])
    mapped = endpoints(corners[np.linalg.norm(corners, axis=1) > 12])
    errors = {k: round(tips[k].distance(mapped[k]), 4) for k in NAMES}
    roofs = roof_plan(layers[STADIUM])
    pairs = {}
    selected = set()
    for key in ROOFS:
        g = refs[key]
        idx = min(range(len(roofs)), key=lambda i: roofs[i].centroid.distance(g.centroid))
        selected.add(idx)
        pairs[key] = component(roofs[idx], g, [key])
    if len(selected) != len(ROOFS):
        raise ValueError('Ambiguous roof assignment')
    data = dict(glbSha256=hashes, endMidpointErrorM=errors, sideRoofs=pairs)
    return data, dict(arms=arms, tips=tips, targets=mapped, roofs=sh.union_all(roofs))


def draw(refs, results):
    svg = Drawing(1102, 'Dos ajustes en Tijuana', 'Comparación de las bases de la Torre de Agua Caliente '
                  'y de tres cubiertas laterales del Estadio Caliente con las mismas referencias de OpenStreetMap.')
    svg.label(23, 33, 'BAJA CALIFORNIA 3D    /    TIJUANA', 15, RED, MONO, True)
    svg.label(23, 81, 'Dos ajustes en Tijuana', 35, INK, SERIF, True)
    svg.path('M24 115h27', RED, 2.6)
    svg.label(62, 121, 'OpenStreetMap', 17)
    svg.rect(282, 104, 23, 16, TOP)
    svg.label(316, 120, 'Pieza de la maqueta', 17)
    for y, key, title, ref_ids, scale, cx, cz in [
            (175, 'arms', 'Torre de Agua Caliente', [TOWER_WAY], 7.65, 0, 0),
            (615, 'roofs', 'Estadio Caliente', ROOFS, 1.02, 3.5, 8.5)]:
        svg.label(23, y, title, 25, INK, SERIF, True)
        svg.label(557, y, 'NORTE ↑', 14, MUTED, MONO, True, 'end')
        for slot, label, model in [(23, 'ANTES', results['before']), (296, 'AHORA', results['after'])]:
            svg.label(slot, y+32, label, 16, MUTED, MONO, True)
            svg.rect(slot, y+45, 261, 255, PANEL)
            p = Viewport(scale, slot + 130.5 - scale*cx, y + 172.5 - scale*cz)
            if key == 'roofs':
                svg.path(p.display(refs['w415386530']), 'none', 0, BASE)
                svg.path(p.display(refs['w1067728914']), 'none', 0, MID)
            svg.path(p.display(model[key]), 'none', 0, TOP)
            for rid in ref_ids:
                svg.path(p.display(refs[rid]), RED, 1.55)
            if key == 'arms':
                for side in NAMES:
                    svg.dot(*p.xy(*model['tips'][side].coords[0]), 4, INK, PAPER, 1.4)
                    svg.dot(*p.xy(*model['targets'][side].coords[0]), 5, 'none', RED, 1.8)
            size = 5 if key == 'arms' else 50
            svg.ruler(slot+8, y+328, size, size*scale)
        if key == 'arms':
            svg.label(23, y+378, 'El punto oscuro marca el extremo de cada apoyo.', 17)
            svg.label(23, y+403, 'El aro rojo muestra el centro del borde cartografiado.', 17)
        else:
            svg.label(23, y+378, 'Los dos edificios del oeste se desplazan unos 18 m.', 17)
            svg.label(23, y+403, 'La cubierta del este sigue la curva de las gradas.', 17)
    credit(svg, 1060)
    return svg.end()


def run(before, out):
    if subprocess.check_output(['git', '-C', before, 'rev-parse', 'HEAD'], text=True).strip() != BASELINE:
        raise ValueError(f'Expected a clean checkout of {BASELINE}')
    subprocess.run(['git', '-C', before, 'diff', '--exit-code', 'HEAD', '--', 'review/tijuana/assets.json'], check=True)
    area = json.loads((ROOT / 'places/tijuana.json').read_bytes())
    features = controls()
    refs = {}
    for stop in area['stops']:
        if stop['id'] in (TOWER, STADIUM):
            for key in [stop['osm'], *stop.get('replace', [])]:
                refs[key] = local_geometry(features[key], stop, area['center'][1])
    report = dict(version=1, before=BASELINE, referenceFrame='east, south in metres',
                  basis='Same OSM drawing used in construction. No independent survey.',
                  attribution='© OpenStreetMap contributors · ODbL 1.0', tower=TOWER_WAY, levels=[])
    for lod in range(2):
        stats, views = {}, {}
        for name, path in [('before', before), ('after', ROOT)]:
            stats[name], views[name] = compare(path, lod, refs)
        if max(stats['after']['endMidpointErrorM'].values()) > .001:
            raise ValueError('Tower supports miss the mapped ends')
        for pair in stats['after']['sideRoofs'].values():
            if pair['centroidSeparationM'] > .002 or pair['intersectionOverUnion'] < .999:
                raise ValueError('Roof plan differs from mapped surface')
        report['levels'].append(stats)
    out.mkdir(exist_ok=True, parents=True)
    plate = out / 'tijuana-ajustes.svg'
    plate.write_text(draw(refs, views))
    report['svgSha256'] = sha(plate)
    (out / 'ajustes.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    for name, values in stats.items():
        print(name, values['endMidpointErrorM'])
        print(name, {k: v['centroidSeparationM'] for k, v in values['sideRoofs'].items()})


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('before', type=Path)
    cli.add_argument('--record', action='store_true')
    args = cli.parse_args()
    run(args.before, ROOT / ('review' if args.record else 'work') / 'alignment')
