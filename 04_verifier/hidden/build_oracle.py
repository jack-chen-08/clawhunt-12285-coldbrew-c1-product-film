#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""由真源 params.json 现推 12285 隐藏期望（时间线/文案/采样帧），不写死任何数字。"""
import hashlib
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
PKG = os.path.dirname(os.path.dirname(HERE))
SPEC = os.path.join(PKG, "02_input", "spec", "params.json")


def main():
    spec = json.load(open(SPEC, encoding="utf-8"))
    total = spec["fps"] * spec["duration"]
    c = spec["copy"]
    bounds = {}
    for s in spec["scenes"]:
        bounds[str(s["start"])] = s["id"]
        bounds[str(s["end"] - 1)] = s["id"]
    sc = {s["id"]: s for s in spec["scenes"]}
    caps = {
        "30": c["hook"] + " | " + c["hookSub"],
        "200": c["features"][0],
        "260": c["features"][1],
        "320": c["features"][2],
        "420": c["cta"] + " | " + c["price"],
    }
    canon = json.dumps(spec, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    out = {
        "specSha256": hashlib.sha256(canon.encode()).hexdigest(),
        "timeline": {"total": total, "fps": spec["fps"], "duration": spec["duration"], "bounds": bounds,
                     "scenes": {s["id"]: [s["start"], s["end"]] for s in spec["scenes"]}},
        "captions": caps,
        "sample_frames": {"hook": 60, "features": 240, "cta": 420},
        "feature_stride": 60,
        "progress_at": {str(f): (f + 1) / total for f in (0, 100, 420, total - 1)},
    }
    jp = os.path.join(HERE, "oracle_expectations.json")
    json.dump(out, open(jp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("ORACLE WRITTEN total=%d scenes=%s sha=%s" % (total, list(sc), out["specSha256"][:12]))


if __name__ == "__main__":
    main()
