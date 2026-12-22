import { useEffect, useRef, useState } from 'react';

const VIEWBOX = { width: 320, height: 200 };

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (event) => setReduced(event.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return reduced;
}

function Axes({ width = VIEWBOX.width, height = VIEWBOX.height, padding = 24 }) {
  const midX = padding + (width - padding * 2) / 2;
  const midY = padding + (height - padding * 2) / 2;
  return (
    <g stroke="#c6c6c6" strokeWidth="1">
      <line x1={padding} y1={midY} x2={width - padding} y2={midY} />
      <line x1={midX} y1={padding} x2={midX} y2={height - padding} />
      <polygon points={`${width - padding},${midY} ${width - padding - 6},${midY - 3} ${width - padding - 6},${midY + 3}`} fill="#c6c6c6" stroke="none" />
      <polygon points={`${midX},${padding} ${midX - 3},${padding + 6} ${midX + 3},${padding + 6}`} fill="#c6c6c6" stroke="none" />
    </g>
  );
}

function QuadraticAnimation({ config, reduced }) {
  const { width, height } = VIEWBOX;
  const padding = 24;
  const midX = padding + (width - padding * 2) / 2;
  const baseY = height - padding - 20;
  const scale = (height - padding * 2 - 40) / 4;
  // Parabola: y = a(x-h)^2 + k, opening upward
  const points = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const x = padding + t * (width - padding * 2);
    const normalized = (x - midX) / ((width - padding * 2) / 2);
    const y = baseY - (normalized * normalized) * scale * 2;
    points.push(`${x},${y}`);
  }
  const pathData = `M ${points.join(' L ')}`;
  const dotX = midX;
  const dotY = baseY - 0; // at vertex

  return (
    <g>
      <Axes />
      <path d={pathData} fill="none" stroke="#0f62fe" strokeWidth="2.5" />
      {!reduced && (
        <circle r="5" fill="#da1e28">
          <animateMotion dur="3s" repeatCount="indefinite" path={pathData} />
        </circle>
      )}
      {reduced && <circle cx={dotX} cy={dotY} r="5" fill="#da1e28" />}
      {!reduced && (
        <line x1={padding} y1={baseY} x2={width - padding} y2={baseY} stroke="#8d8d8d" strokeWidth="1" strokeDasharray="4 2">
          <animate attributeName="opacity" values="0.3;1;0.3" dur="2s" repeatCount="indefinite" />
        </line>
      )}
    </g>
  );
}

function DerivativeAnimation({ config, reduced }) {
  const { width, height } = VIEWBOX;
  const padding = 24;
  const midY = height / 2;
  // Cubic-like curve
  const points = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const x = padding + t * (width - padding * 2);
    const normalized = (t - 0.5) * 2;
    const y = midY - normalized * normalized * normalized * 60;
    points.push(`${x},${y}`);
  }
  const pathData = `M ${points.join(' L ')}`;

  return (
    <g>
      <Axes />
      <path d={pathData} fill="none" stroke="#0f62fe" strokeWidth="2.5" />
      {!reduced ? (
        <g>
          <circle r="4" fill="#da1e28">
            <animateMotion dur="4s" repeatCount="indefinite" path={pathData} />
          </circle>
          <line x1="-30" y1="0" x2="30" y2="0" stroke="#da1e28" strokeWidth="1.5" strokeDasharray="4 2">
            <animateMotion dur="4s" repeatCount="indefinite" path={pathData} rotate="auto" />
          </line>
        </g>
      ) : (
        <g>
          <circle cx={width / 2} cy={midY} r="4" fill="#da1e28" />
          <line x1={width / 2 - 30} y1={midY} x2={width / 2 + 30} y2={midY} stroke="#da1e28" strokeWidth="1.5" strokeDasharray="4 2" />
        </g>
      )}
    </g>
  );
}

