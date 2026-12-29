"""Validate official México 3D fields offline. Emit a submission only with an approved live URL."""
import argparse
import json
import re
import subprocess
from urllib.parse import urlsplit, parse_qs

from jsonschema import Draft202012Validator
from setup import ROOT, PINS


def prepare(slug, url=None):
    if not re.fullmatch(r"[a-z0-9-]+", slug):
        raise ValueError("Invalid id")
    upstream = ROOT / "work/mx"
    actual = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=upstream, text=True).strip()
    if actual != PINS["upstream"]["mx"]["revision"]:
        raise ValueError("Unreviewed registry revision")
    schema = json.loads((upstream / "spec/city.schema.json").read_text())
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
        print(slug, "draft checked. Only live_url remains pending.")
        return
    p = urlsplit(url)
    if (p.scheme != "https" or p.username or p.password or not p.hostname or "." not in p.hostname
            or re.search(r"\.test$|\.local$|\.example$|\.invalid$|^example\.", p.hostname)
            or parse_qs(p.query).get("lugar") != [slug]):
        raise ValueError("Use an approved HTTPS deep link to this place")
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
    args = parser.parse_args()
    prepare(args.slug, args.approved_url)
