const UNIT_ICON_SOURCES = {
  1: '/images/units/unit-1.svg',
  2: '/images/units/unit-2.svg',
  3: '/images/units/unit-3.svg',
  4: '/images/units/unit-4.svg',
};

export function UnitIcon({ unit, className = '' }) {
  const source = UNIT_ICON_SOURCES[Number(unit)];
  if (!source) return null;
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
