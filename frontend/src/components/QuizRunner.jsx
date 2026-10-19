import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Send, Timer } from 'lucide-react';
import ProgressBar from './ProgressBar';
import ConfirmDialog from './ConfirmDialog';
import { submitQuiz } from '../services/quizApi';
import { formatTime } from '../utils/format';

export default function QuizRunner({ course, quiz }) {
  const navigate = useNavigate();
  const total = quiz.questions.length;

  const [started, setStarted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState(() => Array(total).fill(null));
  const [secondsLeft, setSecondsLeft] = useState(quiz.timeLimitSeconds);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Refs keep the latest answers available to the timer without restarting it.
  const answersRef = useRef(answers);
  const startedAtRef = useRef(0);
  const submittingRef = useRef(false);

  // Sends the answers to the server, which marks them. We only move on once it answers,
  // so a failed request never loses the student's answers: they can try again.
  const submit = useCallback(
    async (auto = false) => {
      if (submittingRef.current) return; // never send twice at once
      submittingRef.current = true;
      setSubmitting(true);
      setSubmitError('');

      const picked = quiz.questions
        .map((question, index) => ({
          questionId: question.id,
          selectedOption: answersRef.current[index],
        }))
        .filter((answer) => answer.selectedOption !== null);

      const elapsed = Math.min(
        quiz.timeLimitSeconds,
        Math.round((Date.now() - startedAtRef.current) / 1000)
      );

      try {
        const attempt = await submitQuiz(quiz.id, {
          answers: picked,
          timeTakenSeconds: elapsed,
          autoSubmitted: auto,
        });
        navigate(`/student/result?attempt=${attempt.id}`, { replace: true });
      } catch (error) {
        submittingRef.current = false;
        setSubmitting(false);
        setSubmitError(error.message);
      }
    },
    [quiz, navigate]
  );

  // Countdown. Uses the clock, not tick counting, so it stays accurate in background tabs.
  // When it reaches zero the quiz is submitted automatically (once).
  useEffect(() => {
    if (!started) return undefined;
    const endAt = startedAtRef.current + quiz.timeLimitSeconds * 1000;

    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) {
        clearInterval(id);
        submit(true);
      }
    }, 500);

    return () => clearInterval(id);
  }, [started, quiz.timeLimitSeconds, submit]);

  const startQuiz = () => {
    startedAtRef.current = Date.now();
    setStarted(true);
  };

  const selectAnswer = (optionIndex) => {
    const next = [...answersRef.current];
    next[current] = optionIndex;
    answersRef.current = next;
    setAnswers(next);
  };

  const unanswered = answers.filter((answer) => answer === null).length;

  const handleSubmitClick = () => {
    if (unanswered > 0) {
      setConfirmOpen(true);
    } else {
      submit(false);
    }
  };

  // ---- Intro screen ----
  if (!started) {
    return (
      <div className="card mx-auto max-w-xl p-6 sm:p-8">
        <p className="text-sm font-medium text-indigo-600">{course.title}</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">{quiz.title}</h1>
        <p className="mt-3 text-slate-600">
          Answer every question before the timer ends. If time runs out, your answers are
          submitted automatically.
        </p>

        <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="text-xs text-slate-500">Questions</dt>
            <dd className="mt-1 text-lg font-semibold text-slate-900">{total}</dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="text-xs text-slate-500">Time limit</dt>
            <dd className="mt-1 text-lg font-semibold text-slate-900">
              {Math.round(quiz.timeLimitSeconds / 60)} min
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="text-xs text-slate-500">Pass mark</dt>
            <dd className="mt-1 text-lg font-semibold text-slate-900">{quiz.passMark}%</dd>
          </div>
        </dl>

        <button type="button" className="btn-primary mt-8 w-full" onClick={startQuiz}>
          Start Quiz
        </button>
      </div>
    );
  }

  // ---- Running quiz ----
  const question = quiz.questions[current];
  const isLast = current === total - 1;
  const lowTime = secondsLeft <= 60;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">{quiz.title}</p>
          <p className="font-semibold text-slate-900">
            Question {current + 1} of {total}
          </p>
        </div>
        <div
          role="timer"
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${
            lowTime ? 'bg-rose-50 text-rose-700' : 'bg-indigo-50 text-indigo-700'
          }`}
        >
          <Timer size={16} aria-hidden="true" />
          <span className="tabular-nums">{formatTime(secondsLeft)}</span>
          <span className="sr-only">remaining</span>
        </div>
      </div>

      {submitError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <span>Could not submit your quiz: {submitError}</span>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => submit(secondsLeft === 0)}
          >
            Try again
          </button>
        </div>
      )}

      <ProgressBar value={((current + 1) / total) * 100} label="Question progress" />

      <section className="card p-6 sm:p-8">
        <h2 id="question-text" className="text-lg font-semibold leading-7 text-slate-900">
          {question.text}
        </h2>

        <div role="radiogroup" aria-labelledby="question-text" className="mt-6 space-y-3">
          {question.options.map((option, index) => {
            const selected = answers[current] === index;
            return (
              <button
                key={index}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => selectAnswer(index)}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:text-base ${
                  selected
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    selected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {String.fromCharCode(65 + index)}
                </span>
                <span>{option}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-100 pt-6">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setCurrent((value) => value - 1)}
            disabled={current === 0}
          >
            <ChevronLeft size={18} aria-hidden="true" />
            Previous
          </button>

          {isLast ? (
            <button
              type="button"
              className="btn-primary"
              onClick={handleSubmitClick}
              disabled={submitting}
            >
              <Send size={16} aria-hidden="true" />
              {submitting ? 'Submitting...' : 'Submit Quiz'}
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              onClick={() => setCurrent((value) => value + 1)}
            >
              Next
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Jump to question">
          {answers.map((answer, index) => {
            const isCurrent = index === current;
            const answered = answer !== null;
            return (
              <button
                key={index}
                type="button"
                onClick={() => setCurrent(index)}
                aria-label={`Question ${index + 1}${answered ? ', answered' : ', not answered'}`}
                aria-current={isCurrent ? 'step' : undefined}
                className={`h-9 w-9 rounded-lg text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isCurrent
                    ? 'bg-indigo-600 text-white'
                    : answered
                      ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200'
                      : 'border border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                }`}
              >
                {index + 1}
              </button>
            );
          })}
        </div>
        <p className="text-sm text-slate-500">
          {total - unanswered} of {total} answered
        </p>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Submit with unanswered questions?"
        message={`You have ${unanswered} unanswered ${
          unanswered === 1 ? 'question' : 'questions'
        }. Unanswered questions count as incorrect.`}
        confirmLabel="Submit Quiz"
        cancelLabel="Keep Working"
        onConfirm={() => {
          setConfirmOpen(false);
          submit(false);
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