function IntegralAnimation({ config, reduced }) {
  const { width, height } = VIEWBOX;
  const padding = 24;
  const baseY = height - padding;
  const topY = padding + 20;
  // Curve: y = x^2 scaled
  const curvePoints = [];
  const areaPoints = [];
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    const x = padding + t * (width - padding * 2 - 40) + 20;
    const normalized = t;
    const y = baseY - normalized * normalized * (baseY - topY);
    curvePoints.push(`${x},${y}`);
  }
  const curveData = `M ${curvePoints.join(' L ')}`;
  const areaData = `M ${padding + 20},${baseY} L ${curvePoints.join(' L ')} L ${padding + 20 + (width - padding * 2 - 40)},${baseY} Z`;

  return (
    <g>
      <Axes />
      <path d={curveData} fill="none" stroke="#0f62fe" strokeWidth="2.5" />
      {!reduced ? (
        <path d={areaData} fill="#0f62fe" opacity="0.2">
          <animate attributeName="opacity" values="0;0.3;0" dur="3s" repeatCount="indefinite" />
        </path>
      ) : (
        <path d={areaData} fill="#0f62fe" opacity="0.2" />
      )}
      {!reduced && (
        <line x1={padding + 20} y1={topY} x2={padding + 20} y2={baseY} stroke="#da1e28" strokeWidth="2">
          <animate attributeName="x1" values={`${padding + 20};${width - padding - 20};${padding + 20}`} dur="3s" repeatCount="indefinite" />
          <animate attributeName="x2" values={`${padding + 20};${width - padding - 20};${padding + 20}`} dur="3s" repeatCount="indefinite" />
        </line>
      )}
    </g>
  );
}

function TrigonometryAnimation({ config, reduced }) {
  const { width, height } = VIEWBOX;
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) / 2 - 30;

  return (
    <g>
      <circle cx={cx} cy={cy} r={radius} fill="none" stroke="#c6c6c6" strokeWidth="1.5" />
      <line x1={cx - radius - 10} y1={cy} x2={cx + radius + 10} y2={cy} stroke="#c6c6c6" strokeWidth="1" />
      <line x1={cx} y1={cy - radius - 10} x2={cx} y2={cy + radius + 10} stroke="#c6c6c6" strokeWidth="1" />
      {!reduced ? (
        <g>
          <line x1={cx} y1={cy} x2={cx + radius} y2={cy} stroke="#0f62fe" strokeWidth="2">
            <animateTransform attributeName="transform" type="rotate" from={`0 ${cx} ${cy}`} to={`360 ${cx} ${cy}`} dur="4s" repeatCount="indefinite" />
          </line>
          <circle cx={cx + radius} cy={cy} r="4" fill="#da1e28">
            <animateTransform attributeName="transform" type="rotate" from={`0 ${cx} ${cy}`} to={`360 ${cx} ${cy}`} dur="4s" repeatCount="indefinite" />
          </circle>
        </g>
      ) : (
        <g>
          <line x1={cx} y1={cy} x2={cx + radius * 0.707} y2={cy - radius * 0.707} stroke="#0f62fe" strokeWidth="2" />
          <circle cx={cx + radius * 0.707} cy={cy - radius * 0.707} r="4" fill="#da1e28" />
        </g>
      )}
    </g>
  );
}

function ProbabilityAnimation({ config, reduced }) {
  const { width, height } = VIEWBOX;
  const padding = 24;
  const baseY = height - padding;
  const barCount = 7;
  const barWidth = (width - padding * 2) / barCount - 8;
  const heights = [0.3, 0.5, 0.8, 1.0, 0.8, 0.5, 0.3];
  const maxHeight = baseY - padding - 20;

  return (
    <g>
      <line x1={padding} y1={baseY} x2={width - padding} y2={baseY} stroke="#c6c6c6" strokeWidth="1.5" />
      {heights.map((h, i) => {
        const x = padding + i * (barWidth + 8) + 4;
        const barHeight = h * maxHeight;
        const y = baseY - barHeight;
        return (
          <rect key={i} x={x} y={y} width={barWidth} height={barHeight} fill="#0f62fe" opacity="0.7">
            {!reduced && (
              <animate attributeName="height" values={`0;${barHeight};${barHeight}`} dur="2s" begin={`${i * 0.15}s`} repeatCount="indefinite" />
            )}
            {!reduced && (
              <animate attributeName="y" values={`${baseY};${y};${y}`} dur="2s" begin={`${i * 0.15}s`} repeatCount="indefinite" />
            )}
          </rect>
        );
      })}
    </g>
  );
}

