import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, ProgressBar, Tile } from '@carbon/react';
import { ArrowRight, Play } from '@carbon/icons-react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import ViewToggle from '../components/ViewToggle';
import MathText from '../components/MathText';
import { SyllabusCode, UnitIcon } from '../components/UnitIcon';
import { artworkSource } from '../utils/browser';

const UNIT_DETAILS = [
  { id: 1, year: 11, title: 'Foundations', description: 'Counting, functions and trigonometry.', color: 'blue' },
  { id: 2, year: 11, title: 'Rates & patterns', description: 'Exponentials, sequences and derivatives.', color: 'purple' },
  { id: 3, year: 12, title: 'Calculus & chance', description: 'Differentiation, integrals and discrete chance.', color: 'teal' },
  { id: 4, year: 12, title: 'Logs & inference', description: 'Logarithms, normal distribution and inference.', color: 'magenta' },
];

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [continueLesson, setContinueLesson] = useState(null);
  const [stats, setStats] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [unitView, setUnitView] = useState('card');

  useEffect(() => {
    api('/api/continue').then((data) => setContinueLesson(data.lesson)).catch(async () => {
      const cached = await window.StudyMathsOffline?.getCachedLessons().catch(() => []);
      if (cached?.length) setContinueLesson(cached[0]);
    });
    api('/api/lessons').then((data) => {
      setLessons(data.lessons);
      window.StudyMathsOffline?.cacheLessons(data.lessons).catch(() => {});
    }).catch(async () => {
      const cached = await window.StudyMathsOffline?.getCachedLessons().catch(() => []);
      if (cached?.length) setLessons(cached);
    });
    if (user) api('/api/stats').then(setStats).catch(() => setStats(null));
    else setStats(null);
  }, [user]);

  const unitLessons = (unit) => lessons.filter((lesson) => lesson.unit === unit).length;

  return (
    <div className="page home-page">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">SCSA · 2026</p>
          <h1>Maths Methods</h1>
          <p>Year 11 &amp; 12 · 178 dot points</p>
          <div className="hero-actions">
            <Button kind="primary" size="md" onClick={() => navigate(continueLesson ? `/lesson/${continueLesson.code}` : '/curriculum')} renderIcon={Play}>
              {continueLesson ? 'Continue' : 'Browse lessons'}
            </Button>
            <Link className="text-link" to="/curriculum">All lessons <ArrowRight size={16} /></Link>
          </div>
        </div>
        <div className="hero-art"><img src={artworkSource('/images/hero-study.svg', '/images/hero-study.png')} alt="" /></div>
      </section>

      {continueLesson && (
        <Tile className="continue-card">
          <div><p className="eyebrow">Continue</p><h2><SyllabusCode code={continueLesson.code} unit={continueLesson.unit} /> · <MathText text={continueLesson.topicTitle} /></h2></div>
          <Button kind="primary" size="md" onClick={() => navigate(`/lesson/${continueLesson.code}`)} renderIcon={ArrowRight}>Open</Button>
        </Tile>
      )}

      {user && stats && (
        <section className="progress-strip" aria-label="Course progress">
          <span>{stats.completed}/{stats.total} complete</span>
          <ProgressBar value={stats.percent} max={100} label="Course completion" />
        </section>
      )}

      <section className="home-units" aria-labelledby="units-heading">
        <div className="section-heading-row">
          <h2 id="units-heading">Units</h2>
          <ViewToggle view={unitView} onChange={setUnitView} label="Unit view" />
        </div>
        <div className={`unit-grid ${unitView === 'list' ? 'list-view' : ''}`}>
          {UNIT_DETAILS.map((unit) => (
            <Link to={`/curriculum?unit=${unit.id}`} className="unit-card" key={unit.id}>
              <div className="unit-card-label"><UnitIcon unit={unit.id} className="unit-card-icon" /><p className="unit-card-meta">Year {unit.year} · Unit {unit.id}</p></div>
              <h3>{unit.title}</h3>
              <p>{unit.description}</p>
              <span>{unitLessons(unit.id) || '—'} dot points <ArrowRight size={15} /></span>
            </Link>
          ))}
        </div>
      </section>

      {!user && <p className="simple-account-link"><Link to="/login">Log in to save progress</Link></p>}
    </div>
  );
}
