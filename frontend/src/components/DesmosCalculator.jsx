import { useEffect, useRef, useState } from 'react';
import { InlineNotification, Tile } from '@carbon/react';
import MathText from './MathText';

let configPromise;
let desmosPromise;

function getDesmosConfig() {
  if (!configPromise) {
    configPromise = fetch('/api/desmos/config', { credentials: 'same-origin' })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Desmos configuration unavailable');
        if (!data.enabled || !data.apiKey) throw new Error('Desmos is not configured');
        return data;
      })
      .catch((error) => {
        configPromise = null;
        throw error;
      });
  }
  return configPromise;
}

function loadDesmos(apiKey) {
  if (window.Desmos?.GraphingCalculator) return Promise.resolve();
  if (desmosPromise) return desmosPromise;
  desmosPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://www.desmos.com/api/v1.12/calculator.js?apiKey=${encodeURIComponent(apiKey)}`;
    script.async = true;
    script.onload = () => {
      if (window.Desmos?.GraphingCalculator) resolve();
      else {
        desmosPromise = null;
        reject(new Error('Desmos did not initialize'));
      }
    };
    script.onerror = () => {
      desmosPromise = null;
      reject(new Error('Desmos could not be loaded'));
    };
    document.head.appendChild(script);
  });
  return desmosPromise;
}

export default function DesmosCalculator({ config, lessonCode }) {
  const containerRef = useRef(null);
  const calculatorRef = useRef(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setError('');

    async function setup() {
      try {
        const { apiKey } = await getDesmosConfig();
        await loadDesmos(apiKey);
        if (cancelled || !containerRef.current) return;
        const calculator = window.Desmos.GraphingCalculator(containerRef.current, config.settings || {});
        calculatorRef.current = calculator;
        calculator.setExpressions(config.expressions || []);
        if (config.bounds) calculator.setMathBounds(config.bounds);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Desmos could not be loaded');
      }
    }

    setup();
    return () => {
      cancelled = true;
      if (calculatorRef.current) {
        calculatorRef.current.destroy();
        calculatorRef.current = null;
      }
    };
  }, [lessonCode, config]);

  if (error) {
    return <InlineNotification kind="info" title="Desmos unavailable" subtitle={error} lowContrast />;
  }

  return (
    <Tile className="desmos-tile">
      <div className="desmos-heading">
        <h3 aria-label={config.title}><MathText text={config.title} /></h3>
        <span>Desmos</span>
      </div>
      <div
        ref={containerRef}
        className="desmos-calculator"
        data-testid="desmos-calculator"
        role="region"
        aria-label={config.title}
      />
    </Tile>
  );
}
