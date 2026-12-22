#!/usr/bin/env python3
"""Add curated Desmos calculator configurations to lesson content.

Run with --apply to update server/curriculum.json. The API key is deliberately
not stored here; the Flask server reads it from DESMOS_API_KEY at runtime.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / 'server' / 'curriculum.json'


def config(title: str, expressions: list[dict], bounds: dict | None = None, settings: dict | None = None) -> dict:
    result = {'title': title, 'expressions': expressions}
    if bounds:
        result['bounds'] = bounds
    if settings:
        result['settings'] = settings
    return result


def slider(identifier: str, latex: str, minimum: float, maximum: float, step: float = 0.1) -> dict:
    return {
        'id': identifier,
        'latex': latex,
        'sliderBounds': {'min': minimum, 'max': maximum, 'step': step},
    }


LINEAR = config('Explore slope and intercept', [
    slider('m', 'm=2', -5, 5), slider('c', 'c=1', -5, 5),
    {'id': 'line', 'latex': 'y=m*x+c', 'color': '#0f62fe'},
], {'left': -10, 'right': 10, 'bottom': -10, 'top': 10})

QUADRATIC = config('Explore quadratic transformations', [
    slider('a', 'a=1', -3, 3), slider('b', 'b=2', -5, 5), slider('c', 'c=1', -5, 5),
    {'id': 'parabola', 'latex': 'y=a*(x-b)^2+c', 'color': '#0f62fe'},
], {'left': -10, 'right': 10, 'bottom': -10, 'top': 10})

TRANSLATIONS = config('Translate a function graph', [
    slider('a', 'a=1', -5, 5), slider('b', 'b=1', -5, 5),
    {'id': 'f', 'latex': 'f(x)=x^2'},
    {'id': 'translated', 'latex': 'y=f(x-a)+b', 'color': '#0f62fe'},
], {'left': -10, 'right': 10, 'bottom': -10, 'top': 10})

TRIG = config('Explore trigonometric graph transformations', [
    slider('a', 'a=1', -3, 3), slider('b', 'b=1', 0.1, 3), slider('c', 'c=0', -6, 6),
    {'id': 'trig', 'latex': 'y=a*sin(b*(x-c))', 'color': '#0f62fe'},
], {'left': -12, 'right': 12, 'bottom': -4, 'top': 4}, {'degreeMode': False})

EXPONENTIAL = config('Explore exponential growth and translation', [
    slider('a', 'a=2', 0.1, 5), slider('b', 'b=0', -5, 5),
    {'id': 'exponential', 'latex': 'y=a^x+b', 'color': '#0f62fe'},
], {'left': -5, 'right': 5, 'bottom': -5, 'top': 10})

ARITHMETIC = config('Connect an arithmetic sequence to a linear model', [
    slider('n', 'n=1', 1, 10, 1),
    {'id': 'term', 'latex': 't_n=3+2*(n-1)'},
    {'id': 'model', 'latex': 'y=3+2*(x-1)', 'color': '#0f62fe'},
], {'left': 0, 'right': 10, 'bottom': 0, 'top': 25})

GEOMETRIC = config('Connect a geometric sequence to an exponential model', [
    slider('r', 'r=2', 0.1, 3), slider('n', 'n=1', 1, 10, 1),
    {'id': 'term', 'latex': 't_n=3*r^(n-1)'},
    {'id': 'model', 'latex': 'y=3*r^(x-1)', 'color': '#0f62fe'},
], {'left': 0, 'right': 10, 'bottom': 0, 'top': 100})

SECANT = config('See how the secant slope changes', [
    slider('h', 'h=1', 0.1, 4),
    {'id': 'curve', 'latex': 'y=x^2', 'color': '#0f62fe'},
    {'id': 'secant', 'latex': 'y=((1+h)^2-1)/h*(x-1)+1', 'color': '#da1e28'},
], {'left': -5, 'right': 5, 'bottom': -5, 'top': 10})

DERIVATIVE = config('Compare a function with its derivative', [
    {'id': 'curve', 'latex': 'y=x^2', 'color': '#0f62fe'},
    {'id': 'derivative', 'latex': 'y=2*x', 'color': '#da1e28'},
], {'left': -5, 'right': 5, 'bottom': -5, 'top': 10})

TANGENT = config('Move the tangent point on y = x²', [
    slider('a', 'a=3', -5, 5),
    {'id': 'curve', 'latex': 'y=x^2', 'color': '#0f62fe'},
    {'id': 'tangent', 'latex': 'y=2*a*(x-a)+a^2', 'color': '#da1e28'},
], {'left': -6, 'right': 6, 'bottom': -6, 'top': 15})

POWER_RULE = config('Visual check of the power rule', [
    slider('n', 'n=3', 1, 5, 1),
    {'id': 'power', 'latex': 'y=x^n', 'color': '#0f62fe'},
    {'id': 'derivative', 'latex': 'y=n*x^(n-1)', 'color': '#da1e28'},
], {'left': -5, 'right': 5, 'bottom': -5, 'top': 10})

STATIONARY = config('Stationary points and the first derivative', [
    {'id': 'curve', 'latex': 'y=x^3-3*x', 'color': '#0f62fe'},
    {'id': 'derivative', 'latex': 'y=3*x^2-3', 'color': '#da1e28'},
], {'left': -6, 'right': 6, 'bottom': -10, 'top': 10})

CONCAVITY = config('Second derivative and concavity', [
    {'id': 'curve', 'latex': 'y=x^3', 'color': '#0f62fe'},
    {'id': 'second-derivative', 'latex': 'y=6*x', 'color': '#da1e28'},
], {'left': -5, 'right': 5, 'bottom': -15, 'top': 15})

SECOND_DERIVATIVE_TEST = config('Second derivative test explorer', [
    {'id': 'curve', 'latex': 'y=x^3-3*x', 'color': '#0f62fe'},
    {'id': 'first-derivative', 'latex': 'y=3*x^2-3', 'color': '#da1e28'},
    {'id': 'second-derivative', 'latex': 'y=6*x', 'color': '#6f42c1'},
], {'left': -6, 'right': 6, 'bottom': -10, 'top': 10})

AREA = config('Area under y = x² from 0 to 2', [
    {'id': 'curve', 'latex': 'y=x^2', 'color': '#0f62fe'},
    {'id': 'bounds', 'latex': '0 <= x <= 2'},
    {'id': 'shaded-area', 'latex': '0 <= y <= x^2', 'color': '#78a9ff'},
], {'left': -1, 'right': 3, 'bottom': -1, 'top': 5})

BETWEEN_CURVES = config('Area between two curves', [
    {'id': 'parabola', 'latex': 'y=x^2', 'color': '#0f62fe'},
    {'id': 'line', 'latex': 'y=x', 'color': '#da1e28'},
    {'id': 'bounds', 'latex': '0 <= x <= 1'},
    {'id': 'shaded-area', 'latex': 'x^2 <= y <= x', 'color': '#78a9ff'},
], {'left': -1, 'right': 2, 'bottom': -1, 'top': 2})

MOTION = config('Position and velocity graphs', [
    {'id': 'position', 'latex': 'y=x^2', 'color': '#0f62fe'},
    {'id': 'velocity', 'latex': 'y=2*x', 'color': '#da1e28'},
], {'left': -5, 'right': 5, 'bottom': -5, 'top': 15})

LOGARITHM = config('Logarithm graph and translation', [
    slider('a', 'a=2', 1.1, 5), slider('b', 'b=0', -5, 5),
    {'id': 'logarithm', 'latex': 'y=ln(x)/ln(a)+b', 'color': '#0f62fe'},
], {'left': 0.01, 'right': 10, 'bottom': -5, 'top': 5})

NORMAL = config('Normal distribution explorer', [
    slider('mu', 'mu=0', -5, 5), slider('sigma', 'sigma=1', 0.1, 3),
    {'id': 'normal', 'latex': 'y=1/(sigma*sqrt(2*pi))*exp(-(x-mu)^2/(2*sigma^2))', 'color': '#0f62fe'},
], {'left': -10, 'right': 10, 'bottom': -0.1, 'top': 1})

SAMPLING = config('Approximate sampling distribution of a proportion', [
    slider('p', 'p=0.5', 0.05, 0.95, 0.05), slider('n', 'n=100', 10, 500, 10),
    {'id': 'mean', 'latex': 'mu=p'},
    {'id': 'standard-deviation', 'latex': 'sigma=sqrt(p*(1-p)/n)'},
    {'id': 'normal', 'latex': 'y=1/(sigma*sqrt(2*pi))*exp(-(x-mu)^2/(2*sigma^2))', 'color': '#0f62fe'},
], {'left': -0.2, 'right': 1.2, 'bottom': 0, 'top': 15})

DISCRIMINANT_QUESTION = config('Discriminant: x² − 4x + 4', [
    {'id': 'curve', 'latex': 'y=x^2-4*x+4', 'color': '#0f62fe'},
    {'id': 'x-axis', 'latex': 'y=0', 'color': '#da1e28'},
    {'id': 'derivative', 'latex': 'y=2*x-4', 'color': '#6f42c1'},
], {'left': -2, 'right': 6, 'bottom': -2, 'top': 6})

TANGENT_QUESTION = config('Derivative as tangent gradient', [
    slider('a', 'a=3', -5, 5),
    {'id': 'curve', 'latex': 'y=x^2', 'color': '#0f62fe'},
    {'id': 'tangent', 'latex': 'y=2*a*(x-a)+a^2', 'color': '#da1e28'},
], {'left': -6, 'right': 6, 'bottom': -6, 'top': 15})

INTEGRAL_QUESTION = config('Area under y = 2x from 0 to 1', [
    {'id': 'curve', 'latex': 'y=2*x', 'color': '#0f62fe'},
    {'id': 'bounds', 'latex': '0 <= x <= 1'},
    {'id': 'shaded-area', 'latex': '0 <= y <= 2*x', 'color': '#78a9ff'},
], {'left': -1, 'right': 2, 'bottom': -1, 'top': 3})

UNIT_CIRCLE = config('Explore the unit circle with an angle slider', [
    slider('t', 't=0', 0, 6.283, 0.1),
    {'id': 'circle', 'latex': 'x^2+y^2=1', 'color': '#0f62fe'},
    {'id': 'x-coordinate', 'latex': 'x=cos(t)', 'color': '#da1e28'},
    {'id': 'y-coordinate', 'latex': 'y=sin(t)', 'color': '#6f42c1'},
], {'left': -2, 'right': 2, 'bottom': -2, 'top': 2})

FIRST_PRINCIPLES = config('Approach the derivative as h approaches zero', [
    slider('h', 'h=1', 0.1, 3, 0.1),
    {'id': 'curve', 'latex': 'y=x^2', 'color': '#0f62fe'},
    {'id': 'difference-quotient', 'latex': 'y=((x+h)^2-x^2)/h', 'color': '#da1e28'},
    {'id': 'derivative', 'latex': 'y=2*x', 'color': '#6f42c1'},
], {'left': -5, 'right': 5, 'bottom': -5, 'top': 10})

CHAIN_RULE = config('Compare a composite function with its chain-rule derivative', [
    {'id': 'composite', 'latex': 'y=(x^2+1)^3', 'color': '#0f62fe'},
    {'id': 'derivative', 'latex': 'y=3*(x^2+1)^2*(2*x)', 'color': '#da1e28'},
], {'left': -3, 'right': 3, 'bottom': -5, 'top': 30})

EXPONENTIAL_EQUATION = config('Solve an exponential equation graphically', [
    slider('a', 'a=2', 1.1, 4, 0.1),
    {'id': 'exponential', 'latex': 'y=a^x', 'color': '#0f62fe'},
    {'id': 'target', 'latex': 'y=8', 'color': '#da1e28'},
], {'left': -2, 'right': 5, 'bottom': -2, 'top': 12})

FRACTIONAL_INDICES = config('Compare roots with fractional exponents', [
    slider('n', 'n=2', 2, 5, 1),
    {'id': 'root', 'latex': 'y=x^(1/n)', 'color': '#0f62fe'},
    {'id': 'power', 'latex': 'y=x^n', 'color': '#da1e28'},
], {'left': -3, 'right': 3, 'bottom': -3, 'top': 10})

REVERSE_DERIVATIVE = config('Connect anti-differentiation with a family of curves', [
    slider('c', 'c=0', -3, 3, 0.5),
    {'id': 'derivative', 'latex': 'y=2*x', 'color': '#da1e28'},
    {'id': 'antiderivative', 'latex': 'y=x^2+c', 'color': '#0f62fe'},
], {'left': -5, 'right': 5, 'bottom': -5, 'top': 15})

LOG_EQUATION = config('Solve a logarithmic equation graphically', [
    {'id': 'logarithm', 'latex': 'y=ln(x)', 'color': '#0f62fe'},
    {'id': 'target', 'latex': 'y=2', 'color': '#da1e28'},
], {'left': 0.01, 'right': 10, 'bottom': -2, 'top': 5})

STANDARD_NORMAL = config('Explore the standard normal density', [
    slider('z', 'z=0', -4, 4, 0.1),
    {'id': 'normal', 'latex': 'y=1/sqrt(2*pi)*exp(-x^2/2)', 'color': '#0f62fe'},
    {'id': 'marker', 'latex': 'x=z', 'color': '#da1e28'},
], {'left': -5, 'right': 5, 'bottom': -0.1, 'top': 0.5})


LESSON_EXAMPLES = {
    '1.2.1': LINEAR,
    '1.2.4': QUADRATIC,
    '1.2.22': TRANSLATIONS,
    '1.3.9': TRIG,
    '2.1.5': EXPONENTIAL,
    '2.2.2': ARITHMETIC,
    '2.2.6': GEOMETRIC,
    '2.3.4': SECANT,
    '2.3.6': DERIVATIVE,
    '2.3.9': TANGENT,
    '2.3.12': POWER_RULE,
    '2.3.20': STATIONARY,
    '3.1.13': CONCAVITY,
    '3.1.14': SECOND_DERIVATIVE_TEST,
    '3.2.10': AREA,
    '3.2.20': BETWEEN_CURVES,
    '3.2.21': MOTION,
    '4.1.6': LOGARITHM,
    '4.2.6': NORMAL,
    '4.3.5': SAMPLING,
    '1.2.2': LINEAR,
    '1.2.5': QUADRATIC,
    '1.2.7': DISCRIMINANT_QUESTION,
    '1.2.17': UNIT_CIRCLE,
    '1.3.2': UNIT_CIRCLE,
    '1.3.7': UNIT_CIRCLE,
    '1.3.10': TRIG,
    '1.3.11': TRIG,
    '2.1.2': FRACTIONAL_INDICES,
    '2.1.7': EXPONENTIAL_EQUATION,
    '2.2.1': ARITHMETIC,
    '2.2.5': GEOMETRIC,
    '2.3.1': FIRST_PRINCIPLES,
    '2.3.5': FIRST_PRINCIPLES,
    '2.3.7': DERIVATIVE,
    '2.3.8': DERIVATIVE,
    '2.3.17': TANGENT,
    '3.1.8': CHAIN_RULE,
    '3.1.9': CHAIN_RULE,
    '3.2.1': REVERSE_DERIVATIVE,
    '3.2.2': REVERSE_DERIVATIVE,
    '3.2.3': REVERSE_DERIVATIVE,
    '4.1.7': LOG_EQUATION,
    '4.1.9': LOGARITHM,
    '4.2.2': STANDARD_NORMAL,
    '4.2.7': STANDARD_NORMAL,
    '4.3.4': SAMPLING,
    '4.3.8': SAMPLING,
}

QUESTION_EXAMPLES = {
    ('1.2.4', 1): DISCRIMINANT_QUESTION,
    ('2.3.6', 1): TANGENT_QUESTION,
    ('3.2.10', 1): INTEGRAL_QUESTION,
    ('1.2.7', 1): DISCRIMINANT_QUESTION,
    ('2.3.1', 1): FIRST_PRINCIPLES,
    ('2.3.5', 1): FIRST_PRINCIPLES,
    ('3.1.8', 1): CHAIN_RULE,
    ('3.2.1', 1): REVERSE_DERIVATIVE,
    ('4.1.7', 1): LOG_EQUATION,
}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--apply', action='store_true', help='Write the updated catalog')
    args = parser.parse_args()
    catalog = json.loads(CATALOG.read_text(encoding='utf-8'))
    lessons = {lesson['code']: lesson for lesson in catalog['lessons']}
    required = set(LESSON_EXAMPLES) | {code for code, _ in QUESTION_EXAMPLES}
    missing = sorted(required - set(lessons))
    if missing:
        raise SystemExit('Unknown lesson codes: ' + ', '.join(missing))

    changed = 0
    for code, calculator in LESSON_EXAMPLES.items():
        lessons[code]['interactive']['desmos'] = calculator
        changed += 1
    for (code, index), calculator in QUESTION_EXAMPLES.items():
        questions = lessons[code]['questions']
        if not 0 <= index < len(questions):
            raise SystemExit(f'Invalid question index for {code}: {index}')
        questions[index]['desmos'] = calculator
        changed += 1

    print(f'Desmos configurations: {len(LESSON_EXAMPLES)} lessons, {len(QUESTION_EXAMPLES)} questions, {changed} total')
    if args.apply:
        temporary = CATALOG.with_name(f'.{CATALOG.name}.tmp')
        temporary.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        temporary.replace(CATALOG)
        print(f'Updated {CATALOG}')
    else:
        print('Dry run only; rerun with --apply to write the catalog.')


if __name__ == '__main__':
    main()
