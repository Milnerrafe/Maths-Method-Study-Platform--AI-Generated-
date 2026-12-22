#!/usr/bin/env python3
"""Build the normalized SCSA Mathematics Methods lesson catalog.

The PDF text is used only to generate the checked-in JSON catalog.  The application
itself does not need the PDFs or pypdf at runtime.
"""
from __future__ import annotations

import copy
import json
import re
from pathlib import Path

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
YEAR_11_PDF = ROOT / "Mathematics-Methods-ATAR-Year-11-Syllabus-for-teaching-from-2026.pdf"
YEAR_12_PDF = ROOT / "Mathematics-Methods-ATAR-Year-12-Syllabus-for-teaching-from-January-2026.pdf"
OUTPUT = ROOT / "server" / "curriculum.json"

TOPICS = {
    "1.1": {
        "title": "Counting and probability", "hours": 18,
        "videoId": "-4PpUzZU26M", "videoTitle": "Unordered Selections (1 of 3: Relation to permutations)",
        "summary": "Count unordered selections and use set language to model probability.",
        "interactive": {
            "prompt": "How many different teams of 2 players can be chosen from a squad of 5 players?",
            "options": ["10", "20", "5", "25"], "answer": 0,
            "explanation": "The order does not matter, so use C(5, 2) = 5! / (2! 3!) = 10.",
        },
        "workedExample": {
            "title": "Using combinations",
            "statement": "A committee of 3 is to be chosen from 7 people.",
            "steps": ["Order does not matter, so use a combination.", "C(7, 3) = 7! / (3! 4!).", "C(7, 3) = (7 × 6 × 5) / (3 × 2 × 1) = 35."],
            "answer": "35 possible committees",
        },
        "questions": [
            {"prompt": "What is C(6, 2)?", "options": ["15", "30", "12", "36"], "answer": 0, "explanation": "C(6, 2) = 6 × 5 / 2 = 15."},
            {"prompt": "If P(A) = 0.3, what is P(not A)?", "options": ["0.7", "0.3", "0.9", "0.1"], "answer": 0, "explanation": "The complement rule gives 1 − P(A) = 0.7."},
            {"prompt": "Which events cannot occur together?", "options": ["Mutually exclusive events", "Independent events", "Equally likely events", "Complementary events"], "answer": 0, "explanation": "Mutually exclusive events have an empty intersection."},
        ],
    },
    "1.2": {
        "title": "Functions and graphs", "hours": 22,
        "videoId": "VaQRxA4kspA", "videoTitle": "Graphing Quadratics Equations (1 of 6: Why do we care about them?)",
        "summary": "Connect algebraic rules, domains, relations and graphical features.",
        "interactive": {
            "prompt": "What is the turning point of y = (x − 2)² + 1?",
            "options": ["(2, 1)", "(−2, 1)", "(2, −1)", "(1, 2)"], "answer": 0,
            "explanation": "The vertex form y = a(x − b)² + c has turning point (b, c).",
        },
        "workedExample": {
            "title": "Equation of a line",
            "statement": "Find the line through (1, 3) with gradient 2.",
            "steps": ["Use y − y₁ = m(x − x₁).", "y − 3 = 2(x − 1).", "Therefore y = 2x + 1."],
            "answer": "y = 2x + 1",
        },
        "questions": [
            {"prompt": "What is the gradient of y = 3x − 4?", "options": ["3", "−4", "4", "1/3"], "answer": 0, "explanation": "In y = mx + c, the gradient is m."},
            {"prompt": "What is the discriminant of x² − 4x + 4?", "options": ["0", "4", "−4", "8"], "answer": 0, "explanation": "b² − 4ac = (−4)² − 4(1)(4) = 0."},
            {"prompt": "Which graph passes the vertical line test?", "options": ["A function", "Every relation", "A circle", "A parabola opening sideways"], "answer": 0, "explanation": "A function assigns exactly one output to each input."},
        ],
    },
    "1.3": {
        "title": "Trigonometric functions", "hours": 15,
        "videoId": "5a15xwS7rW8", "videoTitle": "Introduction to Radians (1 of 3: Comparing measurement systems)",
        "summary": "Use triangles, the unit circle, radians and trigonometric graphs.",
        "interactive": {
            "prompt": "Convert 180° to radians.",
            "options": ["π", "π/2", "2π", "180π"], "answer": 0,
            "explanation": "180° is exactly half a full turn, so it equals π radians.",
        },
        "workedExample": {
            "title": "Arc length",
            "statement": "A sector has radius 6 cm and central angle π/3 radians.",
            "steps": ["Use ℓ = rθ.", "ℓ = 6 × π/3.", "ℓ = 2π cm."],
            "answer": "2π cm",
        },
        "questions": [
            {"prompt": "What is sin(π/2)?", "options": ["1", "0", "−1", "√2/2"], "answer": 0, "explanation": "At π/2 the unit-circle point is (0, 1)."},
            {"prompt": "What is the period of y = sin x?", "options": ["2π", "π", "π/2", "4π"], "answer": 0, "explanation": "Sine repeats every full revolution, 2π."},
            {"prompt": "Which rule relates a, b, c to the angles of a triangle?", "options": ["Sine rule", "Pythagoras only", "Quadratic formula", "Binomial theorem"], "answer": 0, "explanation": "The sine rule states a/sin A = b/sin B = c/sin C."},
        ],
    },
    "2.1": {
        "title": "Exponential functions", "hours": 10,
        "videoId": "7OstCuWfV9A", "videoTitle": "Graphing Exponentials & Logs (1 of 5: Fundamental graphs)",
        "summary": "Work with indices, exponentials, radicals and exponential models.",
        "interactive": {
            "prompt": "Evaluate 2⁻².",
            "options": ["1/4", "−4", "4", "−1/4"], "answer": 0,
            "explanation": "A negative index means reciprocal: 2⁻² = 1/2² = 1/4.",
        },
        "workedExample": {
            "title": "Compound growth",
            "statement": "$800 grows at 5% per year. What is its value after 2 years?",
            "steps": ["Use A = P(1 + r)ⁿ.", "A = 800(1.05)².", "A = 800 × 1.1025 = 882."],
            "answer": "$882",
        },
        "questions": [
            {"prompt": "Convert 3^(1/2) to a radical.", "options": ["√3", "3√2", "1/√3", "3²"], "answer": 0, "explanation": "A fractional index 1/2 denotes a square root."},
            {"prompt": "What is the horizontal asymptote of y = 2ˣ?", "options": ["y = 0", "x = 0", "y = 2", "x = 2"], "answer": 0, "explanation": "As x → −∞, 2ˣ approaches 0."},
            {"prompt": "Solve 2ˣ = 8.", "options": ["x = 3", "x = 4", "x = 2", "x = 8"], "answer": 0, "explanation": "8 = 2³, so x = 3."},
        ],
    },
    "2.2": {
        "title": "Arithmetic and geometric sequences and series", "hours": 15,
        "videoId": "JV5gLfXAEPk", "videoTitle": "Series & Sequences Introduction (1 of 3: Basic definitions)",
        "summary": "Use recursive and explicit formulas for arithmetic and geometric patterns.",
        "interactive": {
            "prompt": "A geometric sequence has t₁ = 3 and r = 2. What is t₄?",
            "options": ["24", "12", "18", "48"], "answer": 0,
            "explanation": "t₄ = 3 × 2³ = 24.",
        },
        "workedExample": {
            "title": "Sum of a geometric series",
            "statement": "Find 3 + 6 + 12 + 24 + 48.",
            "steps": ["Here t₁ = 3, r = 2 and n = 5.", "Use Sₙ = t₁(rⁿ − 1)/(r − 1).", "S₅ = 3(2⁵ − 1)/(2 − 1) = 93."],
            "answer": "93",
        },
        "questions": [
            {"prompt": "What is the next term of 5, 9, 13, 17?", "options": ["21", "20", "19", "22"], "answer": 0, "explanation": "The common difference is 4."},
            {"prompt": "What is tₙ for an arithmetic sequence?", "options": ["t₁ + (n − 1)d", "t₁ + nd", "t₁rⁿ", "t₁ + d/n"], "answer": 0, "explanation": "There are n − 1 steps after the first term."},
            {"prompt": "When does a geometric sequence approach 0?", "options": ["When |r| < 1", "When r > 1", "When r = 1", "For every r"], "answer": 0, "explanation": "Powers of r shrink toward zero when |r| < 1."},
        ],
    },
    "2.3": {
        "title": "Introduction to differential calculus", "hours": 30,
        "videoId": "8oSSNUGcM24", "videoTitle": "Prologue to Calculus (3 of 5: The difference quotient)",
        "summary": "Interpret average and instantaneous rates of change and differentiate polynomials.",
        "interactive": {
            "prompt": "What is the derivative of x³ with respect to x?",
            "options": ["3x²", "x²", "3x", "x⁴/4"], "answer": 0,
            "explanation": "Use the power rule: d/dx(x³) = 3x².",
        },
        "workedExample": {
            "title": "Tangent to a curve",
            "statement": "Find the gradient of y = x² at x = 3.",
            "steps": ["Differentiate: dy/dx = 2x.", "Evaluate at x = 3.", "The gradient is 6."],
            "answer": "6",
        },
        "questions": [
            {"prompt": "What is d/dx(x⁵)?", "options": ["5x⁴", "x⁴", "5x", "x⁶/6"], "answer": 0, "explanation": "The power rule gives 5x⁴."},
            {"prompt": "What does the derivative represent geometrically?", "options": ["Gradient of a tangent", "Area under a curve", "A vertical asymptote", "A y-intercept"], "answer": 0, "explanation": "The derivative is the instantaneous rate of change and tangent gradient."},
            {"prompt": "If displacement is s = t³, what is velocity?", "options": ["3t²", "t²", "3t", "t³/3"], "answer": 0, "explanation": "Velocity is ds/dt = 3t²."},
        ],
    },
    "3.1": {
        "title": "Further differentiation and applications", "hours": 20,
        "videoId": "KtQwEHZaiO4", "videoTitle": "Differentiating Exponential Functions (1 of 2: Reviewing simple derivatives)",
        "summary": "Differentiate exponential, trigonometric and composite functions and apply second derivatives.",
        "interactive": {
            "prompt": "What is d/dx(eˣ)?",
            "options": ["eˣ", "x eˣ⁻¹", "ln x", "e"], "answer": 0,
            "explanation": "e is the unique base for which the derivative of aˣ at zero is 1.",
        },
        "workedExample": {
            "title": "Chain rule",
            "statement": "Differentiate y = e^(2x).",
            "steps": ["Let u = 2x, so dy/du = eᵘ.", "du/dx = 2.", "Multiply: dy/dx = 2e^(2x)."],
            "answer": "2e^(2x)",
        },
        "questions": [
            {"prompt": "What is d/dx(sin x)?", "options": ["cos x", "−sin x", "−cos x", "tan x"], "answer": 0, "explanation": "The derivative of sine is cosine."},
            {"prompt": "What is d²/dx²(x³)?", "options": ["6x", "3x²", "6", "x"], "answer": 0, "explanation": "Differentiate 3x² again to get 6x."},
            {"prompt": "What does a positive second derivative indicate?", "options": ["Concave up", "Concave down", "Zero gradient", "Maximum always"], "answer": 0, "explanation": "A positive second derivative means the first derivative is increasing."},
        ],
    },
    "3.2": {
        "title": "Integrals", "hours": 20,
        "videoId": "0GA7gMFNrj8", "videoTitle": "Primitive Functions (1 of 2: What is anti-differentiation?)",
        "summary": "Reverse differentiation, calculate definite integrals and apply integration to area and motion.",
        "interactive": {
            "prompt": "What is ∫ x² dx?",
            "options": ["x³/3 + C", "2x + C", "x³ + C", "x²/2 + C"], "answer": 0,
            "explanation": "Increase the power and divide by the new power: x³/3 + C.",
        },
        "workedExample": {
            "title": "Definite integral",
            "statement": "Evaluate ∫₀² x dx.",
            "steps": ["An antiderivative is x²/2.", "Evaluate from 0 to 2.", "(2²/2) − (0²/2) = 2."],
            "answer": "2 square units",
        },
        "questions": [
            {"prompt": "What is ∫ 3x² dx?", "options": ["x³ + C", "3x³ + C", "6x + C", "x³/3 + C"], "answer": 0, "explanation": "∫3x² dx = 3(x³/3) + C = x³ + C."},
            {"prompt": "What is ∫₀¹ 2x dx?", "options": ["1", "2", "1/2", "0"], "answer": 0, "explanation": "[x²]₀¹ = 1 − 0 = 1."},
            {"prompt": "What does the fundamental theorem connect?", "options": ["Differentiation and integration", "Probability and statistics", "Sequences and series", "Algebra and geometry only"], "answer": 0, "explanation": "It links the derivative of an area function to the original function."},
        ],
    },
    "3.3": {
        "title": "Discrete random variables", "hours": 15,
        "videoId": "Lkom2Q13SaQ", "videoTitle": "Discrete Random Variables (1 of 3: Introduction)",
        "summary": "Model discrete chance, expected value, spread, Bernoulli and binomial distributions.",
        "interactive": {
            "prompt": "For 3 independent tosses of a fair coin, what is P(exactly 2 heads)?",
            "options": ["3/8", "1/2", "1/8", "1/4"], "answer": 0,
            "explanation": "C(3, 2)(1/2)²(1/2)¹ = 3/8.",
        },
        "workedExample": {
            "title": "Binomial probability",
            "statement": "A biased coin has P(heads) = 0.2. Find P(exactly 1 head in 2 tosses).",
            "steps": ["Use the binomial formula with n = 2, x = 1 and p = 0.2.", "P = C(2, 1)(0.2)(0.8).", "P = 0.32."],
            "answer": "0.32",
        },
        "questions": [
            {"prompt": "What is the mean of a Bernoulli variable with p = 0.4?", "options": ["0.4", "0.6", "0.24", "1"], "answer": 0, "explanation": "A Bernoulli variable has mean p."},
            {"prompt": "What is the variance of a Bernoulli variable with p = 0.4?", "options": ["0.24", "0.4", "0.6", "0.16"], "answer": 0, "explanation": "Variance is p(1 − p) = 0.4 × 0.6 = 0.24."},
            {"prompt": "For X ~ Binomial(4, 0.5), what is E[X]?", "options": ["2", "1", "4", "0.5"], "answer": 0, "explanation": "The binomial mean is np = 4 × 0.5 = 2."},
        ],
    },
    "4.1": {
        "title": "The logarithmic function", "hours": 18,
        "videoId": "K9q0E5ysDnw", "videoTitle": "Differentiating Logarithmic Functions (1 of 4: Developing intuitions)",
        "summary": "Use logarithms as inverse exponentials and differentiate natural logarithmic functions.",
        "interactive": {
            "prompt": "If 2³ = 8, what is log₂ 8?",
            "options": ["3", "2", "8", "1/3"], "answer": 0,
            "explanation": "The logarithm asks for the index: 2³ = 8, so the answer is 3.",
        },
        "workedExample": {
            "title": "Derivative of a natural logarithm",
            "statement": "Differentiate y = ln x.",
            "steps": ["Use the standard derivative formula.", "dy/dx = 1/x for x > 0."],
            "answer": "1/x",
        },
        "questions": [
            {"prompt": "What is log₁₀ 1000?", "options": ["3", "10", "100", "2"], "answer": 0, "explanation": "10³ = 1000."},
            {"prompt": "What is d/dx(ln x)?", "options": ["1/x", "x", "eˣ", "ln 10"], "answer": 0, "explanation": "The derivative of ln x is 1/x."},
            {"prompt": "What is ln x the inverse of?", "options": ["eˣ", "x²", "sin x", "log₁₀ x"], "answer": 0, "explanation": "Natural logarithm and exponential with base e are inverses."},
        ],
    },
    "4.2": {
        "title": "Continuous random variables and the normal distribution", "hours": 15,
        "videoId": "HZoHarCLnao", "videoTitle": "What are Continuous Random Variables? (1 of 3: Relation to discrete data)",
        "summary": "Use probability density functions, integrals and the normal distribution.",
        "interactive": {
            "prompt": "For f(x) = 2x on 0 ≤ x ≤ 1, what is P(0 ≤ X ≤ 1/2)?",
            "options": ["1/4", "1/2", "3/4", "1"], "answer": 0,
            "explanation": "Integrate: ∫₀^(1/2) 2x dx = [x²]₀^(1/2) = 1/4.",
        },
        "workedExample": {
            "title": "Expected value of a continuous variable",
            "statement": "For f(x) = 2x on [0, 1], find E[X].",
            "steps": ["Use E[X] = ∫ x f(x) dx.", "E[X] = ∫₀¹ 2x² dx.", "E[X] = [2x³/3]₀¹ = 2/3."],
            "answer": "2/3",
        },
        "questions": [
            {"prompt": "What is the total area under a probability density function?", "options": ["1", "0", "∞", "Depends on μ"], "answer": 0, "explanation": "The total probability must equal 1."},
            {"prompt": "What is the standard normal mean and standard deviation?", "options": ["Mean 0, SD 1", "Mean 1, SD 0", "Mean 0, SD 0", "Mean μ, SD σ"], "answer": 0, "explanation": "The standard normal distribution is N(0, 1)."},
            {"prompt": "How are normal probabilities calculated?", "options": ["Using technology or integrals", "By counting tiles only", "Using the quadratic formula", "They cannot be calculated"], "answer": 0, "explanation": "Use the normal CDF through technology or integrate the density."},
        ],
    },
    "4.3": {
        "title": "Interval estimates for proportions", "hours": 22,
        "videoId": "ueXB7XUVNUs", "videoTitle": "Statistical Proportions (1 of 2: What are they?)",
        "summary": "Use random samples, sampling distributions and confidence intervals for proportions.",
        "interactive": {
            "prompt": "In a sample of 100, 40 successes are observed. What is p̂?",
            "options": ["0.4", "40", "0.6", "0.04"], "answer": 0,
            "explanation": "The sample proportion is successes divided by sample size: 40/100 = 0.4.",
        },
        "workedExample": {
            "title": "Approximate confidence interval",
            "statement": "Use p̂ = 0.4, n = 100 and z = 1.96. Estimate the margin of error.",
            "steps": ["Standard error ≈ √(p̂(1 − p̂)/n).", "SE = √(0.4 × 0.6 / 100) ≈ 0.049.", "E = z × SE ≈ 1.96 × 0.049 ≈ 0.096."],
            "answer": "Approximately 0.096 (9.6 percentage points)",
        },
        "questions": [
            {"prompt": "What does a random sample help reduce?", "options": ["Selection bias", "Sample size", "The population", "The confidence level"], "answer": 0, "explanation": "Random selection gives every member a known chance of selection."},
            {"prompt": "What happens to the margin of error as n increases?", "options": ["It generally decreases", "It always increases", "It stays exactly the same", "It becomes infinite"], "answer": 0, "explanation": "The standard error contains √n in the denominator."},
            {"prompt": "What does a 95% confidence interval describe?", "options": ["A procedure that captures p in about 95% of repeated samples", "A 95% chance that p equals p̂", "The middle 95% of data values", "A guaranteed interval for every sample"], "answer": 0, "explanation": "Confidence concerns the long-run success rate of the interval procedure."},
        ],
    },
}

