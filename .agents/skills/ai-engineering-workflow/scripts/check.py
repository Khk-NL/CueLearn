"""校验需求契约和验收记录的对应关系，仅读取 JSON。"""
import argparse
import json
import sys
from pathlib import Path


def require_text(row, *keys):
    for key in keys:
        value = row.get(key)
        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"expected text: {key}")


def index(rows):
    if not isinstance(rows, list) or not rows:
        raise ValueError("expected a nonempty list")
    result = {}
    for row in rows:
        if not isinstance(row, dict):
            raise ValueError("expected an object")
        require_text(row, "id")
        key = row["id"].strip()
        if key in result:
            raise ValueError(f"duplicate id: {key}")
        result[key] = row
    return result


def check(contract, results):
    if not isinstance(contract, dict):
        raise ValueError("expected a contract object")
    require_text(contract, "goal", "scope", "owner")
    cases = index(contract.get("cases"))
    records = index(results)
    diff = cases.keys() ^ records.keys()
    if diff:
        raise ValueError(f"unmatched ids: {sorted(diff)}")
    pending = []
    for key, case in cases.items():
        require_text(case, "given", "when", "then")
        if case.get("mode") not in ("auto", "manual"):
            raise ValueError(f"{key}: expected auto or manual")
        row = records[key]
        status = row.get("status")
        if status not in ("pass", "fail", "pending"):
            raise ValueError(f"{key}: invalid status")
        if status != "pending":
            require_text(row, "evidence", "reviewer")
        if status != "pass":
            pending.append(f"{key}: {status}")
    return pending


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("contract", type=Path)
    parser.add_argument("results", type=Path)
    args = parser.parse_args()
    try:
        pending = check(json.loads(args.contract.read_text(encoding="utf-8-sig")),
                        json.loads(args.results.read_text(encoding="utf-8-sig")))
    except (OSError, ValueError) as exc:
        print(exc, file=sys.stderr)
        return 2
    print("\n".join(pending) if pending else "All cases recorded as pass.")
    return int(bool(pending))


if __name__ == "__main__":
    sys.exit(main())
