import React from 'react';
import katex from 'katex';
import { BlockMath, InlineMath } from 'react-katex';
import 'katex/dist/katex.min.css';

const SUPERSCRIPTS = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', 'ⁿ': 'n', '⁻': '-' };
const SUBSCRIPTS = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', 'ₙ': 'n', 'ᵢ': 'i' };
const SYMBOLS = {
  '×': String.raw`\times `, '÷': String.raw`\div `, '−': '-', '≤': String.raw`\leq `, '≥': String.raw`\geq `,
  '≠': String.raw`\neq `, '→': String.raw`\to `, '∩': String.raw`\cap `, '∪': String.raw`\cup `, '∑': String.raw`\sum `,
  '∫': String.raw`\int `, '∞': String.raw`\infty `, '±': String.raw`\pm `, '∈': String.raw`\in `, '∉': String.raw`\notin `,
  '⊂': String.raw`\subset `, '∧': String.raw`\land `, '∨': String.raw`\lor `, 'π': String.raw`\pi `, 'μ': String.raw`\mu `,
  'σ': String.raw`\sigma `, 'δ': String.raw`\delta `, 'θ': String.raw`\theta `, '′': "'", '√': String.raw`\surd `,
};
const STRONG_MATH = /[=≤≥+−×÷!^₀-₉⁰-₉ⁿ∩∪∑∫→∞±∈∉⊂∧∨πμσδθ√′̂]/;
const MATH_WORD = /^(?:C|P|f|g|h|x|y|n|r|a|b|c|m|lim|sin|cos|tan|log|ln|exp)\b/i;
const NUMERIC = /^[\d.,()+-]+$/;

function hasMathAlphabet(token) {
  return [...token].some((char) => {
    const point = char.codePointAt(0);
    return point >= 0x1D400 && point <= 0x1D7FF;
  });
}

export function normalizeMath(tex) {
  let value = String(tex).trim();
  value = value.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ⁻]+/g, (match) => `^${[...match].map((char) => SUPERSCRIPTS[char] || char).join('')}`);
  value = value.replace(/[₀-₉ₙᵢ]/g, (match) => `_${SUBSCRIPTS[match] || match}`);
  value = value.replace(/([A-Za-z])̅/g, (_, letter) => String.raw`\bar{${letter}}`);
  value = value.replace(/([A-Za-z])̂/g, (_, letter) => String.raw`\hat{${letter}}`);
  value = [...value].map((char) => SYMBOLS[char] || char).join('').normalize('NFKC');
  value = [...value].map((char) => SYMBOLS[char] || char).join('');
  value = value.replace(/([A-Za-z])̅/g, (_, letter) => String.raw`\bar{${letter}}`);
  value = value.replace(/([A-Za-z])̂/g, (_, letter) => String.raw`\hat{${letter}}`);
  value = value.replace(/\b([A-Za-z])2\b/g, '$1^2').replace(/\b([A-Za-z])3\b/g, '$1^3');
  value = value.replace(/C\(([^(),]+),\s*([^()]+)\)/g, (_, first, second) => String.raw`\binom{${first}}{${second}}`);
  value = value.replace(/\\pi\s+2/g, String.raw`\frac{\pi}{2}`);
  return value.replace(/\s+/g, ' ').trim();
}

function tokenKind(token) {
  if (STRONG_MATH.test(token) || token.includes('/') || hasMathAlphabet(token)) return 'strong';
  if (/^[A-Za-z]+\s*\(/.test(token) && MATH_WORD.test(token)) return 'strong';
  if (MATH_WORD.test(token) || NUMERIC.test(token) || token.includes('(') || token.includes(')')) return 'candidate';
  return 'plain';
}

function MathSpan({ tex, display = false }) {
  const normalized = normalizeMath(tex);
  try {
    katex.renderToString(normalized, { displayMode: display, throwOnError: true, strict: false, trust: false });
  } catch {
    return <span className="math-fallback">{tex}</span>;
  }
  const Component = display ? BlockMath : InlineMath;
  return <Component math={normalized} />;
}

function PlainWithMath({ text }) {
  const tokens = text.split(/(\s+)/);
  const nodes = [];
  let math = [];
  let prose = [];
  let strong = false;
  let key = 0;

  const flushMath = () => {
    if (!math.length) return;
    const value = math.join('');
    nodes.push(strong
      ? <MathSpan key={`math-${key++}`} tex={value} />
      : <React.Fragment key={`plain-${key++}`}>{value}</React.Fragment>);
    math = [];
    strong = false;
  };
  const flushProse = () => {
    if (!prose.length) return;
    nodes.push(<React.Fragment key={`prose-${key++}`}>{prose.join('')}</React.Fragment>);
    prose = [];
  };

  for (const token of tokens) {
    if (!token) continue;
    if (/^\s+$/.test(token)) {
      (math.length ? math : prose).push(token);
      continue;
    }
    const kind = tokenKind(token);
    if (kind === 'plain') {
      flushMath();
      prose.push(token);
    } else {
      flushProse();
      math.push(token);
      if (kind === 'strong') strong = true;
    }
  }
  flushMath();
  flushProse();
  return nodes;
}

const EXPLICIT_MATH = /(\$\$[^$]+\$\$|\$[^$]+\$)/g;

export default function MathText({ text, className = '' }) {
  if (text === null || text === undefined) return null;
  const parts = String(text).split(EXPLICIT_MATH);
  return (
    <span className={`math-text ${className}`.trim()}>
      {parts.map((part, index) => {
        if (!part) return null;
        if (part.startsWith('$$') && part.endsWith('$$')) return <MathSpan key={index} tex={part.slice(2, -2)} display />;
        if (part.startsWith('$') && part.endsWith('$')) return <MathSpan key={index} tex={part.slice(1, -1)} />;
        return <React.Fragment key={index}><PlainWithMath text={part} /></React.Fragment>;
      })}
    </span>
  );
}