function LogarithmAnimation({ config, reduced }) {
  const { width, height } = VIEWBOX;
  const padding = 24;
  const midX = width / 2;
  const midY = height / 2;
  const scale = 40;

  // Exponential: y = e^x (reflected)
  const expPoints = [];
  const logPoints = [];
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    const x = padding + t * (width - padding * 2);
    const normalized = (t - 0.5) * 2;
    const expY = midY + normalized * normalized * normalized * scale * 0.5;
    const logY = midY - normalized * normalized * normalized * scale * 0.5;
    expPoints.push(`${x},${Math.min(height - padding, Math.max(padding, expY))}`);
    logPoints.push(`${x},${Math.min(height - padding, Math.max(padding, logY))}`);
  }

  return (
    <g>
      <Axes />
      <polyline points={expPoints.join(' ')} fill="none" stroke="#0f62fe" strokeWidth="2" strokeDasharray="6 3">
        {!reduced && <animate attributeName="stroke-dashoffset" values="0;-18" dur="1s" repeatCount="indefinite" />}
      </polyline>
      <polyline points={logPoints.join(' ')} fill="none" stroke="#da1e28" strokeWidth="2" strokeDasharray="6 3">
        {!reduced && <animate attributeName="stroke-dashoffset" values="0;-18" dur="1s" repeatCount="indefinite" />}
      </polyline>
    </g>
  );
}

function SequencesAnimation({ config, reduced }) {
  const { width, height } = VIEWBOX;
  const padding = 24;
  const baseY = height - padding - 20;
  const termCount = 6;
  const stepX = (width - padding * 2) / termCount;
  const terms = [0.2, 0.35, 0.5, 0.65, 0.8, 0.95]; // arithmetic-like growth

  return (
    <g>
      <line x1={padding} y1={baseY} x2={width - padding} y2={baseY} stroke="#c6c6c6" strokeWidth="1" />
      {terms.map((t, i) => {
        const x = padding + i * stepX + stepX / 2;
        const barHeight = t * (baseY - padding - 20);
        const y = baseY - barHeight;
        return (
          <g key={i}>
            <rect x={x - 12} y={y} width="24" height={barHeight} fill="#0f62fe" opacity="0.6" rx="2" />
            {!reduced && (
              <circle cx={x} cy={y - 8} r="3" fill="#da1e28">
                <animate attributeName="opacity" values="0;1;0" dur="2s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
              </circle>
            )}
          </g>
        );
      })}
    </g>
  );
}

function FramesAnimation({ config, reduced }) {
  const frames = (config?.frames || []).slice(0, 4);
  return (
    <g>
      {frames.map((frame, index) => {
        const label = frame.label || `Step ${index + 1}`;
        const value = frame.expression || frame.number || frame.note || '';
        return (
          <g key={index} opacity={reduced ? 1 : 0.35}>
            {!reduced && <animate attributeName="opacity" values="0.35;1;0.35" dur="2s" begin={`${index * 0.5}s`} repeatCount="indefinite" />}
            <text x="20" y={32 + index * 44} fill="#0f62fe" fontSize="12" fontWeight="600">{label}</text>
            <text x="20" y={50 + index * 44} fill="#393939" fontSize="11">{String(value).slice(0, 72)}</text>
          </g>
        );
      })}
    </g>
  );
}

