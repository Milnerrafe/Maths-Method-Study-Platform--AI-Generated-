import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, InlineNotification, RadioButton, RadioButtonGroup, TextInput, TextArea, Tile } from '@carbon/react';
import { ArrowRight, Checkmark } from '@carbon/icons-react';
import DesmosCalculator from './DesmosCalculator';
import MathText from './MathText';
import { ThumbnailBadges } from './UnitIcon';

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
        <div className="answer-callout"><span className="answer-label">Answer</span><strong><MathText text={example.answer} /></strong></div>
      </Tile>
    </section>
  );
}

function questionTypeOf(question) {
  return question.type || 'multipleChoice';
}

// Multiple-choice (including legacy questions without a type) and short-answer
// questions are auto-graded. Extended responses are never auto-graded.
function isAutoGraded(question) {
  return questionTypeOf(question) !== 'extendedResponse';
}

function normalizeAnswer(value) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function isAnswerCorrect(question, value) {
  if (!isAutoGraded(question)) return false;
  if (value === undefined || value === null || value === '') return false;
  if (questionTypeOf(question) === 'multipleChoice') {
    return Number(value) === question.answer;
  }
  // shortAnswer: accept any of the acceptable answer strings
  const expected = Array.isArray(question.answer) ? question.answer : [question.answer];
  const normalized = normalizeAnswer(value);
  return expected.some((item) => normalizeAnswer(item) === normalized);
}

function formatModelAnswer(question) {
  if (questionTypeOf(question) === 'multipleChoice') {
    return question.options?.[question.answer] ?? String(question.answer);
  }
  const expected = Array.isArray(question.answer) ? question.answer : [question.answer];
  return expected.join(' or ');
}

function QuestionInput({ question, questionIndex, lessonCode, value, onChange, disabled }) {
  const questionType = questionTypeOf(question);
  const inputId = `question-${lessonCode}-${questionIndex}`;

  if (questionType === 'multipleChoice') {
    return (
      <RadioButtonGroup
        name={inputId}
        legendText="Answer"
        valueSelected={value ?? ''}
        onChange={onChange}
        orientation="vertical"
        disabled={disabled}
      >
        {(question.options || []).map((option, optionIndex) => (
          <RadioButton
            key={option}
            id={`${inputId}-${optionIndex}`}
            labelText={<MathText text={option} />}
            aria-label={String(option)}
            value={String(optionIndex)}
          />
        ))}
      </RadioButtonGroup>
    );
  }

  if (questionType === 'shortAnswer') {
    return (
      <TextInput
        id={inputId}
        labelText="Your answer"
        placeholder="Type your answer"
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
      />
    );
  }

  // extendedResponse
  return (
    <TextArea
      id={inputId}
      labelText="Your response"
      placeholder="Write your response"
      rows={4}
      value={value ?? ''}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
    />
  );
}

function SelfAssessment({ questionIndex, lessonCode, value, onChange }) {
  return (
    <RadioButtonGroup
      className="self-assessment"
      name={`self-assessment-${lessonCode}-${questionIndex}`}
      legendText="How did you do? (optional)"
      orientation="vertical"
      valueSelected={value || ''}
      onChange={onChange}
    >
      <RadioButton
        id={`self-${lessonCode}-${questionIndex}-correct`}
        labelText="I got this right"
        value="correct"
      />
      <RadioButton
        id={`self-${lessonCode}-${questionIndex}-review`}
        labelText="Needs review"
        value="review"
      />
    </RadioButtonGroup>
  );
}

