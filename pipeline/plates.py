"""Static, self-contained, north-up SVGs. No fonts, scripts or tile services required."""
from html import escape
import math

import shapely as sh

INK, MUTED, RED = '#153e39', '#455c56', '#b1341c'
PAPER, PANEL, RULE = '#faf7ef', '#eff1e9', '#cbd6ca'
BASE, MID, TOP = '#d4d7bd', '#83b3a7', '#296d65'
BLUE = '#395574'
MONO = 'monospace'
SANS = 'sans-serif'
SERIF = 'serif'
WIDTH = 580
CARD = 538


def num(v):
    return f'{v:.1f}'.rstrip('0').rstrip('.')


class Drawing:
    def __init__(self, height, title, description):
        self.svg = [
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{height}" '
            f'viewBox="0 0 {WIDTH} {height}" role="img" aria-labelledby="title desc" xml:lang="es">',
            f'<title id="title">{escape(title)}</title><desc id="desc">{escape(description)}</desc>',
            '<g stroke-linejoin="round" stroke-linecap="round">',
            f'<rect width="{WIDTH}" height="{height}" fill="{PAPER}"/>',
        ]

    def label(self, x, y, value, size=17, color=INK, family=SANS, bold=False, anchor='start'):
        self.svg.append(f'<text x="{num(x)}" y="{num(y)}" fill="{color}" font-size="{size}" '
                        f'font-family="{family}" font-weight="{700 if bold else 400}" '
                        f'text-anchor="{anchor}">{escape(value)}</text>')

    def rect(self, x, y, w, h, color):
        self.svg.append(f'<rect x="{num(x)}" y="{num(y)}" width="{num(w)}" height="{num(h)}" fill="{color}"/>')

    def path(self, d, color, w=1, fill='none', dashed=False):
        dash = ' stroke-dasharray="6 5"' if dashed else ''
        self.svg.append(f'<path d="{d}" fill="{fill}" fill-rule="evenodd" stroke="{color}" '
                        f'stroke-width="{w}"{dash}/>')

    def dot(self, x, y, r, fill, color='none', width=1):
        self.svg.append(f'<circle cx="{num(x)}" cy="{num(y)}" r="{r}" fill="{fill}" '
                        f'stroke="{color}" stroke-width="{width}"/>')

    def mark(self, x, y):
        d = f'M{num(x-7)} {num(y)}h14M{num(x)} {num(y-7)}v14'
        self.path(d, PAPER, 5)
        self.path(d, INK, 2.5)

    def north(self, x, y):
        self.label(x, y, 'N', 15, INK, MONO, True, 'middle')
        self.path(f'M{x} {y+5}l-7 23 7 -5 7 5Z', INK, 1, INK)
        self.path(f'M{x} {y+9}v12l4 3Z', PAPER, 1, PAPER)

    def ruler(self, x, y, units, size):
        self.rect(x-8, y-22, size+18, 40, PAPER)
        self.label(x, y-4, f'{units:g} m', 15, INK, MONO, True)
        self.rect(x, y+3, size, 5, INK)
        self.rect(x+size/2, y+4, size/2-1, 3, PAPER)

    def end(self):
        return '\n'.join(self.svg + ['</g></svg>', ''])


class Viewport:
    """One plan-space transform, shared by all comparison layers."""

    def __init__(self, scale, x0, y0):
        self.scale, self.x0, self.y0 = scale, x0, y0

    def xy(self, x, y):
        return self.x0 + x*self.scale, self.y0 + y*self.scale

    def coords(self, points):
        return 'M' + ' '.join(f'{num(u)} {num(v)}' for u, v in (self.xy(*p) for p in points))

    def trace(self, geometry):
        if geometry.is_empty:
            return ''
        if geometry.geom_type == 'Polygon':
            return ''.join(self.coords(r.coords[:-1]) + 'Z' for r in (geometry.exterior, *geometry.interiors))
        if geometry.geom_type in ('LinearRing', 'LineString'):
            return self.coords(geometry.coords)
        if geometry.geom_type == 'Point':
            return ''
        return ''.join(self.trace(g) for g in geometry.geoms)

    def display(self, geometry):
        return self.trace(geometry.simplify(.18/self.scale, preserve_topology=True))