function BarsAnimation({ config, reduced }) {
  const source = config?.bars || (config?.terms || config?.cumulative || []).map((value, index) => ({ label: `t${index + 1}`, value }));
  const values = source.map((item) => Number(item.value) || 0).slice(0, 10);
  const labels = source.map((item) => item.label || `t${values.indexOf(item.value) + 1}`).slice(0, 10);
  const maximum = Math.max(...values.map((value) => Math.abs(value)), 1);
  const baseline = 105;
  const slot = (320 - 40) / Math.max(values.length, 1);
  return (
    <g>
      <line x1="20" y1={baseline} x2="300" y2={baseline} stroke="#c6c6c6" strokeWidth="1" />
      {values.map((value, index) => {
        const height = Math.abs(value) / maximum * 65;
        const x = 25 + index * slot;
        const y = value >= 0 ? baseline - height : baseline;
        return (
          <g key={index}>
            <rect x={x} y={y} width={Math.max(slot - 8, 8)} height={height} fill="#0f62fe" opacity="0.75">
              {!reduced && <animate attributeName="opacity" values="0.35;0.85;0.35" dur="2s" begin={`${index * 0.15}s`} repeatCount="indefinite" />}
            </rect>
            <text x={x} y="190" fill="#525252" fontSize="9">{String(labels[index] || '').slice(0, 12)}</text>
            <text x={x} y={value >= 0 ? y - 4 : y + height + 12} fill="#393939" fontSize="9">{value}</text>
          </g>
        );
      })}
    </g>
  );
}