export function PracticeQuestions({ questions, lessonCode, onComplete }) {
  const [answers, setAnswers] = useState({});
  const [selfAssessments, setSelfAssessments] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [score, setScore] = useState(0);
  const [scoreTotal, setScoreTotal] = useState(0);

  const autoGradedIndices = questions
    .map((question, index) => index)
    .filter((index) => isAutoGraded(questions[index]));
  const hasAutoGraded = autoGradedIndices.length > 0;
  const hasExtended = questions.some((question) => !isAutoGraded(question));

  useEffect(() => {
    setAnswers({});
    setSelfAssessments({});
    setSubmitted(false);
    setError('');
    setScore(0);
    setScoreTotal(0);
  }, [lessonCode]);

  // Lessons made entirely of extended responses have no auto-graded questions:
  // report progress from the student's self-assessment instead.
  useEffect(() => {
    if (!submitted || hasAutoGraded || questions.length === 0) return;
    const selfCorrect = questions.reduce(
      (total, question, index) => total + (selfAssessments[index] === 'correct' ? 1 : 0),
      0,
    );
    setScore(selfCorrect);
    onComplete?.(selfCorrect, questions.length);
    // Only re-report when the submission or self-assessments change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selfAssessments, submitted]);

  const isAnswered = (question, index) => {
    const value = answers[index];
    if (value === undefined || value === null) return false;
    if (questionTypeOf(question) === 'multipleChoice') return value !== '';
    return String(value).trim() !== '';
  };

  const submit = () => {
    const unanswered = questions.filter((question, index) => !isAnswered(question, index));
    if (unanswered.length > 0) { setError('Answer all questions.'); return; }
    if (hasAutoGraded) {
      // Extended responses are ungraded: score covers auto-graded questions only.
      const autoScore = autoGradedIndices.filter((index) => isAnswerCorrect(questions[index], answers[index])).length;
      setScore(autoScore);
      setScoreTotal(autoGradedIndices.length);
      onComplete?.(autoScore, autoGradedIndices.length);
    } else {
      setScore(0);
      setScoreTotal(questions.length);
      // Progress is reported by the self-assessment effect above.
    }
    setSubmitted(true);
    setError('');
  };

  const allAnswered = questions.every((question, index) => isAnswered(question, index));

  return (
    <section className="learning-block practice-section" aria-labelledby={`practice-${lessonCode}`}>
      <div className="section-heading-row">
        <h2 id={`practice-${lessonCode}`}>Practice questions</h2>
        <div className="practice-score">
          {submitted && <span className="practice-score-value">{score}/{scoreTotal} correct</span>}
          {hasExtended && <span className="helper-text">Extended responses are self-assessed</span>}
        </div>
      </div>
      {error && <InlineNotification kind="error" title="Incomplete" subtitle={error} lowContrast />}
      <div className="question-list">
        {questions.map((question, questionIndex) => {
          const autoGraded = isAutoGraded(question);
          const isCorrect = autoGraded && isAnswerCorrect(question, answers[questionIndex]);
          const questionType = questionTypeOf(question);
          return (
            <Tile className="question-card" key={question.prompt || questionIndex}>
              <fieldset>
                <legend>
                  <span className="question-number">Q{questionIndex + 1}</span>
                  <MathText text={question.prompt} />
                  {question.marks !== undefined && <span className="question-meta">{question.marks} mark{question.marks === 1 ? '' : 's'}</span>}
                  {questionType !== 'multipleChoice' && <span className="question-meta">{questionType === 'shortAnswer' ? 'Short answer' : 'Extended response'}</span>}
                </legend>
                <QuestionInput
                  question={question}
                  questionIndex={questionIndex}
                  lessonCode={lessonCode}
                  value={answers[questionIndex]}
                  onChange={(value) => setAnswers((current) => ({ ...current, [questionIndex]: value }))}
                  disabled={submitted}
                />
              </fieldset>
              {question.desmos && <DesmosCalculator config={question.desmos} lessonCode={`${lessonCode}-q${questionIndex}`} />}
              {submitted && (autoGraded ? (
                <div className={`answer-feedback ${isCorrect ? 'correct' : 'incorrect'}`}>
                  <strong>
                    {isCorrect ? <><Checkmark size={16} /> Correct</> : <>Correct answer: <MathText text={formatModelAnswer(question)} /></>}
                  </strong>
                  <p><MathText text={question.explanation} /></p>
                </div>
              ) : (
                <div className="answer-feedback model-answer">
                  <strong>Model answer</strong>
                  <p><MathText text={formatModelAnswer(question)} /></p>
                  {question.explanation && <p><MathText text={question.explanation} /></p>}
                  <SelfAssessment
                    questionIndex={questionIndex}
                    lessonCode={lessonCode}
                    value={selfAssessments[questionIndex]}
                    onChange={(value) => setSelfAssessments((current) => ({ ...current, [questionIndex]: value }))}
                  />
                </div>
              ))}
            </Tile>
          );
        })}
      </div>
      <Button kind="primary" size="md" onClick={submit} disabled={submitted || !allAnswered}>Check answers</Button>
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
            <span className="next-up-thumbnail">
              <img className="next-up-thumbnail-image" src={lesson.video.thumbnailUrl} alt="" loading="lazy" />
              <ThumbnailBadges code={lesson.code} unit={lesson.unit} />
            </span>
            <span><strong><MathText text={lesson.topicTitle} /></strong></span>
            <ArrowRight size={16} />
          </Link>
        ))}
        {nextLessons.length === 0 && <p>End of syllabus.</p>}
      </div>
      <Link className="text-link" to="/curriculum">All lessons <ArrowRight size={14} /></Link>
    </aside>
  );
}
