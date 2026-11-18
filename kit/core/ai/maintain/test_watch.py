"""Unit tests for the watcher. The detection script is version-controlled AND tested (playbook Stage 6)."""
import os
import sys
import unittest
from datetime import datetime, timedelta

sys.path.insert(0, os.path.dirname(__file__))
import watch  # noqa: E402

CFG = {"baseline_days": 30, "eval_points": 8, "min_baseline_points": 14, "direction": "up"}


def series(baseline, tail):
    t0 = datetime(2026, 1, 1)
    vals = baseline + tail
    return [(t0 + timedelta(days=i), v) for i, v in enumerate(vals)]


BASE = [10.0, 11.0, 9.0, 10.5, 9.5, 10.0, 11.0, 9.0, 10.0, 10.5, 9.5, 10.0, 11.0, 9.0, 10.0, 10.0, 9.5, 10.5, 10.0, 10.0]


class Detection(unittest.TestCase):
    def test_within_band(self):
        r = watch.classify(series(BASE, [10, 9.8, 10.2, 10, 9.9, 10.1, 10, 9.9]), CFG)
        self.assertEqual(r["tier"], 0)

    def test_spike_is_tier3(self):
        r = watch.classify(series(BASE, [10, 10, 10, 9.9, 10, 10, 10, 20]), CFG)
        self.assertEqual(r["tier"], 3)
        self.assertIn("R1: point beyond 3σ", r["rules"])

    def test_drift_is_tier2(self):
        r = watch.classify(series(BASE, [10.2, 10.3, 10.1, 10.2, 10.3, 10.2, 10.1, 10.3]), CFG)
        self.assertEqual(r["tier"], 2)
        self.assertTrue(any(x.startswith("R4") for x in r["rules"]))

    def test_good_side_is_ignored(self):
        r = watch.classify(series(BASE, [10, 10, 10, 10, 10, 10, 10, 0]), CFG)
        self.assertEqual(r["tier"], 0)

    def test_direction_down(self):
        r = watch.classify(series(BASE, [10, 10, 10, 10, 10, 10, 10, 0]), {**CFG, "direction": "down"})
        self.assertEqual(r["tier"], 3)

    def test_short_baseline_only_logs(self):
        r = watch.classify(series(BASE[:5], [10] * 7 + [50]), CFG)
        self.assertEqual(r["tier"], 0)


class Actions(unittest.TestCase):
    def test_tier2_is_read_only(self):
        acts = watch.plan_actions({"name": "m"}, {"tier": 2, "rules": []})
        self.assertEqual([a["type"] for a in acts], ["claude"])
        self.assertNotIn("Edit", acts[0]["cmd"][acts[0]["cmd"].index("--allowedTools") + 1])

    def test_tier3_is_gated(self):
        acts = watch.plan_actions({"name": "m", "tier3_action": "runbook:rollback-deploy"}, {"tier": 3, "rules": []})
        types = [a["type"] for a in acts]
        self.assertLess(types.index("gate"), types.index("runbook"))


class Yaml(unittest.TestCase):
    def test_loads_bands_file(self):
        with open(os.path.join(watch.ROOT, "ai", "maintain", "bands.yaml")) as f:
            b = watch.load_yaml(f.read())
        self.assertEqual(b["defaults"]["baseline_days"], 30)
        self.assertEqual(b["metrics"][1]["tier3_action"], "runbook:rollback-deploy")
        self.assertEqual(b["metrics"][1]["requires_recent_deploy_hours"], 2)


if __name__ == "__main__":
    unittest.main()
