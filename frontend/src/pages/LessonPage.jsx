import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, InlineNotification, Tag, Tile } from '@carbon/react';
import { ArrowLeft, ArrowRight } from '@carbon/icons-react';
import { api, jsonOptions } from '../api';
import { useAuth } from '../AuthContext';
import VideoPlayer from '../components/VideoPlayer';
import MathText from '../components/MathText';
import SvgMathAnimation from '../components/SvgMathAnimation';
import { InteractiveExample, NextUp, PracticeQuestions, WorkedExample } from '../components/LearningBlocks';
import { SyllabusCode } from '../components/UnitIcon';

function ExplanationSections({ explanation, lessonCode }) {
  if (!explanation) return null;
  const { intro, sections = [] } = explanation;
  return (
    <section className="learning-block explanation-section" aria-labelledby={`explanation-${lessonCode}`}>
      <h2 id={`explanation-${lessonCode}`}>Lesson notes</h2>
      {intro && <p className="explanation-intro"><MathText text={intro} /></p>}
      <div className="explanation-sections">
        {sections.map((section, index) => (
          <Tile className="explanation-card" key={index}>
            {section.heading && <h3><MathText text={section.heading} /></h3>}
            {section.body && <p><MathText text={section.body} /></p>}
            {section.bullets && section.bullets.length > 0 && (
              <ul className="explanation-bullets">
                {section.bullets.map((bullet, bulletIndex) => (
                  <li key={bulletIndex}><MathText text={bullet} /></li>
                ))}
              </ul>
            )}
          </Tile>
        ))}
      </div>
    </section>
  );
}

function LessonAnimations({ animations, lessonCode }) {
  if (!animations || animations.length === 0) return null;
  return (
    <section className="learning-block animations-section" aria-labelledby={`animations-${lessonCode}`}>
      <h2 id={`animations-${lessonCode}`}>Visualisations</h2>
      <div className="animations-grid">
        {animations.map((animation, index) => (
          <SvgMathAnimation
            key={animation.title || index}
            animation={animation}
            lessonCode={`${lessonCode}-anim-${index}`}
          />
        ))}
      </div>
    </section>
  );
}