SUBHEADINGS = {
    "Combinations", "Language of events and sets", "Review of the fundamentals of probability",
    "Conditional probability and independence", "Lines and linear relationships", "Quadratic relationships",
    "Inverse proportion", "Powers and polynomials", "Graphs of relations", "Functions",
    "Cosine and sine rules", "Circular measure and radian measure", "Trigonometric functions",
    "Indices and the index laws", "Exponential functions", "Arithmetic sequences", "Geometric sequences",
    "Rates of change", "The concept of the derivative", "Computation of derivatives", "Properties of derivatives",
    "Applications of derivatives", "Anti-derivatives", "Logarithmic functions",
    "Calculus of the natural logarithmic function", "General discrete random variables", "Bernoulli distributions",
    "Binomial distributions", "Anti-differentiation", "Definite integrals", "Fundamental theorem",
    "Applications of integration", "General continuous random variables", "Normal distributions", "Random sampling",
    "Sample proportions", "Confidence intervals for proportions",
}


def pdf_pages(path: Path) -> list[str]:
    return [page.extract_text() or "" for page in PdfReader(str(path)).pages]


def clean_description(raw: str) -> str:
    lines = []
    for line in raw.splitlines():
        stripped = line.strip()
        if not stripped:
            continue
        if stripped in SUBHEADINGS or stripped.startswith("Topic ") or stripped.startswith("Unit "):
            break
        if stripped.startswith("Mathematics Methods |") or stripped == "Unit content":
            continue
        if re.fullmatch(r"\d+", stripped):
            continue
        lines.append(stripped)
    text = " ".join(lines)
    text = re.sub(r"\s+", " ", text).strip()
    text = re.sub(r"\s+([,.;:)])", r"\1", text)
    return text


