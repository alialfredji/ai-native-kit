#!/usr/bin/env python3
"""Deterministic anomaly watcher. Invokes Claude only when a band is breached.

Stateless and headless: run from a scheduled CI job, a monitoring webhook, or cron.
    python3 ai/maintain/watch.py --dry-run           # print what would happen (default)
    python3 ai/maintain/watch.py --execute           # actually call claude / gh / runbooks
    python3 ai/maintain/watch.py --json              # machine-readable summary

Detection: rolling baseline (mean, stdev) over `baseline_days`, then on the most recent
`eval_points`, Western Electric rules:
    R1  one point beyond 3 sigma                    -> tier 3 (spike)
    R2  2 of 3 consecutive beyond 2 sigma, same side -> tier 2 (drift)
    R3  4 of 5 consecutive beyond 1 sigma, same side -> tier 2 (drift)
    R4  8 consecutive on the same side of the mean   -> tier 2 (drift)
    any point beyond 2 sigma -> tier 2, beyond 1 sigma -> tier 1
Only the "bad" side (bands.yaml `direction`) counts.
Python 3.8+, standard library only.
"""
import argparse
import csv
import json
import os
import shlex
import statistics
import subprocess
import sys
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "ai", "maintain", "out")

READ_ONLY_TOOLS = "Read,Grep,Glob,Bash(gh run view:*),Bash(git log:*),Bash(git show:*)"
INTENT_TOOLS = READ_ONLY_TOOLS + ",Write(intent/**),Write(docs/lessons/**),Bash(./ai/scripts/new-work.sh:*)"


# ---------- tiny YAML subset loader (mappings, lists of mappings, scalars, comments) ----------
def _scalar(v):
    v = v.strip()
    if v.startswith(("'", '"')) and v.endswith(v[0]):
        return v[1:-1]
    for cast in (int, float):
        try:
            return cast(v)
        except ValueError:
            pass
    return {"true": True, "false": False, "null": None, "": None}.get(v.lower(), v)


def load_yaml(text):
    lines = []
    for raw in text.splitlines():
        line = raw.split(" #", 1)[0].rstrip() if not raw.lstrip().startswith("#") else ""
        if line.strip():
            lines.append((len(line) - len(line.lstrip()), line.strip()))

    def parse(i, indent):
        if lines[i][1].startswith("- "):
            out = []
            while i < len(lines) and lines[i][0] == indent and lines[i][1].startswith("- "):
                item_indent = indent + 2
                lines[i] = (item_indent, lines[i][1][2:])
                item, i = parse(i, item_indent)
                out.append(item)
            return out, i
        out = {}
        while i < len(lines) and lines[i][0] == indent:
            key, _, val = lines[i][1].partition(":")
            i += 1
            if val.strip():
                out[key.strip()] = _scalar(val)
            elif i < len(lines) and lines[i][0] > indent:
                out[key.strip()], i = parse(i, lines[i][0])
            else:
                out[key.strip()] = None
        return out, i

    return parse(0, lines[0][0])[0] if lines else {}


# ---------- detection ----------
def read_series(path):
    with open(os.path.join(ROOT, path)) as f:
        rows = [(datetime.fromisoformat(r["timestamp"]), float(r["value"])) for r in csv.DictReader(f)]
    return sorted(rows)


def classify(series, cfg, now=None):
    """Return dict(tier, rules, mean, sd, latest, z)."""
    eval_n = int(cfg.get("eval_points", 8))
    days = int(cfg.get("baseline_days", 30))
    recent = series[-eval_n:]
    if not recent:
        return {"tier": 0, "rules": ["no data"]}
    cutoff = recent[0][0] - timedelta(days=days)
    base = [v for t, v in series[:-eval_n] if t >= cutoff]
    if len(base) < int(cfg.get("min_baseline_points", 14)):
        return {"tier": 0, "rules": ["baseline too short"], "latest": recent[-1][1]}

    mean = statistics.mean(base)
    sd = statistics.pstdev(base) or 1e-9
    direction = cfg.get("direction", "both")
    zs = [(v - mean) / sd for _, v in recent]
    two_sided = direction == "both"
    signed = [(-z if direction == "down" else z) for z in zs]  # positive = bad side
    tier, rules = 0, []

    def side_ok(z, k):
        return abs(z) >= k if two_sided else z >= k

    # Point thresholds (latest point)
    last = signed[-1]
    if side_ok(last, 3):
        tier, rules = 3, rules + ["R1: point beyond 3σ"]
    elif side_ok(last, 2):
        tier, rules = max(tier, 2), rules + ["point beyond 2σ"]
    elif side_ok(last, 1):
        tier, rules = max(tier, 1), rules + ["point beyond 1σ"]

    def same_side_count(window, k):
        pos = sum(1 for z in window if z >= k)
        neg = sum(1 for z in window if z <= -k) if two_sided else 0
        return max(pos, neg)

    if len(signed) >= 3 and same_side_count(signed[-3:], 2) >= 2:
        tier, rules = max(tier, 2), rules + ["R2: 2 of 3 beyond 2σ"]
    if len(signed) >= 5 and same_side_count(signed[-5:], 1) >= 4:
        tier, rules = max(tier, 2), rules + ["R3: 4 of 5 beyond 1σ"]
    if len(signed) >= 8 and same_side_count(signed[-8:], 1e-9) >= 8:
        tier, rules = max(tier, 2), rules + ["R4: 8 in a row above mean"]

    return {"tier": tier, "rules": rules, "mean": round(mean, 4), "sd": round(sd, 4),
            "latest": recent[-1][1], "z": round(zs[-1], 2)}