class Plan(Viewport):
    def __init__(self, row, x, y, w, h, hero=False):
        self.row = row
        r = row['record']
        shapes = [row['bands'][0]]
        # Include all buildings and the named primary extent. Long paths,
        # vineyard parcels and river traces must not set the scale of the site.
        shapes += [ref for k, ref in row['refs'].items() if k == r['primary'] or row['roles'][k] == 'building']
        a, b, c, d = sh.total_bounds(shapes)
        self.scale = 2.36 if hero else min((w-106)/(c-a), (h-54)/(d-b))
        self.x0 = x + w/2 - (c+a)*self.scale/2
        self.y0 = y + h/2 - (d+b)*self.scale/2
        self.frame = x, y, w, h
        self.clip = sh.box((x-self.x0)/self.scale, (y-self.y0)/self.scale,
                           (x+w-self.x0)/self.scale, (y+h-self.y0)/self.scale)
        order = 10**math.floor(math.log10(104/self.scale))
        self.bar = max(v*order for v in (1, 2, 5) if v*order*self.scale <= 104)

    def scale_position(self):
        # Keep the scale out of the silhouette, including low steps, and off
        # the mapped lines. For some sites the lower left is part of the pier.
        x, y, w, h = self.frame
        width = self.bar * self.scale
        avoid = [self.row['bands'][0]]
        avoid += [g.boundary if g.geom_type == 'Polygon' else g for g in self.row['refs'].values()]
        for offset in (25, h-33, 77, h-90, h/2):
            v = y + h - offset
            for u in (x+15, x+w-17-width):
                if v < y+80 and u > x+w/2:
                    continue
                label = sh.box((u-12-self.x0)/self.scale, (v-26-self.y0)/self.scale,
                               (u+width+14-self.x0)/self.scale, (v+22-self.y0)/self.scale)
                if not any(label.intersects(g) for g in avoid):
                    return u, v
        raise ValueError('No free space for scale at ' + self.row['record']['id'])

    def draw(self, svg, name, hero=False):
        x, y, w, h = self.frame
        step = self.bar*self.scale/4
        svg.svg.append(f'<defs><pattern id="dots-{name}" x="{num(self.x0)}" y="{num(self.y0)}" '
                       f'width="{num(step)}" height="{num(step)}" patternUnits="userSpaceOnUse">'
                       '<circle cx="1" cy="1" r="0.8" fill="#bdcabc"/></pattern>'
                       f'<clipPath id="clip-{name}"><rect x="{x}" y="{y}" width="{w}" height="{h}"/></clipPath></defs>')
        svg.rect(x, y, w, h, PANEL)
        svg.rect(x, y, w, h, 'url(#dots-' + name + ')')
        svg.svg.append(f'<g clip-path="url(#clip-{name})">')
        for band, color in zip(self.row['bands'], [BASE, MID, TOP]):
            svg.path(self.display(band), 'none', 0, color)
        if hero:
            for key, color in [('Domo', '#ebbd72'), ('Vasos de la fuente', '#438ea7'), ('El Cubo', '#de7353')]:
                svg.path(self.display(self.row['parts'][key]), INK, 1.2, color)
        record = self.row['record']
        visible = []
        for k in reversed(list(self.row['refs'])):
            shape = self.row['refs'][k]
            role = self.row['roles'][k]
            if role == 'point':
                svg.dot(*self.xy(shape.x, shape.y), 11, PAPER, RED, 2.5)
                visible.append(k)
                continue
            # Clip the boundary, not the polygon. No artificial closing lines
            # along the frame, even for very large contextual polygons.
            line = (shape.boundary if role != 'line' else shape).intersection(self.clip)
            if not line.is_empty:
                d = self.display(line)
                if d:
                    context = k != record['primary'] and role in ('site', 'line')
                    svg.path(d, PAPER, 3.6 if context else 4, dashed=context)
                    svg.path(d, BLUE if context else RED, 1.7 if context else 2.2, dashed=context)
                    visible.append(k)
        svg.mark(*self.xy(0, 0))
        svg.svg.append('</g>')
        svg.north(x+w-22, y+23)
        svg.ruler(*self.scale_position(), self.bar, self.bar*self.scale)
        return dict(visible=visible[::-1], scaleBarM=self.bar, unitsPerM=round(self.scale, 6),
                    origin=[round(self.x0, 2), round(self.y0, 2)])