def extract_lessons(year: int, pages: list[str], wanted_pages: range) -> list[dict]:
    content = "\n".join(pages[page - 1] for page in wanted_pages)
    matches = list(re.finditer(r"(?m)^([1-4]\.[1-3]\.\d+)\s+", content))
    lessons = []
    for index, match in enumerate(matches):
        end = matches[index + 1].start() if index + 1 < len(matches) else len(content)
        code = match.group(1)
        description = clean_description(content[match.end():end])
        topic = code.rsplit(".", 1)[0]
        title = description if len(description) <= 105 else description[:102].rsplit(" ", 1)[0] + "…"
        lessons.append({
            "code": code, "year": year, "unit": int(code.split(".")[0]), "topic": topic,
            "topicTitle": TOPICS[topic]["title"], "title": title, "description": description,
        })
    return lessons


def main() -> None:
    lessons = extract_lessons(11, pdf_pages(YEAR_11_PDF), range(11, 18))
    lessons += extract_lessons(12, pdf_pages(YEAR_12_PDF), range(12, 19))
    assert len(lessons) == 178, f"Expected 178 dot points, found {len(lessons)}"
    assert len({lesson["code"] for lesson in lessons}) == 178

    catalog_lessons = []
    for position, lesson in enumerate(lessons, start=1):
        topic = TOPICS[lesson["topic"]]
        item = dict(lesson)
        item.update({
            "position": position,
            "hours": topic["hours"],
            "summary": topic["summary"],
            "video": {
                "provider": "youtube", "id": topic["videoId"], "title": topic["videoTitle"],
                "channel": "Eddie Woo", "channelId": "UCq0EGvLTyy-LLT1oUSO_0FQ",
                "embedUrl": f"https://www.youtube.com/embed/{topic['videoId']}",
                "watchUrl": f"https://www.youtube.com/watch?v={topic['videoId']}",
                "thumbnailUrl": f"https://i.ytimg.com/vi/{topic['videoId']}/hqdefault.jpg",
                "localPath": None,
            },
            "interactive": copy.deepcopy(topic["interactive"]),
            "workedExample": copy.deepcopy(topic["workedExample"]),
            "questions": copy.deepcopy(topic["questions"]),
        })
        catalog_lessons.append(item)

    units = []
    for unit_number, year in [(1, 11), (2, 11), (3, 12), (4, 12)]:
        topic_ids = [topic_id for topic_id in TOPICS if int(topic_id.split(".")[0]) == unit_number]
        units.append({
            "id": str(unit_number), "year": year, "title": f"Unit {unit_number}",
            "topics": [{"id": topic_id, "title": TOPICS[topic_id]["title"], "hours": TOPICS[topic_id]["hours"]} for topic_id in topic_ids],
        })

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps({"units": units, "lessons": catalog_lessons}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(catalog_lessons)} lessons to {OUTPUT}")


if __name__ == "__main__":
    main()
