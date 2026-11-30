"""Reusable JSON curriculum validator for the Piano Zero-to-Pro pipeline."""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

REQUIRED_MODULE_KEYS: tuple[str, ...] = (
    "module_id",
    "stage_id",
    "title",
    "abrsm_equivalent",
    "estimated_weeks",
    "canonical_sources",
    "pillar_weights",
    "biomechanics_protocol",
    "theory_and_ear",
    "repertoire_breakdown",
    "daily_practice_schedule",
    "mastery_gate_criteria",
    "qa_audit",
    "learning_outcomes",
    "weekly_roadmap",
)

REQUIRED_PILLAR_KEYS: tuple[str, ...] = (
    "tech",
    "read",
    "theory",
    "ear",
    "rep",
)

FORBIDDEN_LAZY_PHRASES: tuple[str, ...] = (
    "tương tự",
    "xem lại ngày trước",
    "làm tương tự",
    "lặp lại quy trình",
)

MODULE_FILENAME_RE = re.compile(r"^M\d+[A-Z]?\.json$", re.IGNORECASE)


def find_json_files(targets: list[str]) -> list[Path]:
    """Collect sorted JSON file paths from file or directory arguments."""
    files: list[Path] = []
    for raw_target in targets:
        target = Path(raw_target)
        if target.is_file():
            files.append(target)
        elif target.is_dir():
            files.extend(sorted(target.rglob("*.json")))
    return files


def load_utf8_json(path: Path) -> tuple[Any, list[str]]:
    """Parse a JSON file using strict UTF-8 decoding."""
    try:
        raw_text = path.read_text(encoding="utf-8")
    except UnicodeDecodeError as exc:
        return None, [f"UTF-8 decode error: {exc}"]
    except OSError as exc:
        return None, [f"File read error: {exc}"]

    try:
        data = json.loads(raw_text)
    except json.JSONDecodeError as exc:
        return None, [f"Invalid JSON at line {exc.lineno}, col {exc.colno}: {exc.msg}"]

    return data, []


def collect_lazy_phrase_errors(value: Any, json_path: str = "$") -> list[str]:
    """Recursively scan all string values for forbidden lazy abbreviation phrases."""
    errors: list[str] = []
    if isinstance(value, str):
        lowered = value.casefold()
        for phrase in FORBIDDEN_LAZY_PHRASES:
            if phrase in lowered:
                errors.append(f"Forbidden lazy phrase '{phrase}' found at {json_path}")
    elif isinstance(value, list):
        for idx, item in enumerate(value):
            errors.extend(collect_lazy_phrase_errors(item, f"{json_path}[{idx}]"))
    elif isinstance(value, dict):
        for key, item in value.items():
            errors.extend(collect_lazy_phrase_errors(item, f"{json_path}.{key}"))
    return errors


def validate_qa_audit(data: dict[str, Any], require_present: bool) -> list[str]:
    """Verify qa_audit exists when required and has status == 'APPROVED'."""
    if "qa_audit" not in data:
        return ["Missing 'qa_audit' object"] if require_present else []

    qa_audit = data.get("qa_audit")
    if not isinstance(qa_audit, dict):
        return ["'qa_audit' must be a JSON object"]

    errors: list[str] = []
    if qa_audit.get("status") != "APPROVED":
        errors.append(
            f"qa_audit.status must be 'APPROVED', got {qa_audit.get('status')!r}"
        )
    if not qa_audit.get("score"):
        errors.append("qa_audit.score must be non-empty")
    return errors


def validate_pillar_weights(weights: Any) -> list[str]:
    """Ensure pillar_weights contains all 5 pillars and sums to 100."""
    if not isinstance(weights, dict):
        return ["'pillar_weights' must be a JSON object"]

    errors: list[str] = []
    total = 0.0
    for key in REQUIRED_PILLAR_KEYS:
        val = weights.get(key)
        if not isinstance(val, (int, float)) or isinstance(val, bool) or val < 0:
            errors.append(f"pillar_weights.{key} must be a non-negative number")
        else:
            total += float(val)

    if round(total, 6) != 100.0:
        errors.append(f"pillar_weights sum must equal 100, got {total:g}")
    return errors


def validate_theory_and_ear(theory_and_ear: Any) -> list[str]:
    """Validate 3-step theory structure and >= 3 ear training drills."""
    if not isinstance(theory_and_ear, dict):
        return ["'theory_and_ear' must be a JSON object"]

    errors: list[str] = []
    for field in ("concept_plain_vietnamese", "why_it_matters", "keyboard_drill_5min"):
        val = theory_and_ear.get(field)
        if not isinstance(val, str) or not val.strip():
            errors.append(f"theory_and_ear.{field} must be a non-empty string")

    drills = theory_and_ear.get("ear_training_drills")
    if not isinstance(drills, list):
        errors.append("theory_and_ear.ear_training_drills must be a list")
        return errors

    if len(drills) < 3:
        errors.append(
            f"theory_and_ear.ear_training_drills must have >= 3 items, got {len(drills)}"
        )

    for idx, drill in enumerate(drills):
        if not isinstance(drill, dict):
            errors.append(f"ear_training_drills[{idx}] must be an object")
            continue
        for req in ("drill_name", "instructions", "self_check_answer"):
            val = drill.get(req)
            if not isinstance(val, str) or not val.strip():
                errors.append(
                    f"ear_training_drills[{idx}].{req} must be a non-empty string"
                )
    return errors


