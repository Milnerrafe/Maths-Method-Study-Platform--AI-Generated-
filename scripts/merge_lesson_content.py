#!/usr/bin/env python3
"""Validate and merge unit-authored lesson content into the curriculum.

Unit files contain original explanations and questions only.  Full video
transcripts remain in the ignored server/transcripts directory.
"""
from __future__ import annotations

import argparse
import copy
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "server" / "curriculum.json"
CONTENT_DIR = ROOT / "content"
ALLOWED_TYPES = {"multipleChoice", "shortAnswer", "extendedResponse"}
ALLOWED_ANIMATIONS = {
    "quadratic", "derivative", "integral", "trigonometry", "probability",
    "logarithm", "sequences", "default", "cubic", "exponential", "power", "normal",
}
SCSA_SOURCES = {
    1: {
        "url": "https://senior-secondary.scsa.wa.edu.au/__data/assets/pdf_file/0009/10701/Mathematics_Methods_ATAR_Y11_sample_assessment_tasks.pdf",
        "label": "SCSA Year 11 sample assessment tasks",
    },
    2: {
        "url": "https://senior-secondary.scsa.wa.edu.au/__data/assets/pdf_file/0009/10701/Mathematics_Methods_ATAR_Y11_sample_assessment_tasks.pdf",
        "label": "SCSA Year 11 sample assessment tasks",
    },
    3: {
        "url": "https://senior-secondary.scsa.wa.edu.au/further-resources/past-atar-course-exams/mathematics-methods-past-atar-course-exams",
        "label": "SCSA Mathematics Methods past ATAR exams",
    },
    4: {
        "url": "https://senior-secondary.scsa.wa.edu.au/further-resources/past-atar-course-exams/mathematics-methods-past-atar-course-exams",
        "label": "SCSA Mathematics Methods past ATAR exams",
    },
}


def require(condition: bool, message: str) -> None:
    if not condition:
        raise ValueError(message)


def validate_desmos(code: str, calculator: dict, prefix: str) -> None:
    require(bool(calculator.get("title", "").strip()), f"{prefix}: Desmos title missing")
    require(isinstance(calculator.get("expressions"), list) and calculator["expressions"], f"{prefix}: Desmos expressions missing")
    for expression in calculator["expressions"]:
        require(bool(expression.get("latex")), f"{prefix}: Desmos expression missing LaTeX")


def validate_question(code: str, index: int, question: dict) -> None:
    prefix = f"{code} question {index + 1}"
    require(question.get("type") in ALLOWED_TYPES, f"{prefix}: invalid type")
    require(bool(question.get("prompt", "").strip()), f"{prefix}: missing prompt")
    require(bool(question.get("explanation", "").strip()), f"{prefix}: missing full explanation")
    require(isinstance(question.get("marks"), int) and question["marks"] > 0, f"{prefix}: invalid marks")
    require(bool(question.get("difficulty", "").strip()), f"{prefix}: missing difficulty")
    require(bool(question.get("scsaFocus", "").strip()), f"{prefix}: missing SCSA focus")
    if question.get("desmos"):
        validate_desmos(code, question["desmos"], prefix)
    if question["type"] == "multipleChoice":
        require(isinstance(question.get("options"), list) and len(question["options"]) >= 2, f"{prefix}: missing options")
        require(isinstance(question.get("answer"), int) and 0 <= question["answer"] < len(question["options"]), f"{prefix}: invalid answer index")
    else:
        require(bool(question.get("answer")), f"{prefix}: missing model answer")


