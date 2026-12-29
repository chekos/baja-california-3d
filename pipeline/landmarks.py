"""Check México 3D landmark folders without posting anything or fetching schema files."""
import argparse
import json
import re
from pathlib import Path
from subprocess import check_output

from jsonschema import Draft202012Validator

from setup import ROOT, PINS


def stage(area, *, write=False):
    if not re.fullmatch(r"[a-z0-9-]+", area):
        raise ValueError(area)
    mx = ROOT / "work/mx"
    if check_output(["git", "rev-parse", "HEAD"], cwd=mx, text=True).strip() != PINS["upstream"]["mx"]["revision"]:
        raise ValueError("Unexpected México 3D revision")
    schema = json.loads((mx / "spec/landmark.schema.json").read_text())
    assert schema["properties"]["center"] == {"$ref": "city.schema.json#/properties/center"}
    schema["properties"]["center"] = json.loads((mx / "spec/city.schema.json").read_text())["properties"]["center"]
    validator = Draft202012Validator(schema)
    record = json.loads((ROOT / "review" / area / "assets.json").read_text())
    for asset in record["assets"]:
        folder = ROOT / "dist/data" / area / asset["id"]
        target = ROOT / "landmarks" / ("baja-" + area) / asset["id"]
        if "height_source" not in asset:
            if (folder / "manifest.json").exists() or (target / "manifest.json").exists():
                raise ValueError(f"Unexpected published height for {asset['id']}")
            continue
        metadata = json.loads((folder / "manifest.json").read_text())
        validator.validate(metadata)
        for key in metadata:
            if metadata[key] != asset[key]:
                raise ValueError(f"Unexpected {key} for {asset['id']}")
        for name in ["manifest.json", "lod0.glb", "lod1.glb"]:
            path = target / name
            data = (folder / name).read_bytes()
            if write:
                target.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            if path.read_bytes() != data:
                raise ValueError(f"Rebuild {path} with --write after reviewing the source")
        print("Schema and packaged assets match", area, asset["id"], metadata["height_m"], "m")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("area")
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    stage(args.area, write=args.write)
