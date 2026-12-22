import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, InlineNotification, Tag } from '@carbon/react';
import { ArrowLeft, ArrowRight } from '@carbon/icons-react';
import { api, jsonOptions } from '../api';
import { useAuth } from '../AuthContext';
import VideoPlayer from '../components/VideoPlayer';
import { InteractiveExample, NextUp, PracticeQuestions, WorkedExample } from '../components/LearningBlocks';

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
    setLoading(true);
    setError('');
    setLesson(null);
    Promise.all([api(`/api/lessons/${code}`), api('/api/lessons')])
      .then(([detail, catalog]) => {
        setLesson(detail.lesson);
        setLessons(catalog.lessons);
        progressRef.current = detail.lesson.progress;
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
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
    try {
      const data = await api(`/api/progress/${lesson.code}`, jsonOptions('PUT', payload));
      progressRef.current = data.progress;
      setLesson((currentLesson) => ({ ...currentLesson, progress: data.progress }));
      setSaveMessage('');
    } catch (err) {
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
            <h1>{lesson.topicTitle}</h1>
            <p className="dot-point-label">Syllabus dot point {lesson.code}</p>
            <p className="dot-point-text">{lesson.description}</p>
          </header>
          {saveMessage && <InlineNotification kind="info" title="Progress" subtitle={saveMessage} lowContrast onClose={() => setSaveMessage('')} />}
          <VideoPlayer
            lesson={lesson}
            onProgress={(seconds) => saveProgress('in_progress', { lastPositionSeconds: seconds })}
            onComplete={() => saveProgress('in_progress')}
          />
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
