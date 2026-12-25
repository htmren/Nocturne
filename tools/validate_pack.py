#!/usr/bin/env python3
"""
NOCTURNE (2189) — PUBLIC REPOSITORY & PACK VALIDATOR
Chỉ sử dụng thư viện chuẩn Python 3.11+ (không cần cài package ngoài).

Chức năng:
  - Không tham số: Kiểm tra toàn bộ schemas/, samples/, docs/ và README.md trong Nocturne/.
  - --pack <path>: Kiểm định cú pháp và cấu trúc cơ bản của một tệp JSON gói thế giới bất kỳ.
"""

from __future__ import annotations

import argparse
import json
import pathlib
import re
import sys

ROOT_DIR = pathlib.Path(__file__).resolve().parents[1]

FORBIDDEN_PUBLIC_KEYWORDS = [
    "[CORE_TRUTH_LOCKED]",
    "Sealed Annex IV",
    "Phụ lục IV Niêm phong",
    "BREAKING_POINT_START",
    "BUTTERFLY_TRUTH_START",
    "butterfly_truth_act2_3",
    "LULLABY-FIELD-M06",
    "BDC-2179-B04-SYNC",
    "ARD-LOG-00",
    "Emotional Memory Decay",
    "Hyper-Resonant Mirror Empathy",
    "UNRESOLVED_VAR",
    "TRIGGER_ON_THRESHOLD",
]

REQUIRED_SCHEMA_KEYS = {"$schema", "title", "type", "required", "properties"}
EXPECTED_SCHEMAS = [
    "state_ledger.schema.json",
    "world_pack.schema.json",
    "character_dossier.schema.json",
]


def load_json_file(path: pathlib.Path, errors: list[str]) -> dict | None:
    try:
        raw = path.read_text(encoding="utf-8").strip()
        if not raw:
            errors.append(f"[EMPTY JSON] {path} đang rỗng 0 byte.")
            return None
        data = json.loads(raw)
        if not isinstance(data, dict):
            errors.append(f"[JSON TYPE] {path} phải là JSON object ở cấp gốc.")
            return None
        return data
    except Exception as exc:
        errors.append(f"[INVALID JSON] {path} -> {exc}")
        return None


def validate_schemas(errors: list[str]) -> int:
    schemas_dir = ROOT_DIR / "schemas"
    count = 0
    for name in EXPECTED_SCHEMAS:
        spath = schemas_dir / name
        if not spath.exists():
            errors.append(f"[MISSING SCHEMA] Thiếu schemas/{name}")
            continue
        data = load_json_file(spath, errors)
        if data is None:
            continue
        count += 1
        missing = REQUIRED_SCHEMA_KEYS - set(data.keys())
        if missing:
            errors.append(f"[SCHEMA KEYS] schemas/{name} thiếu khóa chuẩn: {sorted(missing)}")
    return count


def validate_samples(errors: list[str]) -> int:
    samples_dir = ROOT_DIR / "samples"
    expected_checks = {
        "locations/sample_location_sanitized.json": {
            "required": {"id", "name", "district", "hidden_lore_hook"},
            "redacted": {"hidden_lore_hook": "[REDACTED_LORE_HOOK]"},
        },
        "side_gigs/sample_side_gig_redacted.json": {
            "required": {"id", "title", "district", "hidden_lore_hook"},
            "redacted": {"hidden_lore_hook": "[REDACTED_LORE_HOOK]"},
        },
        "slice_of_life/sample_sol_event.json": {
            "required": {"id", "character", "district", "bio_digital_mechanic", "epistemic_note"},
            "redacted": {
                "bio_digital_mechanic": "[REDACTED_BIO_DIGITAL_TRIGGER]",
                "epistemic_note": "[REDACTED_EPISTEMIC_NOTE]",
            },
        },
    }

    count = 0
    for rel, rules in expected_checks.items():
        spath = samples_dir / rel
        if not spath.exists():
            errors.append(f"[MISSING SAMPLE] Thiếu samples/{rel}")
            continue
        data = load_json_file(spath, errors)
        if data is None:
            continue
        count += 1
        missing = rules["required"] - set(data.keys())
        if missing:
            errors.append(f"[SAMPLE KEYS] samples/{rel} thiếu khóa: {sorted(missing)}")
        for field, expected_val in rules["redacted"].items():
            if data.get(field) != expected_val:
                errors.append(
                    f"[REDACTION CHECK] samples/{rel} trường '{field}' phải là '{expected_val}', hiện tại là '{data.get(field)}'"
                )
        # Kiểm tra chống đại từ nữ khóa cứng chỉ MC trong samples
        text = spath.read_text(encoding="utf-8")
        scrubbed = (
            text.replace("[cô/anh/cậu]", "")
            .replace("[cô/cậu/anh]", "")
            .replace("[Cô/Anh/Cậu]", "")
        )
        scrubbed = re.sub(r"cô-ban|cô lập|cô độc|cô đơn", "", scrubbed, flags=re.IGNORECASE)
        if re.search(r"\b(cô|cô ấy|nàng|hers)\b", scrubbed, flags=re.IGNORECASE):
            errors.append(f"[PRONOUN DRIFT] samples/{rel} còn sót đại từ khóa cứng nữ chỉ MC.")
    return count


