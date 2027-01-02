"""Project baked atlas GLB triangles in the local east/south plane, in metres."""
import json
import struct
import numpy as np
import shapely as sh


def read_mesh(path):
    # For the deterministic project writer only. Reject transforms, interleaving,
    # extensions and external buffers instead of assuming a generic GLB layout.
    data = path.read_bytes()
    if struct.unpack_from('<4sII', data) != (b'glTF', 2, len(data)):
        raise ValueError('Invalid GLB 2.0 header')
    length, kind = struct.unpack_from('<I4s', data, 12)
    if kind != b'JSON':
        raise ValueError('Expected JSON document')
    doc = json.loads(data[20:20 + length])
    if (doc['nodes'] != [{'mesh': 0}] or len(doc['meshes']) != 1 or len(doc['buffers']) != 1 or
            'uri' in doc['buffers'][0] or doc.get('extensionsUsed')):
        raise ValueError('Expected one untransformed and uncompressed atlas mesh')
    size, section = struct.unpack_from('<I4s', data, 20 + length)
    base = 28 + length
    if (section != b'BIN\x00' or size + base != len(data) or
            not 0 <= size - doc['buffers'][0]['byteLength'] <= 3):
        raise ValueError('Invalid binary chunk')

    def load(index, vector):
        item = doc['accessors'][index]
        view = doc['bufferViews'][item['bufferView']]
        dtype = {5126: '<f4'} if vector else {5123: '<u2', 5125: '<u4'}
        if (item['type'] != ('VEC3' if vector else 'SCALAR') or 'byteStride' in view or
                'sparse' in item or item['componentType'] not in dtype or view['buffer'] != 0):
            raise ValueError('Unexpected accessor')
        if (view.get('byteOffset', 0) < 0 or item.get('byteOffset', 0) < 0 or item['count'] <= 0 or
                view.get('byteOffset', 0) + view['byteLength'] > doc['buffers'][0]['byteLength']):
            raise ValueError('Invalid buffer bounds')
        values = np.frombuffer(data, dtype=dtype[item['componentType']], count=item['count'] * (3 if vector else 1),
                               offset=base + view.get('byteOffset', 0) + item.get('byteOffset', 0))
        if values.nbytes + item.get('byteOffset', 0) > view['byteLength']:
            raise ValueError('Truncated accessor')
        return values.reshape(-1, 3)

    layers = {}
    for primitive in doc['meshes'][0]['primitives']:
        name = doc['materials'][primitive['material']]['name']
        if name in layers or primitive.get('mode', 4) != 4:
            raise ValueError('Expected separate named triangle sets')
        v = load(primitive['attributes']['POSITION'], True)
        idx = load(primitive['indices'], False)
        if idx.max() >= len(v):
            raise ValueError('Missing vertex')
        triangles = v[idx].astype('f8')
        if not np.isfinite(triangles).all():
            raise ValueError('Invalid vertex')
        layers[name] = triangles
    return layers


def above(triangle, cut):
    """Clip a single intersecting face to Y >= cut before dropping Y."""
    points = []
    for i, b in enumerate(triangle):
        a = triangle[i - 1]
        if (a[1] >= cut) != (b[1] >= cut):
            p = a + (b - a) * ((cut - a[1]) / (b[1] - a[1]))
            points.append((p[0], p[2]))
        if b[1] >= cut:
            points.append((b[0], b[2]))
    return points


def shadow(triangles, cut=-np.inf):
    """Orthographic silhouette of surfaces on or above a model-space height."""
    y = triangles[:, :, 1]
    full = np.min(y, axis=1) >= cut
    partial = (~full) & (np.max(y, axis=1) > cut)
    pieces = sh.polygons(triangles[full, :, ::2])
    pieces = list(pieces[sh.area(pieces) > 1e-8])
    for t in triangles[partial]:
        ring = above(t, cut)
        if len(ring) >= 3:
            g = sh.Polygon(ring)
            if g.area > 1e-8:
                pieces.append(g)
    if not pieces:
        return sh.Polygon()
    # Merge in a 1 mm grid to close only numerical seams from the GLB floats.
    return sh.union_all(sh.set_precision(pieces, .001), grid_size=.001)


def local_geometry(feature, stop, latitude):
    """Atlas camera frame, without the 0.5 m map quantization."""
    x, y = stop['at']
    scale = np.array([111320 * np.cos(np.deg2rad(latitude)), -111320])
    obj = sh.geometry.shape(feature['geometry'])
    return sh.transform(obj, lambda coords: (coords - [x, y]) * scale)
