#!/usr/bin/env python3
"""Deterministically score Build Remote Career opportunity records."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any


WEIGHTS = {
    "skills": 25,
    "experience": 15,
    "location": 20,
    "schedule": 10,
    "type": 10,
    "compensation": 10,
    "career_value": 5,
    "evidence": 5,
}

MANDATORY_LIVE_GATES = {
    "live_direct_access",
    "active_application_path",
    "canonical_current_status",
}


def band(score: float) -> str:
    if score >= 85:
        return "strong"
    if score >= 70:
        return "plausible"
    if score >= 55:
        return "stretch"
    return "low"


def score_record(record: dict[str, Any]) -> dict[str, Any]:
    gates = record.get("hard_constraints", {})
    if not isinstance(gates, dict):
        raise ValueError("hard_constraints must be an object")

    allowed_gate_values = {"pass", "fail", "unknown"}
    invalid_gates = {key: value for key, value in gates.items() if value not in allowed_gate_values}
    if invalid_gates:
        raise ValueError(f"invalid hard constraint values: {invalid_gates}")

    missing_live_gates = sorted(MANDATORY_LIVE_GATES - gates.keys())
    if missing_live_gates:
        gates = {**gates, **{key: "unknown" for key in missing_live_gates}}

    dimensions = record.get("dimensions", {})
    if not isinstance(dimensions, dict):
        raise ValueError("dimensions must be an object")

    missing = [key for key in WEIGHTS if key not in dimensions]
    if missing:
        raise ValueError(f"missing dimensions: {', '.join(missing)}")

    weighted_points = 0.0
    for key, weight in WEIGHTS.items():
        value = dimensions[key]
        if not isinstance(value, (int, float)) or isinstance(value, bool) or not 0 <= value <= 5:
            raise ValueError(f"dimension {key!r} must be a number from 0 to 5")
        weighted_points += (float(value) / 5.0) * weight

    failed = sum(value == "fail" for value in gates.values())
    unknown = sum(value == "unknown" for value in gates.values())
    eligibility = "ineligible" if failed else ("verify" if unknown else "eligible")
    rounded = round(weighted_points, 1)

    return {
        "id": record.get("id"),
        "eligibility": eligibility,
        "fit_score": rounded,
        "band": "excluded" if failed else band(rounded),
        "failed_gates": failed,
        "unknown_gates": unknown,
        "missing_live_gates": missing_live_gates,
    }


def load_payload(path: str | None) -> Any:
    if path:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    return json.load(sys.stdin)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", nargs="?", help="JSON file; read stdin when omitted")
    args = parser.parse_args()

    try:
        payload = load_payload(args.path)
        if isinstance(payload, list):
            result = [score_record(item) for item in payload]
        elif isinstance(payload, dict):
            result = score_record(payload)
        else:
            raise ValueError("input must be a JSON object or list")
    except (OSError, json.JSONDecodeError, ValueError, TypeError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2

    json.dump(result, sys.stdout, ensure_ascii=False, indent=2)
    sys.stdout.write("\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
