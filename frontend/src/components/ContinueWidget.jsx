import { Button, ProgressBar, Tag, Tile } from '@carbon/react';
import { ArrowRight, Play } from '@carbon/icons-react';
import { Link, useNavigate } from 'react-router-dom';
import MathText from './MathText';
import { SyllabusCode } from './UnitIcon';

export default function ContinueWidget({ lesson }) {
  const navigate = useNavigate();
  if (!lesson) {
    return <Tile className="continue-widget continue-widget-empty"><h2>No lesson to resume</h2><p>Choose a lesson from the curriculum to get started.</p><Link className="text-link" to="/curriculum">Browse lessons <ArrowRight size={16} /></Link></Tile>;
  }
  const progress = lesson.progress;
  const status = progress?.status || 'not_started';
  const percent = status === 'completed' ? 100 : progress?.totalQuestions ? Math.round((progress.score / progress.totalQuestions) * 100) : 0;
  const actionLabel = status === 'completed' ? 'Review lesson' : status === 'in_progress' ? 'Resume lesson' : 'Start lesson';
  const statusLabel = status === 'completed' ? 'Completed' : status === 'in_progress' ? 'In progress' : 'Next lesson';

  return (
    <Tile className="continue-widget" data-testid="continue-widget">
      <div className="continue-widget-art"><img src={lesson.video.thumbnailUrl} alt="" /></div>
      <div className="continue-widget-body">
        <div className="lesson-card-tags"><Tag type={status === 'completed' ? 'green' : status === 'in_progress' ? 'blue' : 'gray'}>{statusLabel}</Tag><Tag type="purple">Year {lesson.year} · Unit {lesson.unit}</Tag></div>
        <SyllabusCode code={lesson.code} unit={lesson.unit} className="eyebrow" />
        <h2><MathText text={lesson.topicTitle} /></h2>
        <p className="continue-widget-description"><MathText text={lesson.description} /></p>
        <ProgressBar value={percent} max={100} label="Lesson progress" />
        <div className="continue-widget-actions">
          <Button kind="primary" size="md" renderIcon={status === 'completed' ? ArrowRight : Play} onClick={() => navigate(`/lesson/${lesson.code}`)}>{actionLabel}</Button>
          <Link className="text-link" to="/curriculum">Browse lessons <ArrowRight size={16} /></Link>
        </div>
      </div>
    </Tile>
  );
}