def credit(svg, y):
    svg.rect(23, y-24, WIDTH-46, 1, RULE)
    svg.label(23, y, '© OpenStreetMap contributors · ODbL 1.0', 15, MUTED)
    svg.label(557, y, 'chekos', 16, INK, SERIF, True, 'end')
    svg.label(23, y+22, 'Baja California 3D   /   Maquetas interpretativas', 14, MUTED)
    svg.label(557, y+22, 'OSM · 23.12.2026', 14, MUTED, MONO, False, 'end')


NOTES = {
    'tijuana': {
        'cecut': 'Los dos vasos de la fuente se abren al poniente.',
        'casa-de-la-cultura': 'La escalinata del pórtico se proyecta hacia el frente.',
        'torre-agua-caliente': 'La silueta reúne el remate, los balcones y la base.',
        'las-torres': 'La cruz cae en la base común, entre ambas torres.',
        'estadio-caliente': 'Compara el eje de la cancha con el de las gradas.',
    },
    'mexicali': {
        'arco': 'En planta se superponen los tres niveles de aleros.',
        'catedral': 'Busca el volumen alto del campanario.',
        'cuauhtemoc': 'Las aulas y las galerías rodean el patio.',
        'rectoria': 'Los balcones sobresalen del cuerpo de la fachada.',
        'calafia': 'El círculo interior delimita el ruedo.',
    },
    'ensenada': {
        'riviera': 'El Salón Casino se reconoce por sus ocho lados.',
        'caracol': 'La cruz queda a 0.43 m del entrante del edificio.',
        'asta': 'OSM ubica el asta. La plaza es una interpretación.',
        'mercado': 'Una cubierta común reúne los puestos.',
        'aduana': 'Dos escaleras se proyectan delante del pórtico.',
    },
    'playas-de-rosarito': {
        'hotel': 'La línea del muelle continúa hacia el mar.',
        'mercado': 'Los pasillos guían la distribución de los puestos.',
        'parque': 'Las huellas históricas pueden haber cambiado.',
        'palacio': 'La escalinata prolonga el eje del acceso.',
        'acuatico': 'La cubierta abarca la alberca y las gradas.',
    },
    'valle-de-guadalupe': {
        'museo': 'Las dos alas se abren en V hacia la explanada.',
        'liceaga': 'La nave cambia de dirección junto al jardín.',
        'porvenir': 'Seis caminos llegan al circuito central.',
        'ruso': 'OSM aporta un punto. La planta es aproximada.',
        'cetto': 'Distingue las naves largas y los depósitos redondos.',
    },
}
ROLE = {'building': 'Edificio', 'point': 'Punto', 'site': 'Recinto'}


