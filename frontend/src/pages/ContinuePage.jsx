import { useEffect, useState } from 'react';
import { InlineNotification, Loading } from '@carbon/react';
import { api } from '../api';
import ContinueWidget from '../components/ContinueWidget';

const CURRENT_LESSON_KEY = 'study-maths.currentLesson';

export default function ContinuePage() {
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadContinue() {
      let currentCode = null;
      try { currentCode = window.sessionStorage.getItem(CURRENT_LESSON_KEY); } catch { /* Storage can be unavailable. */ }
      try {
        if (currentCode) {
          const data = await api(`/api/lessons/${encodeURIComponent(currentCode)}`);
          if (!cancelled) setLesson(data.lesson);
          return;
        }
        const data = await api('/api/continue');
        if (!cancelled) setLesson(data.lesson);
      } catch (firstError) {
        try {
          const data = await api('/api/continue');
          if (!cancelled) setLesson(data.lesson);
          return;
        } catch {
          const cached = await window.StudyMathsOffline?.getCachedLessons().catch(() => []) || [];
          const cachedCurrent = currentCode ? cached.find((item) => item.code === currentCode) : null;
          if (!cancelled) {
            setLesson(cachedCurrent || cached[0] || null);
            if (!cached.length) setError(firstError.message);
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadContinue();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="page continue-page">
      <div className="page-heading">
        <div><p className="eyebrow">Your study path</p><h1>Continue</h1><p>Pick up the lesson you were working on.</p></div>
      </div>
      {loading ? <Loading description="Loading your next lesson" /> : error ? <InlineNotification kind="error" title="Could not load your lesson" subtitle={error} lowContrast /> : <ContinueWidget lesson={lesson} />}
    </div>
  );
}