export default function LessonPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [lesson, setLesson] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const progressRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setLesson(null);

    async function loadLesson() {
      const offline = window.StudyMathsOffline;
      try {
        const [detail, catalog] = await Promise.all([api(`/api/lessons/${code}`), api('/api/lessons')]);
        if (cancelled) return;
        setLesson(detail.lesson);
        try { window.sessionStorage.setItem('study-maths.currentLesson', code); } catch { /* Storage is optional. */ }
        setLessons(catalog.lessons);
        progressRef.current = detail.lesson.progress;
        if (offline) {
          offline.cacheLessons(catalog.lessons)
            .then(() => offline.cacheLesson(detail.lesson))
            .catch(() => {});
        }
      } catch (err) {
        if (cancelled) return;
        const canUseOfflineCopy = !navigator.onLine || !err.status || err.status >= 500;
        const cachedLesson = canUseOfflineCopy && offline ? await offline.getCachedLesson(code).catch(() => null) : null;
        const cachedLessons = canUseOfflineCopy && offline ? await offline.getCachedLessons().catch(() => []) : [];
        if (cachedLesson && cachedLessons.length) {
          setLesson(cachedLesson);
          try { window.sessionStorage.setItem('study-maths.currentLesson', code); } catch { /* Storage is optional. */ }
          setLessons(cachedLessons);
          progressRef.current = cachedLesson.progress;
          setSaveMessage('Offline copy. Progress will sync when reconnected.');
        } else {
          setError(err.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadLesson();
    return () => { cancelled = true; };
  }, [code]);

  const saveProgress = async (status, values = {}) => {
    if (!user) {
      setSaveMessage('Log in or create an account to save your progress.');
      return;
    }
    const current = progressRef.current || {};
    const payload = {
      status,
      score: values.score ?? current.score ?? 0,
      totalQuestions: values.totalQuestions ?? current.totalQuestions ?? lesson.questions.length,
      lastPositionSeconds: values.lastPositionSeconds ?? current.lastPositionSeconds ?? 0,
    };
    const offline = window.StudyMathsOffline;
    try {
      const data = await api(`/api/progress/${lesson.code}`, jsonOptions('PUT', payload));
      progressRef.current = data.progress;
      setLesson((currentLesson) => ({ ...currentLesson, progress: data.progress }));
      setSaveMessage('');
      if (offline && user) await offline.removeQueuedProgress(user.id, lesson.code).catch(() => {});
    } catch (err) {
      const canQueue = user && offline && (!navigator.onLine || !err.status || err.status >= 500);
      if (canQueue) {
        try {
          await offline.queueProgress({ userId: user.id, lessonCode: lesson.code, payload });
          setSaveMessage('Saved offline. It will sync when you reconnect.');
          return;
        } catch {
          // Fall through to the original error if IndexedDB is unavailable.
        }
      }
      setSaveMessage(err.message);
    }
  };

  if (loading) return <div className="page loading-state">Loading lesson…</div>;
  if (error || !lesson) return <div className="page"><InlineNotification kind="error" title="Lesson unavailable" subtitle={error || 'Lesson not found'} lowContrast /><Link className="text-link" to="/curriculum"><ArrowLeft size={16} /> Back to lessons</Link></div>;

  const previous = lessons.find((item) => item.position === lesson.position - 1);
  const next = lessons.find((item) => item.position === lesson.position + 1);

  return (
    <div className="page lesson-page">
      <div className="lesson-breadcrumb"><Link to="/curriculum">Syllabus</Link><span>/</span><span>Year {lesson.year}</span><span>/</span><span>{lesson.code}</span></div>
      <div className="lesson-layout">
        <div className="lesson-main">
          <header className="lesson-header">
            <div className="lesson-card-tags"><Tag type="blue">Year {lesson.year}</Tag><Tag type="gray">Unit {lesson.unit}</Tag><Tag type="purple">{lesson.topic}</Tag>{lesson.progress?.status === 'completed' && <Tag type="green">Completed</Tag>}</div>
            <h1><MathText text={lesson.topicTitle} /></h1>
            <p className="dot-point-label">Syllabus dot point <SyllabusCode code={lesson.code} unit={lesson.unit} /></p>
            <p className="dot-point-text"><MathText text={lesson.description} /></p>
          </header>
          {lesson.contentStatus && lesson.contentStatus !== 'transcript_based' && (
            <InlineNotification
              kind="info"
              title="Draft lesson"
              subtitle={lesson.transcript?.status === 'pending'
                ? 'The video transcript is still downloading. This draft is syllabus-based and will be reviewed when the transcript is available.'
                : 'The video is available, but its coverage of this dot point needs review. This draft has not been marked as transcript-based.'}
              lowContrast
            />
          )}
          {saveMessage && <InlineNotification kind="info" title="Progress" subtitle={saveMessage} lowContrast onClose={() => setSaveMessage('')} />}
          <VideoPlayer
            lesson={lesson}
            onProgress={(seconds) => saveProgress('in_progress', { lastPositionSeconds: seconds })}
            onComplete={() => saveProgress('in_progress')}
          />
          <ExplanationSections explanation={lesson.explanation} lessonCode={lesson.code} />
          <LessonAnimations animations={lesson.animations} lessonCode={lesson.code} />
          <InteractiveExample example={lesson.interactive} lessonCode={lesson.code} />
          <WorkedExample example={lesson.workedExample} lessonCode={lesson.code} />
          <PracticeQuestions
            questions={lesson.questions}
            lessonCode={lesson.code}
            onComplete={(score, total) => saveProgress('completed', { score, totalQuestions: total })}
          />
          <div className="lesson-pagination">
            {previous ? <Button kind="tertiary" renderIcon={ArrowLeft} onClick={() => navigate(`/lesson/${previous.code}`)}>{previous.code}</Button> : <span />}
            {next && <Button renderIcon={ArrowRight} onClick={() => navigate(`/lesson/${next.code}`)}>Next: {next.code}</Button>}
          </div>
        </div>
        <NextUp currentLesson={lesson} lessons={lessons} />
      </div>
    </div>
  );
}