def validate_entry(code: str, entry: dict) -> None:
    require(entry.get("contentStatus") in {"transcript_based", "pending_transcript", "pending_review"}, f"{code}: invalid contentStatus")
    explanation = entry.get("explanation", {})
    require(bool(explanation.get("intro", "").strip()), f"{code}: missing explanation intro")
    require(isinstance(explanation.get("sections"), list) and explanation["sections"], f"{code}: missing explanation sections")
    for section in explanation["sections"]:
        require(bool(section.get("heading", "").strip()) and bool(section.get("body", "").strip()), f"{code}: incomplete explanation section")
    worked = entry.get("workedExample", {})
    require(bool(worked.get("statement", "").strip()) and isinstance(worked.get("steps"), list) and worked["steps"], f"{code}: incomplete worked example")
    require(bool(worked.get("answer", "").strip()) and bool(worked.get("explanation", "").strip()), f"{code}: incomplete worked answer")
    if worked.get("desmos"):
        validate_desmos(code, worked["desmos"], f"{code} worked example")
    questions = entry.get("questions", [])
    require(len(questions) >= 3, f"{code}: expected at least three questions")
    require(sum(q.get("type") == "multipleChoice" for q in questions) <= 1, f"{code}: too many multiple-choice questions")
    require(sum(q.get("type") != "multipleChoice" for q in questions) >= 2, f"{code}: need at least two written questions")
    for index, question in enumerate(questions):
        validate_question(code, index, question)
    animations = entry.get("animations", [])
    require(len(animations) == 1, f"{code}: expected one SVG animation")
    require(animations[0].get("type") in ALLOWED_ANIMATIONS, f"{code}: invalid animation type")
    require(bool(animations[0].get("title")) and bool(animations[0].get("description")), f"{code}: incomplete animation")
    transcript = entry.get("transcript", {})
    require(bool(transcript.get("videoId")) and transcript.get("status") in {"available", "pending"}, f"{code}: invalid transcript metadata")
    require(isinstance(transcript.get("keyTerms"), list), f"{code}: transcript keyTerms must be a list")


def load_content() -> dict[str, dict]:
    entries = {}
    for path in sorted(CONTENT_DIR.glob("unit-*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        require(isinstance(data, dict), f"{path}: expected an object keyed by lesson code")
        for code, entry in data.items():
            require(code not in entries, f"Duplicate content for {code}")
            validate_entry(code, entry)
            entries[code] = entry
    return entries


def with_scsa_source(entry: dict, unit: int) -> dict:
    result = copy.deepcopy(entry)
    source = SCSA_SOURCES[unit]
    for question in result["questions"]:
        question.setdefault("scsaSource", {
            "url": source["url"],
            "label": source["label"],
            "note": "Original SCSA-inspired question; no exam text reproduced.",
        })
    return result


def merge(include_pending: bool = False, apply: bool = False) -> dict:
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    entries = load_content()
    codes = {lesson["code"] for lesson in catalog["lessons"]}
    unknown = sorted(set(entries) - codes)
    require(not unknown, "Unknown lesson codes: " + ", ".join(unknown))
    counts = {"merged": 0, "pending": 0, "unchanged": 0}
    for lesson in catalog["lessons"]:
        code = lesson["code"]
        entry = entries.get(code)
        if not entry:
            counts["unchanged"] += 1
            continue
        if entry["contentStatus"] != "transcript_based" and not include_pending:
            lesson["contentStatus"] = entry["contentStatus"]
            lesson["contentNote"] = "This draft is pending transcript or video-coverage review."
            counts["pending"] += 1
            continue
        entry = with_scsa_source(entry, lesson["unit"])
        for field in ("explanation", "workedExample", "questions", "animations", "transcript", "contentStatus"):
            lesson[field] = copy.deepcopy(entry[field])
        lesson.pop("contentNote", None)
        counts["merged" if entry["contentStatus"] == "transcript_based" else "pending"] += 1
    if apply:
        temporary = CATALOG.with_name(f".{CATALOG.name}.tmp")
        temporary.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        temporary.replace(CATALOG)
    return counts


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Write server/curriculum.json")
    parser.add_argument("--include-pending", action="store_true", help="Merge clearly marked pending-transcript drafts too")
    args = parser.parse_args()
    counts = merge(args.include_pending, args.apply)
    print(f"Content merge: {counts}")
    if not args.apply:
        print("Dry run; pass --apply to write the catalog.")


if __name__ == "__main__":
    main()
