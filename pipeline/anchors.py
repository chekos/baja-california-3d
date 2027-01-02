"""Record reviewed OSM objects without mapper names, changeset IDs or contact tags."""
import argparse
import json
from pathlib import Path

import osmium

from setup import ROOT, PINS, extract_for


def collect(path, area):
    by_stop = {}
    for stop in area["stops"]:
        keys = [stop["osm"], *stop.get("replace", []), *stop.get("named", [])]
        if not all(key[:1] in {"w", "n"} and key[1:].isdigit() for key in keys):
            raise ValueError("Expected OSM way or node IDs")
        by_stop[stop["id"]] = list(dict.fromkeys(keys))
    wanted = set(k for keys in by_stop.values() for k in keys)
    versions = {}
    for letter, kind in [("w", osmium.osm.WAY), ("n", osmium.osm.NODE)]:
        ids = sorted(int(k[1:]) for k in wanted if k.startswith(letter))
        if not ids:
            continue
        for item in osmium.FileProcessor(path, kind).with_filter(osmium.filter.IdFilter(ids)):
            key = letter + str(item.id)
            versions[key] = {"version": item.version, "edited": item.timestamp.isoformat().replace("+00:00", "Z")}
    if set(versions) != wanted:
        raise ValueError("Check source IDs " + str(sorted(set(versions) ^ wanted)))
    return {"version": 1, "area": area["id"], "osm": PINS["stateExtracts"][area["extract"]] if area.get("extract") else PINS["osm"],
            "note": "Last edit of each object in the extract. Moving an individual node can alter a way without updating the way version. These dates do not establish construction or survey dates.",
            "stops": by_stop, "objects": dict(sorted(versions.items()))}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("place", type=Path)
    parser.add_argument("--record", action="store_true")
    args = parser.parse_args()
    area = json.loads(args.place.read_text())
    _, path = extract_for(area)
    result = collect(path, area)
    out = ROOT / "sources" / area["id"] / "anchors.json"
    if args.record:
        out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    if result != json.loads(out.read_text()):
        raise ValueError("Source feature versions changed. Inspect the new extract.")
    print(area["id"], len(result["objects"]), "anchor or related objects verified")


if __name__ == "__main__":
    main()
