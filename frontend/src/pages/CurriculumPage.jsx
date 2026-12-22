import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, InlineNotification, Loading, Search, Select, SelectItem, Tag, Tile } from '@carbon/react';
import { ArrowRight } from '@carbon/icons-react';
import { api } from '../api';
import ViewToggle from '../components/ViewToggle';
import MathText from '../components/MathText';

function cardImage(lesson) {
  if (lesson.unit === 1) return '/images/card-functions.svg';
  if (lesson.unit === 2 || lesson.unit === 3) return '/images/card-calculus.svg';
  return '/images/card-statistics.svg';
}

export default function CurriculumPage({ searchOnly = false }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [lessons, setLessons] = useState([]);
  const [searchMode, setSearchMode] = useState('lexical');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [view, setView] = useState('card');
  const year = searchParams.get('year') || '';
  const unit = searchParams.get('unit') || '';
  const urlQuery = searchParams.get('q') || '';

  useEffect(() => setQuery(urlQuery), [urlQuery]);

  useEffect(() => {
    if (searchOnly && !query) {
      setLessons([]);
      setLoading(false);
      setError('');
      setSearchMode('lexical');
      return;
    }
    const timer = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams();
      if (query) params.set('q', query);
      if (!searchOnly && year) params.set('year', year);
      if (!searchOnly && unit) params.set('unit', unit);
      api(`/api/lessons?${params.toString()}`)
        .then((data) => {
          setLessons(data.lessons);
          setSearchMode(data.searchMode || 'lexical');
          setError('');
          window.StudyMathsOffline?.cacheLessons(data.lessons).catch(() => {});
        })
        .catch(async (err) => {
          const cached = await window.StudyMathsOffline?.getCachedLessons().catch(() => []);
          if (cached?.length) {
            setSearchMode('lexical');
            const term = query.toLowerCase();
            setLessons(cached.filter((lesson) =>
              (!term || `${lesson.code} ${lesson.title} ${lesson.description} ${lesson.topicTitle}`.toLowerCase().includes(term)) &&
              (searchOnly || !year || String(lesson.year) === year) &&
              (searchOnly || !unit || String(lesson.unit) === unit)
            ));
          } else {
            setError(err.message);
          }
        })
        .finally(() => setLoading(false));
    }, query ? 250 : 0);
    return () => clearTimeout(timer);
  }, [query, year, unit, searchOnly]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    setSearchParams(next);
  };

  const clearFilters = () => {
    setQuery('');
    setSearchParams({});
  };

  return (
    <div className="page curriculum-page" aria-busy={loading}>
      <div className="page-heading">
        <div><h1>{searchOnly ? 'Search' : 'Lessons'}</h1></div>
        <div className="page-heading-actions">
          {searchMode === 'semantic' && <Tag type="purple">Semantic search</Tag>}
          <Tag type="blue">{lessons.length} lessons</Tag>
          <ViewToggle view={view} onChange={setView} label="Lesson view" />
        </div>
      </div>
      <Tile className={searchOnly ? 'search-only-panel' : 'filter-panel'}>
        <Search
          id="lesson-search"
          aria-label={searchOnly ? 'Site lesson search' : 'Curriculum lesson search'}
          labelText={searchOnly ? 'Site lesson search' : 'Curriculum lesson search'}
          placeholder="Search by topic or idea"
          closeButtonLabelText="Clear search"
          value={query}
          autoFocus={searchOnly}
          onChange={(event) => updateFilter('q', event.target.value)}
        />
        {!searchOnly && (
          <>
            <Select id="year-filter" labelText="Year" value={year} onChange={(event) => updateFilter('year', event.target.value)}>
              <SelectItem value="" text="All years" />
              <SelectItem value="11" text="Year 11" />
              <SelectItem value="12" text="Year 12" />
            </Select>
            <Select id="unit-filter" labelText="Unit" value={unit} onChange={(event) => updateFilter('unit', event.target.value)}>
              <SelectItem value="" text="All units" />
              {[1, 2, 3, 4].map((value) => <SelectItem key={value} value={String(value)} text={`Unit ${value}`} />)}
            </Select>
            <Button kind="ghost" size="md" onClick={clearFilters}>Clear</Button>
          </>
        )}
      </Tile>
      {error && <InlineNotification kind="error" title="Could not load lessons" subtitle={error} lowContrast />}
      {loading ? <Loading description="Loading lessons" /> : (
        <div className={`lesson-grid ${view === 'list' ? 'list-view' : ''}`}>
          {lessons.map((lesson) => (
            <Tile className="lesson-card" key={lesson.code}>
              <Link to={`/lesson/${lesson.code}`} className="lesson-card-link">
                <div className="lesson-card-image"><img src={cardImage(lesson)} alt="" loading="lazy" /><span className="lesson-code">{lesson.code}</span></div>
                <div className="lesson-card-body">
                  <div className="lesson-card-tags"><Tag size="sm" type="gray">Year {lesson.year}</Tag><Tag size="sm" type="blue">Unit {lesson.unit}</Tag>{lesson.progress?.status === 'completed' && <Tag size="sm" type="green">Done</Tag>}</div>
                  <h2><MathText text={lesson.topicTitle} /></h2>
                  <p><MathText text={lesson.title} /></p>
                  <span className="card-action">Open <ArrowRight size={16} /></span>
                </div>
              </Link>
            </Tile>
          ))}
        </div>
      )}
      {!loading && lessons.length === 0 && (
        <Tile className="empty-state">
          <h2>{searchOnly && !query ? 'Find a lesson' : 'No lessons found'}</h2>
          <p>{searchOnly && !query ? 'Search by topic, syllabus code, or an idea.' : 'Try another search or clear the filters.'}</p>
          {(!searchOnly || query) && <Button kind="primary" size="md" onClick={clearFilters}>{searchOnly ? 'Clear search' : 'Clear filters'}</Button>}
        </Tile>
      )}
    </div>
  );
}
