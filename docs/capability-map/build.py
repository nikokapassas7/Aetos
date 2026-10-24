#!/usr/bin/env python3
"""Build the Aetos Flow capability map page from status.json.

Usage: python3 docs/capability-map/build.py [OUT_HTML]
Default output: /tmp/aetos-capability-map.html. Then publish OUT_HTML with the
Artifact tool to the map's URL (see README.md). Validates status.json first.
"""
import json, pathlib, sys

here = pathlib.Path(__file__).parent
data = json.loads((here / "status.json").read_text())
valid = set(data["statuses"])
ids = set()
for a in data["areas"]:
    for f in a["features"]:
        assert f["status"] in valid, f"{f['id']}: bad status {f['status']}"
        assert f["id"] not in ids, f"duplicate id {f['id']}"
        ids.add(f["id"])
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/aetos-capability-map.html")
payload = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
html = (here / "template.html").read_text().replace("/*__DATA__*/null", payload)
out.write_text(html)
n = len(ids)
by = {s: sum(f["status"] == s for a in data["areas"] for f in a["features"]) for s in valid}
print(f"wrote {out} ({n} features: {by})")