def plate(area, rows):
    height = 205 + CARD * len(rows) + 65
    label = area['name']
    description = 'Planos de las maquetas comparados con OpenStreetMap. ' + ' · '.join(
        row['record']['name'] for row in rows)
    svg = Drawing(height, label + ' en planta', description)
    svg.label(23, 33, 'BAJA CALIFORNIA 3D    /    EN PLANTA', 15, RED, MONO, True)
    svg.label(557, 33, f"{area['order']:02d}", 17, RED, MONO, True, 'end')
    svg.label(23, 79, label, 36, INK, SERIF, True)
    for x, color, text in [(23, BASE, 'Maqueta'), (181, MID, 'Desde 2 m'), (360, TOP, 'Zona superior')]:
        svg.rect(x, 102, 23, 17, color)
        svg.label(x+31, 117, text, 17, INK, SANS, True)
    svg.path('M24 145h27', RED, 2.7)
    svg.label(61, 151, 'OSM', 17)
    svg.path('M181 145h27', BLUE, 2, dashed=True)
    svg.label(218, 151, 'Entorno', 17)
    svg.mark(370, 145)
    svg.label(390, 151, 'Anclaje', 17)
    svg.label(23, 182, 'Cada planta tiene su propia escala. El norte queda arriba.', 16, MUTED)
    for i, row in enumerate(rows):
        y = 205 + i * CARD
        r = row['record']
        osm = r['primary']
        kind = ROLE[row['roles'][osm]]
        svg.svg.append(f'<g id="stop-{r["id"]}"><title>{escape(r["name"])}</title>')
        svg.rect(23, y, 534, 1, RULE)
        svg.label(23, y+38, f'{i+1:02d}', 20, RED, MONO, True)
        svg.label(66, y+38, r['name'], 26, INK, SERIF, True)
        svg.label(23, y+70, f'{kind} · {osm}', 15, MUTED, MONO)
        lng, lat = r['lonLat']
        svg.label(557, y+70, f'{lat:.5f}° N   {abs(lng):.5f}° O', 15, MUTED, MONO, False, 'end')
        plan = Plan(row, 23, y+88, 534, 381)
        r['plate'] = plan.draw(svg, r['id'])
        svg.label(23, y+504, NOTES[area['id']][r['id']], 17)
        svg.svg.append('</g>')
    credit(svg, height-42)
    return svg.end()


def leader(svg, plan, text, x, y, points, end=False):
    coords = [*points[:-1], plan.xy(*points[-1])]
    d = 'M' + ' '.join(f'{num(u)} {num(v)}' for u, v in coords)
    svg.path(d, PAPER, 4.2)
    svg.path(d, INK, 1.65)
    svg.dot(*coords[-1], 3.5, INK, PAPER, 1.6)
    svg.label(x, y, text, 18, INK, SANS, True, 'end' if end else 'start')


def campus(row):
    svg = Drawing(892, 'El CECUT en planta',
                  'Al oeste del Domo están los dos vasos de la fuente. Al norte queda la sala. '
                  'El Museo de las Californias ocupa el ala este y El Cubo está al sur.')
    svg.label(23, 33, 'BAJA CALIFORNIA 3D    /    TIJUANA', 15, RED, MONO, True)
    svg.label(557, 33, '01', 17, RED, MONO, True, 'end')
    svg.label(23, 79, 'El CECUT en planta', 37, INK, SERIF, True)
    svg.label(23, 110, 'Maqueta del conjunto y contornos de OpenStreetMap', 18, MUTED)
    plan = Plan(row, 23, 134, 534, 505, True)
    row['record']['campusPlate'] = plan.draw(svg, 'cecut', True)
    leader(svg, plan, 'Sala', 45, 192, [(94, 186), (155, 186), (31, -62)])
    leader(svg, plan, 'Domo', 45, 258, [(112, 252), (142, 252), (-4, -9)])
    leader(svg, plan, 'Fuente', 45, 463, [(80, 444), (80, 386), (-29, -13)])
    leader(svg, plan, 'El Cubo', 537, 585, [(449, 579), (407, 579), (55, 69)], True)
    leader(svg, plan, 'Museo', 514, 192, [(502, 202), (502, 280), (90, -28)], True)
    svg.path('M24 671h27', RED, 2.7)
    svg.label(61, 677, 'OSM', 17)
    svg.rect(160, 661, 24, 17, MID)
    svg.label(195, 677, 'Maqueta', 17)
    svg.mark(354, 671)
    svg.label(375, 677, 'Anclaje del Domo', 17)
    svg.label(23, 722, 'El Domo dentro de la huella', 24, INK, SERIF, True)
    svg.label(23, 753, 'La esfera de la maqueta mide unos 36 m de diámetro.', 17)
    svg.label(23, 778, 'El contorno de OSM abarca unos 44 m. No confirma', 17)
    svg.label(23, 803, 'el diámetro real de la esfera ni la altura del edificio.', 17)
    credit(svg, 850)
    return svg.end()
