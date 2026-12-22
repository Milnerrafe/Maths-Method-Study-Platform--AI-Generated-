import { artworkSource } from '../utils/browser';

const UNIT_ICON_SOURCES = {
  1: { svg: '/images/units/unit-1.svg', png: '/images/units/unit-1.png' },
  2: { svg: '/images/units/unit-2.svg', png: '/images/units/unit-2.png' },
  3: { svg: '/images/units/unit-3.svg', png: '/images/units/unit-3.png' },
  4: { svg: '/images/units/unit-4.svg', png: '/images/units/unit-4.png' },
};

export function UnitIcon({ unit, className = '' }) {
  const sources = UNIT_ICON_SOURCES[Number(unit)];
  if (!sources) return null;
  const source = artworkSource(sources.svg, sources.png);
  return <img src={source} alt="" aria-hidden="true" className={`unit-icon ${className}`.trim()} />;
}

export function SyllabusCode({ code, unit, className = '', showIcon = true }) {
  return (
    <span className={`syllabus-code ${className}`.trim()}>
      {showIcon && <UnitIcon unit={unit} />}
      <span>{code}</span>
    </span>
  );
}

export function ThumbnailBadges({ code, unit }) {
  return (
    <>
      <UnitIcon unit={unit} className="thumbnail-unit-icon" />
      <SyllabusCode code={code} unit={unit} showIcon={false} className="thumbnail-syllabus-code" />
    </>
  );
}

export default UnitIcon;
