"""Read only the selected row groups of an HDX GeoParquet repack of Open Buildings.

The S2-4 release, GeoParquet byte ranges and Google's cell-level score table
are pinned separately. The raster support requirement is applied after the
separate height pass in data.mjs, not here. No key or remote compute service.
"""
import csv
from pathlib import Path
import subprocess
import tempfile

from setup import CACHE, PINS, fetch, sha


def part(src, start, piece):
    directory = CACHE / "research"
    directory.mkdir(exist_ok=True, parents=True)
    length = piece["bytes"]
    path = directory / f'{src["cell"]}-{start}-{length}.part'
    if not path.exists():
        end = start + length - 1
        temp = path.with_suffix(".tmp")
        subprocess.run(["curl", "--fail", "--silent", "--show-error", "--proto", "=https",
                        "--range", f"{start}-{end}", "--max-filesize", str(length),
                        "--retry", "2", src["url"], "-o", str(temp)], check=True)
        if sha(temp) != piece["sha256"]:
            raise ValueError("Review the research vector source before updating")
        temp.replace(path)
    if path.stat().st_size != length or sha(path) != piece["sha256"]:
        raise ValueError("Unexpected research outline range")
    return path.read_bytes()


def rows(area, bounds):
    import pyarrow.parquet as pq
    from shapely import from_wkb, get_parts, get_coordinates
    src = PINS["openPolygons"]
    config = area["researchTiles"]
    if config != [src["cell"]]:
        raise ValueError("Expected the pinned S2 coverage")
    score = src["scores"]
    with fetch(Path(score["url"]).name, score["url"], score["sha256"]).open() as csv_file:
        record = next(r for r in csv.DictReader(csv_file) if r["s2_token"] == src["cell"])
        if float(record["confidence_threshold_80%_precision"]) != src["strong"]:
            raise ValueError("Cell score table changed")
    w, s, e, n = bounds
    with tempfile.TemporaryDirectory(dir=CACHE) as tmp:
        path = Path(tmp) / "window.parquet"
        with path.open("wb") as scratch:
            scratch.write(b"PAR1")
            for start, piece in src["ranges"].items():
                scratch.seek(int(start))
                scratch.write(part(src, int(start), piece))
        if path.stat().st_size != src["bytes"]:
            raise ValueError("Check GeoParquet object length")
        with pq.ParquetFile(path, arrow_extensions_enabled=False) as data:
            have = {i for p in src["ranges"].values() for i in p["groups"]}
            for i in range(data.metadata.num_row_groups):
                column = data.metadata.row_group(i).column(2)
                assert column.path_in_schema == "geometry"
                g = column.to_dict()["geo_statistics"]
                if g["xmax"] < w or g["xmin"] > e or g["ymax"] < s or g["ymin"] > n:
                    continue
                if i not in have:
                    raise ValueError(f"Missing row group {i}")
                group = data.read_row_group(i, columns=["confidence", "geometry"])
                for j, (score, geom) in enumerate(zip(group["confidence"], group["geometry"])):
                    value = score.as_py()
                    if value < src["floor"]:
                        continue
                    poly = from_wkb(geom.as_py())
                    west, south, east, north = poly.bounds
                    if west < w or east > e or south < s or north > n or not poly.is_valid:
                        continue
                    for k, part_poly in enumerate(get_parts(poly)):
                        if part_poly.geom_type != "Polygon" or part_poly.interiors:
                            continue
                        key = f'g{src["cell"]}{i:04}{j:05}-{k}'
                        yield key, [get_coordinates(part_poly).tolist()], {"support": value < src["strong"]}