function PointsAnimation({ config, reduced }) {
  const curves = config?.curves || (config?.points ? [{ label: config.line || 'Points', points: config.points }] : []);
  const allPoints = curves.flatMap((curve) => curve.points || []);
  const xs = allPoints.map((point) => Number(point.x));
  const ys = allPoints.map((point) => Number(point.y));
  const minX = Math.min(...xs, 0);
  const maxX = Math.max(...xs, 1);
  const minY = Math.min(...ys, 0);
  const maxY = Math.max(...ys, 1);
  const scaleX = (value) => 25 + (value - minX) / Math.max(maxX - minX, 1) * 270;
  const scaleY = (value) => 175 - (value - minY) / Math.max(maxY - minY, 1) * 140;
  const colors = ['#0f62fe', '#da1e28', '#6f42c1', '#008771'];
  return (
    <g>
      <Axes />
      {curves.map((curve, curveIndex) => {
        const points = curve.points || [];
        const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${scaleX(Number(point.x))} ${scaleY(Number(point.y))}`).join(' ');
        return (
          <g key={curveIndex}>
            {points.length > 1 && <path d={path} fill="none" stroke={colors[curveIndex % colors.length]} strokeWidth="2" />}
            {points.map((point, index) => (
              <circle key={index} cx={scaleX(Number(point.x))} cy={scaleY(Number(point.y))} r="4" fill={colors[curveIndex % colors.length]}>
                {!reduced && <animate attributeName="opacity" values="0.35;1;0.35" dur="2s" begin={`${index * 0.2}s`} repeatCount="indefinite" />}
              </circle>
            ))}
            <text x="25" y={20 + curveIndex * 14} fill={colors[curveIndex % colors.length]} fontSize="10">{String(curve.label || '').slice(0, 48)}</text>
          </g>
        );
      })}
    </g>
  );
}

function rowsFromConfig(config) {
  const keys = ['sampleTimes', 'keyTimes', 'candidates', 'stationaryPoints', 'tangents', 'samplePoints', 'steps', 'hValues', 'estimates', 'averageRates', 'termSteps'];
  const key = keys.find((candidate) => Array.isArray(config?.[candidate]));
  if (!key) return null;
  return config[key].slice(0, 6).map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return { label: `Item ${index + 1}`, value: String(item) };
    const label = item.label || item.interval || item.term || item.role
      || (item.t !== undefined ? `t = ${item.t}` : '')
      || (item.x !== undefined ? `x = ${item.x}` : '')
      || `Item ${index + 1}`;
    const value = Object.entries(item)
      .filter(([name]) => !['label', 'interval', 'term', 'role'].includes(name))
      .map(([name, entry]) => `${name}: ${typeof entry === 'object' ? JSON.stringify(entry) : entry}`)
      .join(' · ');
    return { label, value };
  });
}

function DataRowsAnimation({ config, reduced }) {
  const rows = rowsFromConfig(config) || [];
  return (
    <g>
      {rows.map((row, index) => (
        <g key={index} opacity={reduced ? 1 : 0.4}>
          {!reduced && <animate attributeName="opacity" values="0.4;1;0.4" dur="2s" begin={`${index * 0.35}s`} repeatCount="indefinite" />}
          <text x="20" y={28 + index * 28} fill="#0f62fe" fontSize="11" fontWeight="600">{String(row.label).slice(0, 28)}</text>
          <text x="105" y={28 + index * 28} fill="#393939" fontSize="10">{String(row.value).slice(0, 48)}</text>
        </g>
      ))}
    </g>
  );
}

function dataVariant(config) {
  if (config?.frames) return FramesAnimation;
  if (config?.bars || config?.terms || config?.cumulative) return BarsAnimation;
  if (config?.points || config?.curves) return PointsAnimation;
  if (rowsFromConfig(config)) return DataRowsAnimation;
  return null;
}

function ConfigMessage({ config }) {
  const message = config?.message || config?.label || config?.caption || config?.highlight
    || config?.curve || config?.function || config?.displacement || config?.velocity
    || config?.derivative || config?.line || config?.relationship || config?.model
    || config?.rule || config?.concept;
  if (!message) return null;
  const display = String(message).length > 100 ? `${String(message).slice(0, 97)}...` : String(message);
  return <text x="16" y="190" fill="#525252" fontSize="10">{display}</text>;
}

function CubicAnimation({ config, reduced }) {
  const { width, height } = VIEWBOX;
  const padding = 24;
  const midY = height / 2;
  const points = [];
  for (let i = 0; i <= 40; i += 1) {
    const t = i / 40;
    const x = padding + t * (width - padding * 2);
    const normalized = (t - 0.5) * 2;
    const y = midY - normalized * normalized * normalized * 45;
    points.push(`${x},${y}`);
  }
  const pathData = `M ${points.join(' L ')}`;
  return (
    <g>
      <Axes />
      <path d={pathData} fill="none" stroke="#0f62fe" strokeWidth="2.5" />
      {!reduced ? (
        <circle r="5" fill="#da1e28">
          <animateMotion dur="4s" repeatCount="indefinite" path={pathData} />
        </circle>
      ) : <circle cx={width / 2} cy={midY} r="5" fill="#da1e28" />}
    </g>
  );
}

function ExponentialAnimation({ config, reduced }) {
  const { width, height } = VIEWBOX;
  const padding = 24;
  const baseY = height - padding - 20;
  const ratio = Number(config?.ratio) > 0 ? Number(config.ratio) : 2;
  const initial = Number(config?.initial) || 1;
  const points = [];
  for (let i = 0; i <= 40; i += 1) {
    const t = i / 40;
    const x = padding + t * (width - padding * 2);
    const rawY = baseY - initial * Math.pow(ratio, t * 4) * 12;
    const y = Math.min(height - padding, Math.max(padding, rawY));
    points.push(`${x},${y}`);
  }
  const pathData = `M ${points.join(' L ')}`;
  return (
    <g>
      <Axes />
      <path d={pathData} fill="none" stroke="#0f62fe" strokeWidth="2.5" />
      {!reduced ? (
        <circle r="5" fill="#da1e28">
          <animateMotion dur="4s" repeatCount="indefinite" path={pathData} />
        </circle>
      ) : <circle cx={padding} cy={baseY - initial * 12} r="5" fill="#da1e28" />}
    </g>
  );
}

function PowerAnimation({ config, reduced }) {
  const { width, height } = VIEWBOX;
  const padding = 24;
  const midY = height / 2;
  const power = Number(config?.power || config?.n) || 3;
  const points = [];
  for (let i = 0; i <= 40; i += 1) {
    const t = i / 40;
    const x = padding + t * (width - padding * 2);
    const normalized = (t - 0.5) * 2;
    const rawY = midY - Math.pow(normalized, power) * 45;
    const y = Math.min(height - padding, Math.max(padding, rawY));
    points.push(`${x},${y}`);
  }
  const pathData = `M ${points.join(' L ')}`;
  return (
    <g>
      <Axes />
      <path d={pathData} fill="none" stroke="#0f62fe" strokeWidth="2.5" />
      {!reduced ? (
        <circle r="5" fill="#da1e28">
          <animateMotion dur="4s" repeatCount="indefinite" path={pathData} />
        </circle>
      ) : <circle cx={width / 2} cy={midY} r="5" fill="#da1e28" />}
    </g>
  );
}

function NormalAnimation({ config, reduced }) {
  const { width, height } = VIEWBOX;
  const padding = 24;
  const baseY = height - padding - 20;
  const mean = Number(config?.mean) || 0;
  const deviation = Math.abs(Number(config?.sd)) || 1;
  const points = [];
  const area = [];
  for (let i = 0; i <= 60; i += 1) {
    const xValue = -4 + i / 60 * 8;
    const x = padding + i / 60 * (width - padding * 2);
    const density = Math.exp(-0.5 * Math.pow((xValue - mean) / deviation, 2));
    const y = baseY - density * 125;
    points.push(`${x},${y}`);
    area.push(`${x},${y}`);
  }
  const curve = `M ${points.join(' L ')}`;
  const shaded = `M ${padding},${baseY} L ${area.join(' L ')} L ${width - padding},${baseY} Z`;
  return (
    <g>
      <Axes />
      <path d={shaded} fill="#0f62fe" opacity={reduced ? 0.18 : 0.12}>
        {!reduced && <animate attributeName="opacity" values="0.08;0.28;0.08" dur="3s" repeatCount="indefinite" />}
      </path>
      <path d={curve} fill="none" stroke="#0f62fe" strokeWidth="2.5" />
      <line x1={padding + (width - padding * 2) / 2} y1={padding} x2={padding + (width - padding * 2) / 2} y2={baseY} stroke="#da1e28" strokeDasharray="4 2" />
    </g>
  );
}

function DefaultAnimation({ config, reduced }) {
  const { width, height } = VIEWBOX;
  const cx = width / 2;
  const cy = height / 2;

  return (
    <g>
      {!reduced ? (
        <circle cx={cx} cy={cy} r="40" fill="none" stroke="#0f62fe" strokeWidth="2">
          <animate attributeName="r" values="20;50;20" dur="3s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0.4;1" dur="3s" repeatCount="indefinite" />
        </circle>
      ) : (
        <circle cx={cx} cy={cy} r="40" fill="none" stroke="#0f62fe" strokeWidth="2" />
      )}
      <circle cx={cx} cy={cy} r="6" fill="#da1e28" />
    </g>
  );
}

const VARIANTS = {
  quadratic: QuadraticAnimation,
  derivative: DerivativeAnimation,
  integral: IntegralAnimation,
  trigonometry: TrigonometryAnimation,
  probability: ProbabilityAnimation,
  logarithm: LogarithmAnimation,
  sequences: SequencesAnimation,
  cubic: CubicAnimation,
  exponential: ExponentialAnimation,
  power: PowerAnimation,
  normal: NormalAnimation,
};

export default function SvgMathAnimation({ animation, lessonCode }) {
  const svgRef = useRef(null);
  const reduced = useReducedMotion();
  const type = animation?.type || 'default';
  const title = animation?.title || 'Math animation';
  const description = animation?.description || '';
  const config = animation?.config || {};
  const DataVariant = dataVariant(config);
  const Variant = DataVariant || VARIANTS[type] || DefaultAnimation;

  useEffect(() => {
    if (reduced && svgRef.current) {
      svgRef.current.pauseAnimations?.();
    } else if (svgRef.current) {
      svgRef.current.unpauseAnimations?.();
    }
  }, [reduced]);

  const titleId = `anim-title-${lessonCode || 'default'}-${type}`;
  const descId = `anim-desc-${lessonCode || 'default'}-${type}`;

  return (
    <figure className="svg-math-animation" aria-labelledby={titleId} aria-describedby={description ? descId : undefined}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEWBOX.width} ${VIEWBOX.height}`}
        role="img"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className="svg-math-animation-svg"
      >
        <title id={titleId}>{title}</title>
        {description && <desc id={descId}>{description}</desc>}
        <Variant config={config} reduced={reduced} />
        <ConfigMessage config={config} />
      </svg>
      <figcaption className="svg-math-animation-caption">
        <strong>{title}</strong>
        {description && <span>{description}</span>}
      </figcaption>
    </figure>
  );
}