# ---------- actions ----------
def claude(prompt, tools, out_file=None):
    cmd = ["claude", "-p", prompt, "--allowedTools", tools, "--output-format", "text"]
    return {"cmd": cmd, "out": out_file}


def plan_actions(metric, result):
    name, tier = metric["name"], result["tier"]
    evidence = (f"metric={name} latest={result.get('latest')} z={result.get('z')} "
                f"mean={result.get('mean')} sd={result.get('sd')} rules={result.get('rules')}")
    acts = []
    if tier == 1:
        acts.append({"type": "log", "msg": evidence})
    if tier >= 2:
        acts.append({"type": "claude", **claude(
            f"Use the incident-to-intent skill, diagnose step only, READ-ONLY. Anomaly: {evidence}. "
            f"Read docs/lessons/ first. Output ranked hypotheses with evidence and confidence.",
            READ_ONLY_TOOLS, f"ai/maintain/out/diagnosis-{name}.md")})
    if tier == 3:
        action = str(metric.get("tier3_action", "open_pr"))
        acts.append({"type": "gate", "note": "adversarial-reviewer must return CONTINUE with confidence >= threshold"})
        if action.startswith("runbook:"):
            rb = action.split(":", 1)[1]
            acts.append({"type": "runbook", "cmd": [f"./ai/maintain/runbooks/{rb}.sh"],
                         "requires_recent_deploy_hours": metric.get("requires_recent_deploy_hours")})
        elif action == "report":
            acts.append({"type": "claude", **claude(
                f"Write a one-page leadership report on this trend: {evidence}. Facts, likely causes, options.",
                READ_ONLY_TOOLS + ",Write(ai/maintain/out/**)", f"ai/maintain/out/report-{name}.md")})
        else:
            acts.append({"type": "claude", **claude(
                f"Use the incident-to-intent skill. Anomaly: {evidence}. Write intent.md for the fix "
                f"(status: draft) and a post-mortem draft. Do not change code.",
                INTENT_TOOLS, f"ai/maintain/out/intent-{name}.log")})
            acts.append({"type": "note", "note": "CI workflow commits new intent/ files to a branch and opens a draft PR"})
    return acts


def recent_deploy(hours):
    try:
        out = subprocess.run(["git", "log", f"--since={hours}.hours", "--oneline", "--grep=deploy", "-i"],
                             cwd=ROOT, capture_output=True, text=True).stdout
        return bool(out.strip())
    except OSError:
        return False


def gate(evidence, threshold):
    prompt = ("Use the adversarial-reviewer subagent on this diagnosis and proposed action. "
              f"Evidence: {evidence}. Reply with only its JSON.")
    try:
        out = subprocess.run(["claude", "-p", prompt, "--allowedTools", READ_ONLY_TOOLS,
                              "--output-format", "text"], cwd=ROOT, capture_output=True, text=True,
                             timeout=600).stdout
        verdict = json.loads(out[out.index("{"): out.rindex("}") + 1])
        return verdict.get("decision") == "CONTINUE" and float(verdict.get("confidence", 0)) >= threshold, verdict
    except Exception as e:  # noqa: BLE001  any failure escalates
        return False, {"decision": "ESCALATE", "error": str(e)}


def execute(actions, threshold, evidence):
    for a in actions:
        if a["type"] == "log":
            log(a["msg"])
        elif a["type"] == "gate":
            ok, verdict = gate(evidence, threshold)
            log(f"gate: {json.dumps(verdict)}")
            if not ok:
                log("ESCALATE to on-call: stopping before tier-3 action")
                return
        elif a["type"] == "note":
            continue
        elif a["type"] == "runbook":
            h = a.get("requires_recent_deploy_hours")
            if h and not recent_deploy(h):
                log(f"no deploy in last {h}h: runbook skipped, escalate to on-call")
                continue
            subprocess.run(a["cmd"], cwd=ROOT, check=False)
        else:
            res = subprocess.run(a["cmd"], cwd=ROOT, capture_output=True, text=True)
            if a.get("out"):
                with open(os.path.join(ROOT, a["out"]), "w") as f:
                    f.write(res.stdout)


def log(msg):
    os.makedirs(OUT, exist_ok=True)
    line = f"{datetime.now(timezone.utc).isoformat()} {msg}"
    with open(os.path.join(OUT, "watch.log"), "a") as f:
        f.write(line + "\n")
    print(line)


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--bands", default="ai/maintain/bands.yaml")
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--dry-run", action="store_true", default=True)
    mode.add_argument("--execute", action="store_true")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args(argv)

    with open(os.path.join(ROOT, args.bands)) as f:
        bands = load_yaml(f.read())
    defaults = bands.get("defaults", {})
    summary = []
    for metric in bands.get("metrics", []):
        cfg = {**defaults, **metric}
        result = classify(read_series(metric["source"]), cfg)
        actions = plan_actions(metric, result)
        summary.append({"metric": metric["name"], "owner": metric.get("owner"), **result,
                        "actions": [a["type"] for a in actions]})
        if args.execute:
            execute(actions, float(cfg.get("confidence_threshold", 0.8)), json.dumps(result))
        elif not args.json:
            print(f"[tier {result['tier']}] {metric['name']}: {', '.join(result['rules']) or 'within band'}"
                  f" (latest={result.get('latest')}, z={result.get('z')})")
            for a in actions:
                shown = " ".join(shlex.quote(c) for c in a["cmd"]) if "cmd" in a else a.get("msg") or a.get("note")
                print(f"    would {a['type']}: {shown[:160]}{'...' if len(shown) > 160 else ''}")
    if args.json:
        print(json.dumps(summary, indent=2))
    return summary


if __name__ == "__main__":
    main()
    sys.exit(0)