def validate_public_spoiler_guard(errors: list[str]) -> int:
    scan_paths: list[pathlib.Path] = []
    for folder_name in ("docs", "samples", "schemas"):
        folder = ROOT_DIR / folder_name
        if folder.exists():
            scan_paths.extend(p for p in sorted(folder.rglob("*")) if p.is_file())
    readme = ROOT_DIR / "README.md"
    if readme.exists():
        scan_paths.append(readme)

    for path in scan_paths:
        text = path.read_text(encoding="utf-8")
        if not text.strip():
            errors.append(f"[EMPTY FILE] {path.relative_to(ROOT_DIR)} đang rỗng 0 byte.")
            continue
        for kw in FORBIDDEN_PUBLIC_KEYWORDS:
            if kw in text:
                errors.append(
                    f"[PUBLIC SPOILER GUARD] Từ khóa mật '{kw}' xuất hiện tại {path.relative_to(ROOT_DIR)}"
                )
    return len(scan_paths)


def validate_single_pack(pack_path: pathlib.Path, errors: list[str]) -> None:
    if not pack_path.exists():
        errors.append(f"[MISSING PACK] Không tìm thấy tệp: {pack_path}")
        return
    data = load_json_file(pack_path, errors)
    if data is None:
        return
    required = {"pack_id", "version", "world_year", "sub_locations", "side_gigs", "slice_of_life_events"}
    missing = required - set(data.keys())
    if missing:
        errors.append(f"[PACK SCHEMA] {pack_path} thiếu trường bắt buộc: {sorted(missing)}")
    if data.get("world_year") != 2189:
        errors.append(f"[PACK YEAR] {pack_path} có world_year={data.get('world_year')} (kỳ vọng 2189).")
    for arr_key in ("sub_locations", "side_gigs", "slice_of_life_events"):
        if arr_key in data and not isinstance(data[arr_key], list):
            errors.append(f"[PACK ARRAY] {pack_path} trường '{arr_key}' phải là danh sách JSON array.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Nocturne 2189 Public Repository & Pack Validator")
    parser.add_argument("--pack", type=pathlib.Path, help="Kiểm tra riêng một tệp JSON world pack.")
    args = parser.parse_args()

    errors: list[str] = []
    if args.pack:
        validate_single_pack(args.pack, errors)
        if errors:
            print("=== KIỂM ĐỊNH PACK THẤT BẠI ===")
            for err in errors:
                print(" ", err)
            sys.exit(1)
        print(f"[PASS] Pack hợp lệ theo world_pack.schema.json: {args.pack}")
        return

    schema_count = validate_schemas(errors)
    sample_count = validate_samples(errors)
    scanned_count = validate_public_spoiler_guard(errors)

    if errors:
        print("=== KIỂM ĐỊNH KHO CÔNG KHAI THẤT BẠI ===")
        for err in errors:
            print(" ", err)
        sys.exit(1)

    print("=== KIỂM ĐỊNH KHO CÔNG KHAI NOCTURNE HOÀN TẤT (100% PASS) ===")
    print(f"  [PASS] JSON Schemas chuẩn ({schema_count}/{len(EXPECTED_SCHEMAS)} tệp hợp lệ)")
    print(f"  [PASS] Samples đã làm sạch & trung tính đại từ ({sample_count}/3 tệp hợp lệ)")
    print(f"  [PASS] Public Spoiler Guard sạch 100% ({scanned_count} tệp docs/samples/schemas/README)")


if __name__ == "__main__":
    main()