def validate_daily_practice_schedule(schedule: Any) -> list[str]:
    """Validate 7 distinct days (1..7) summing to 60 minutes each, plus 30/90 adaptations."""
    if not isinstance(schedule, dict):
        return ["'daily_practice_schedule' must be a JSON object"]

    errors: list[str] = []
    for adapt_key in ("plan_30_min_adaptation", "plan_90_min_adaptation"):
        val = schedule.get(adapt_key)
        if not val:
            errors.append(f"daily_practice_schedule.{adapt_key} must be non-empty")

    plan_60 = schedule.get("plan_60_min")
    if not isinstance(plan_60, list):
        errors.append("daily_practice_schedule.plan_60_min must be a list")
        return errors

    if len(plan_60) != 7:
        errors.append(f"plan_60_min must contain exactly 7 days, got {len(plan_60)}")

    seen_days: set[int] = set()
    for idx, entry in enumerate(plan_60):
        if not isinstance(entry, dict):
            errors.append(f"plan_60_min[{idx}] must be an object")
            continue

        day = entry.get("day")
        if not isinstance(day, int) or isinstance(day, bool) or not 1 <= day <= 7:
            errors.append(
                f"plan_60_min[{idx}].day must be an integer 1..7, got {day!r}"
            )
        elif day in seen_days:
            errors.append(f"Duplicate day {day} in plan_60_min")
        else:
            seen_days.add(day)

        blocks = entry.get("blocks")
        if not isinstance(blocks, list) or not blocks:
            errors.append(f"plan_60_min[{idx}].blocks must be a non-empty list")
            continue

        day_minutes = 0.0
        for b_idx, block in enumerate(blocks):
            if not isinstance(block, dict):
                errors.append(f"plan_60_min[{idx}].blocks[{b_idx}] must be an object")
                continue
            mins = block.get("minutes")
            if (
                not isinstance(mins, (int, float))
                or isinstance(mins, bool)
                or mins <= 0
            ):
                errors.append(f"plan_60_min[{idx}].blocks[{b_idx}].minutes must be > 0")
            else:
                day_minutes += float(mins)
            if not isinstance(block.get("pillar"), str) or not block["pillar"].strip():
                errors.append(
                    f"plan_60_min[{idx}].blocks[{b_idx}].pillar must be non-empty"
                )
            if not isinstance(block.get("task"), str) or not block["task"].strip():
                errors.append(
                    f"plan_60_min[{idx}].blocks[{b_idx}].task must be non-empty"
                )

        if round(day_minutes, 6) != 60.0:
            errors.append(
                f"Day {day!r} blocks sum must equal 60 minutes, got {day_minutes:g}"
            )

    if seen_days != {1, 2, 3, 4, 5, 6, 7}:
        missing = sorted({1, 2, 3, 4, 5, 6, 7} - seen_days)
        if missing:
            errors.append(f"plan_60_min missing day(s): {missing}")

    return errors


def validate_module_data(data: dict[str, Any]) -> list[str]:
    """Validate all schema and pedagogy constraints for a Module JSON object."""
    errors: list[str] = []

    for key in REQUIRED_MODULE_KEYS:
        if key not in data:
            errors.append(f"Missing required top-level key: '{key}'")

    errors.extend(validate_pillar_weights(data.get("pillar_weights")))
    errors.extend(validate_theory_and_ear(data.get("theory_and_ear")))
    errors.extend(validate_daily_practice_schedule(data.get("daily_practice_schedule")))
    errors.extend(validate_qa_audit(data, require_present=True))

    for non_empty_list_key in (
        "canonical_sources",
        "repertoire_breakdown",
        "mastery_gate_criteria",
    ):
        val = data.get(non_empty_list_key)
        if not isinstance(val, list) or not val:
            errors.append(f"'{non_empty_list_key}' must be a non-empty list")

    for non_empty_key in (
        "learning_outcomes",
        "weekly_roadmap",
        "biomechanics_protocol",
    ):
        if non_empty_key in data and not data[non_empty_key]:
            errors.append(f"'{non_empty_key}' must be non-empty")

    return errors


def is_module_file(path: Path, data: Any) -> bool:
    """Determine whether a JSON file represents a curriculum module."""
    if isinstance(data, dict) and "module_id" in data:
        return True
    return bool(MODULE_FILENAME_RE.match(path.name))


def validate_file(path: Path) -> list[str]:
    """Validate a single JSON file and return a list of error descriptions."""
    data, errors = load_utf8_json(path)
    if errors:
        return errors

    if not isinstance(data, dict):
        return ["Top-level JSON value must be an object"]

    errors.extend(collect_lazy_phrase_errors(data))

    if is_module_file(path, data):
        errors.extend(validate_module_data(data))
    else:
        errors.extend(validate_qa_audit(data, require_present=True))

    return errors


def parse_args(argv: list[str]) -> argparse.Namespace:
    """Parse CLI arguments."""
    parser = argparse.ArgumentParser(
        description="Validate Piano Zero-to-Pro JSON curriculum files."
    )
    parser.add_argument(
        "targets",
        nargs="+",
        help="JSON files or directories containing JSON files to validate.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    """Run validation across all target JSON files and print a summary."""
    args = parse_args(argv if argv is not None else sys.argv[1:])
    files = find_json_files(args.targets)
    if not files:
        print("ERROR: No JSON files found in target path(s).", file=sys.stderr)
        return 1

    total_errors = 0
    for file_path in files:
        file_errors = validate_file(file_path)
        if file_errors:
            total_errors += len(file_errors)
            print(f"[FAIL] {file_path} ({len(file_errors)} error(s))")
            for err in file_errors:
                print(f"  - {err}")
        else:
            print(f"[PASS] {file_path}")

    print(f"Validated {len(files)} file(s): {total_errors} error(s).")
    return 0 if total_errors == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
