import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, InlineNotification, RadioButton, RadioButtonGroup, Tag, Tile } from '@carbon/react';
import { ArrowRight, Checkmark } from '@carbon/icons-react';
import DesmosCalculator from './DesmosCalculator';
import MathText from './MathText';

export function InteractiveExample({ example, lessonCode }) {
  const [selected, setSelected] = useState('');
  const [submitted, setSubmitted] = useState(false);
  useEffect(() => { setSelected(''); setSubmitted(false); }, [lessonCode]);
  const correct = selected !== '' && Number(selected) === example.answer;

  return (
    <section className="learning-block" aria-labelledby={`interactive-${lessonCode}`}>
      <h2 id={`interactive-${lessonCode}`}>Interactive example</h2>
      <Tile className="example-tile">
        <p className="question-prompt"><MathText text={example.prompt} /></p>
        {example.desmos && <DesmosCalculator config={example.desmos} lessonCode={lessonCode} />}
        <RadioButtonGroup name={`interactive-${lessonCode}`} legendText="Choose an answer" valueSelected={selected} onChange={setSelected} orientation="vertical">
          {example.options.map((option, index) => (
            <RadioButton
              key={option}
              id={`interactive-${lessonCode}-${index}`}
              labelText={<MathText text={option} />}
              aria-label={String(option)}
              value={String(index)}
            />
          ))}
        </RadioButtonGroup>
        <Button kind="primary" size="md" onClick={() => setSubmitted(true)} disabled={selected === '' || submitted}>Check answer</Button>
        {submitted && <InlineNotification kind={correct ? 'success' : 'error'} title={correct ? 'Correct' : 'Not quite'} subtitle={<MathText text={example.explanation} />} lowContrast />}
      </Tile>
    </section>
  );
}

export function WorkedExample({ example, lessonCode }) {
  return (
    <section className="learning-block" aria-labelledby="worked-example-heading">
      <h2 id="worked-example-heading">Worked example</h2>
      <Tile className="example-tile worked-example">
        <h3><MathText text={example.title} /></h3><p><MathText text={example.statement} /></p>
        {example.desmos && <DesmosCalculator config={example.desmos} lessonCode={lessonCode} />}
        <ol className="steps-list">{example.steps.map((step, index) => <li key={index}><MathText text={step} /></li>)}</ol>
        <div className="answer-callout"><Tag type="green">Answer</Tag><strong><MathText text={example.answer} /></strong></div>
      </Tile>
    </section>
  );
}

export function PracticeQuestions({ questions, lessonCode, onComplete }) {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [score, setScore] = useState(0);
  useEffect(() => { setAnswers({}); setSubmitted(false); setError(''); setScore(0); }, [lessonCode]);

  const submit = () => {
    if (Object.keys(answers).length !== questions.length) { setError('Answer all questions.'); return; }
    const result = questions.reduce((total, question, index) => total + (Number(answers[index]) === question.answer ? 1 : 0), 0);
    setScore(result); setSubmitted(true); setError(''); onComplete?.(result, questions.length);
  };

  return (
    <section className="learning-block practice-section" aria-labelledby={`practice-${lessonCode}`}>
      <div className="section-heading-row">
        <h2 id={`practice-${lessonCode}`}>Practice questions</h2>
        {submitted && <Tag type={score === questions.length ? 'green' : 'blue'}>{score}/{questions.length} correct</Tag>}
      </div>
      {error && <InlineNotification kind="error" title="Incomplete" subtitle={error} lowContrast />}
      <div className="question-list">
        {questions.map((question, questionIndex) => {
          const isCorrect = Number(answers[questionIndex]) === question.answer;
          return (
            <Tile className="question-card" key={question.prompt}>
              <fieldset>
                <legend><span className="question-number">Q{questionIndex + 1}</span><MathText text={question.prompt} /></legend>
                <RadioButtonGroup name={`question-${lessonCode}-${questionIndex}`} legendText="Answer" valueSelected={answers[questionIndex] || ''} onChange={(value) => setAnswers((current) => ({ ...current, [questionIndex]: value }))} orientation="vertical">
                  {question.options.map((option, optionIndex) => (
                    <RadioButton
                      key={option}
                      id={`question-${lessonCode}-${questionIndex}-${optionIndex}`}
                      labelText={<MathText text={option} />}
                      aria-label={String(option)}
                      value={String(optionIndex)}
                    />
                  ))}
                </RadioButtonGroup>
              </fieldset>
              {question.desmos && <DesmosCalculator config={question.desmos} lessonCode={`${lessonCode}-q${questionIndex}`} />}
              {submitted && <div className={`answer-feedback ${isCorrect ? 'correct' : 'incorrect'}`}><strong>{isCorrect ? <><Checkmark size={16} /> Correct</> : <>Correct answer: <MathText text={question.options[question.answer]} /></>}</strong><p><MathText text={question.explanation} /></p></div>}
            </Tile>
          );
        })}
      </div>
      <Button kind="primary" size="md" onClick={submit} disabled={submitted}>Check answers</Button>
    </section>
  );
}

export function NextUp({ currentLesson, lessons }) {
  const nextLessons = lessons.filter((lesson) => lesson.position > currentLesson.position).slice(0, 5);
  return (
    <aside className="next-up" aria-labelledby="next-up-heading">
      <h2 id="next-up-heading">Next up</h2>
      <div className="next-up-list">
        {nextLessons.map((lesson) => (
          <Link to={`/lesson/${lesson.code}`} className="next-up-card" key={lesson.code}>
            <img src={lesson.video.thumbnailUrl} alt="" loading="lazy" />
            <span><span className="lesson-code">{lesson.code}</span><strong><MathText text={lesson.topicTitle} /></strong></span>
            <ArrowRight size={16} />
          </Link>
        ))}
        {nextLessons.length === 0 && <p>End of syllabus.</p>}
      </div>
      <Link className="text-link" to="/curriculum">All lessons <ArrowRight size={14} /></Link>
    </aside>
  );
}
