import { useEffect, useState } from "react";
import {
  Sparkles,
  Plus,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import {
  getQuizzes,
  createQuiz,
  getQuizQuestions,
  submitQuiz,
  getQuizHistory,
} from "../api";

const API =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const emptyQuestion = {
  question_text: "",
  option_a: "",
  option_b: "",
  option_c: "",
  option_d: "",
  correct_answer: "A",
  explanation: "",
};

export default function PracticeQuizzes() {
  const [quizzes, setQuizzes] = useState([]);
  const [history, setHistory] = useState([]);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [questions, setQuestions] = useState([{ ...emptyQuestion }]);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [activeQuestions, setActiveQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [genOpen, setGenOpen] = useState(true);
  const [builderOpen, setBuilderOpen] = useState(false);

  const [documents, setDocuments] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState("");
  const [aiQuestionCount, setAiQuestionCount] = useState(5);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiTitle, setAiTitle] = useState("");
  const [genSeconds, setGenSeconds] = useState(0);

  const [current, setCurrent] = useState(0);

  async function loadData() {
    try {
      setLoading(true);

      const [quizData, historyData, documentResponse] = await Promise.all([
        getQuizzes(),
        getQuizHistory(),
        fetch(`${API}/documents`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("unipilot_token")}`,
          },
        }).then(async (response) => {
          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || "Unable to load PDFs.");
          }

          return data;
        }),
      ]);

      setQuizzes(quizData);
      setHistory(historyData);
      setDocuments(documentResponse.documents || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!aiGenerating) return;

    setGenSeconds(0);

    const timer = setInterval(
      () => setGenSeconds((seconds) => seconds + 1),
      1000
    );

    return () => clearInterval(timer);
  }, [aiGenerating]);

  function updateQuestion(index, field, value) {
    setQuestions((previous) =>
      previous.map((question, i) =>
        i === index ? { ...question, [field]: value } : question
      )
    );
  }

  function addQuestion() {
    setQuestions((previous) => [
      ...previous,
      { ...emptyQuestion },
    ]);
  }

  function removeQuestion(index) {
    setQuestions((previous) => previous.filter((_, i) => i !== index));
  }

  async function handleGenerateAIQuiz(event) {
    event.preventDefault();

    if (!selectedDocument) {
      setError("Please select a PDF first.");
      return;
    }

    try {
      setAiGenerating(true);
      setError("");
      setNotice("");

      const response = await fetch(
        `${API}/quizzes/generate-from-document`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("unipilot_token")}`,
          },
          body: JSON.stringify({
            documentId: selectedDocument,
            title: aiTitle,
            subject: subject || "PDF Practice",
            topic,
            questionCount: aiQuestionCount,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "AI quiz generation failed.");
      }

      setAiTitle("");
      setSubject("");
      setTopic("");
      setSelectedDocument("");

      await loadData();

      setNotice("Quiz ready — start it below.");
    } catch (err) {
      setError(err.message);
    } finally {
      setAiGenerating(false);
    }
  }

  async function handleCreateQuiz(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    try {
      setLoading(true);

      await createQuiz({
        title,
        subject,
        topic,
        questions,
      });

      setTitle("");
      setSubject("");
      setTopic("");
      setQuestions([{ ...emptyQuestion }]);
      setBuilderOpen(false);

      await loadData();

      setNotice("Quiz saved — start it below.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function startQuiz(quizId) {
    try {
      setLoading(true);
      setError("");
      setResult(null);
      setAnswers({});
      setCurrent(0);

      const data = await getQuizQuestions(quizId);

      setActiveQuiz(data.quiz);
      setActiveQuestions(data.questions);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitQuiz() {
    if (activeQuestions.some((question) => !answers[question.id])) {
      setError("Please answer every question before submitting.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const answerList = activeQuestions.map((question) => ({
        question_id: question.id,
        selected_answer: answers[question.id],
      }));

      const data = await submitQuiz(activeQuiz.id, answerList);

      setResult(data);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function closeQuiz() {
    setActiveQuiz(null);
    setActiveQuestions([]);
    setAnswers({});
    setResult(null);
    setError("");
    setCurrent(0);
  }

  const question = activeQuestions[current];
  const answeredCount = activeQuestions.filter(
    (q) => answers[q.id]
  ).length;
  const takeProgress = activeQuestions.length
    ? (answeredCount / activeQuestions.length) * 100
    : 0;

  const score = result?.attempt?.score ?? 0;
  const total = result?.attempt?.total_questions ?? 1;
  const percentage = result?.percentage ?? 0;
  const ringLength = 2 * Math.PI * 54;

  return (
    <section className="pq-page">
      {!activeQuiz && (
        <>
          <div className="pq-head">
            <div>
              <h1>Practice Quizzes</h1>
              <p>Turn your notes into questions and prove what you know.</p>
            </div>

            <div className="pq-head-actions">
              <button
                type="button"
                className={genOpen ? "pq-pill active" : "pq-pill"}
                onClick={() => {
                  setGenOpen((open) => !open);
                  setBuilderOpen(false);
                }}
              >
                <Sparkles size={15} /> Generate with AI
              </button>
              <button
                type="button"
                className={builderOpen ? "pq-pill active" : "pq-pill"}
                onClick={() => {
                  setBuilderOpen((open) => !open);
                  setGenOpen(false);
                }}
              >
                <Plus size={15} /> Build manually
              </button>
            </div>
          </div>

          {error && <div className="pq-error">{error}</div>}
          {notice && <div className="pq-notice">{notice}</div>}

          {genOpen && (
            <div className="pq-panel">
              <h2>
                <Sparkles size={17} /> Generate from a lecture PDF
              </h2>
              <p>
                UniPilot AI reads your uploaded PDF and writes the
                questions for you — it can take up to a minute.
              </p>

              <form className="pq-form" onSubmit={handleGenerateAIQuiz}>
                <div className="pq-grid">
                  <label>
                    PDF
                    <select
                      value={selectedDocument}
                      onChange={(e) => setSelectedDocument(e.target.value)}
                      required
                      disabled={aiGenerating}
                    >
                      <option value="">Choose a PDF document</option>
                      {documents.map((doc) => (
                        <option key={doc.id} value={doc.id}>
                          {doc.original_name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Questions
                    <select
                      value={aiQuestionCount}
                      onChange={(e) =>
                        setAiQuestionCount(Number(e.target.value))
                      }
                      disabled={aiGenerating}
                    >
                      <option value={5}>5 questions</option>
                      <option value={10}>10 questions</option>
                      <option value={15}>15 questions</option>
                      <option value={20}>20 questions</option>
                    </select>
                  </label>

                  <label>
                    Title
                    <input
                      placeholder="Quiz title (optional)"
                      value={aiTitle}
                      onChange={(e) => setAiTitle(e.target.value)}
                      disabled={aiGenerating}
                    />
                  </label>

                  <label>
                    Subject
                    <input
                      placeholder="Subject"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      disabled={aiGenerating}
                    />
                  </label>

                  <label>
                    Topic
                    <input
                      placeholder="Topic (optional)"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      disabled={aiGenerating}
                    />
                  </label>
                </div>

                <button
                  className="pq-cta"
                  type="submit"
                  disabled={aiGenerating || documents.length === 0}
                >
                  {aiGenerating ? (
                    <>
                      <span className="pq-dots">
                        <i />
                        <i />
                        <i />
                      </span>
                      Generating… {genSeconds}s
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} />
                      Generate quiz from PDF
                    </>
                  )}
                </button>

                {aiGenerating && (
                  <p className="pq-hint">
                    Racing free AI models in parallel — a quiz usually
                    arrives within a minute.
                  </p>
                )}

                {!aiGenerating && documents.length === 0 && (
                  <p className="pq-hint">
                    Upload a PDF in AI Tutor first — then generate here.
                  </p>
                )}
              </form>
            </div>
          )}

          {builderOpen && (
            <form className="pq-panel" onSubmit={handleCreateQuiz}>
              <h2>
                <Plus size={17} /> Build a quiz yourself
              </h2>

              <div className="pq-grid">
                <label>
                  Title
                  <input
                    placeholder="Quiz title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </label>
                <label>
                  Subject
                  <input
                    placeholder="Subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                  />
                </label>
                <label>
                  Topic
                  <input
                    placeholder="Topic (optional)"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  />
                </label>
              </div>

              {questions.map((q, index) => (
                <div className="question-editor" key={index}>
                  <div className="question-editor-heading">
                    <h3>Question {index + 1}</h3>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        className="text-button danger"
                        onClick={() => removeQuestion(index)}
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <textarea
                    placeholder="Write your question"
                    value={q.question_text}
                    onChange={(e) =>
                      updateQuestion(index, "question_text", e.target.value)
                    }
                    required
                  />

                  {["a", "b", "c", "d"].map((option) => (
                    <input
                      key={option}
                      placeholder={`Option ${option.toUpperCase()}`}
                      value={q[`option_${option}`]}
                      onChange={(e) =>
                        updateQuestion(index, `option_${option}`, e.target.value)
                      }
                      required
                    />
                  ))}

                  <label>
                    Correct answer
                    <select
                      value={q.correct_answer}
                      onChange={(e) =>
                        updateQuestion(index, "correct_answer", e.target.value)
                      }
                    >
                      <option value="A">Option A</option>
                      <option value="B">Option B</option>
                      <option value="C">Option C</option>
                      <option value="D">Option D</option>
                    </select>
                  </label>

                  <textarea
                    placeholder="Explanation (optional)"
                    value={q.explanation}
                    onChange={(e) =>
                      updateQuestion(index, "explanation", e.target.value)
                    }
                  />
                </div>
              ))}

              <div className="pq-builder-actions">
                <button type="button" className="pq-pill" onClick={addQuestion}>
                  + Add question
                </button>
                <button className="pq-cta" type="submit" disabled={loading}>
                  {loading ? "Saving…" : "Save quiz"}
                </button>
              </div>
            </form>
          )}

          <div className="pq-section">
            <h2>My quizzes</h2>

            {loading && <p className="pq-hint">Loading quizzes…</p>}

            {!loading && quizzes.length === 0 && (
              <div className="pq-empty">
                <Sparkles size={22} />
                <p>
                  No quizzes yet. Generate one from a PDF or build your
                  own — it takes under a minute.
                </p>
              </div>
            )}

            <div className="pq-list">
              {quizzes.map((quiz) => (
                <div className="pq-row" key={quiz.id}>
                  <div className="pq-row-main">
                    <strong>{quiz.title}</strong>
                    <small>
                      {quiz.subject} · {quiz.question_count} questions
                    </small>
                  </div>
                  <button
                    className="pq-start"
                    onClick={() => startQuiz(quiz.id)}
                    disabled={loading}
                  >
                    Start
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="pq-section">
            <h2>History</h2>

            {history.length === 0 ? (
              <p className="pq-hint">
                Completed attempts will appear here.
              </p>
            ) : (
              <div className="pq-list">
                {history.map((attempt) => (
                  <div className="pq-row" key={attempt.id}>
                    <div className="pq-row-main">
                      <strong>{attempt.title}</strong>
                      <small>{attempt.subject}</small>
                    </div>
                    <span
                      className={
                        attempt.score / attempt.total_questions >= 0.6
                          ? "pq-score good"
                          : "pq-score"
                      }
                    >
                      {attempt.score}/{attempt.total_questions}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {activeQuiz && !result && question && (
        <div className="pq-take">
          <div className="pq-take-top">
            <div>
              <strong>{activeQuiz.title}</strong>
              <small>{activeQuiz.subject}</small>
            </div>
            <button
              type="button"
              className="pq-close"
              onClick={closeQuiz}
              aria-label="Leave quiz"
            >
              <X size={16} />
            </button>
          </div>

          <div className="pq-progress">
            <i style={{ width: `${takeProgress}%` }} />
          </div>

          <div className="pq-qcard">
            <small>
              Question {current + 1} of {activeQuestions.length}
            </small>
            <h3>{question.question_text}</h3>

            <div className="pq-options">
              {["A", "B", "C", "D"].map((option) => (
                <button
                  type="button"
                  key={option}
                  className={
                    answers[question.id] === option
                      ? "pq-option selected"
                      : "pq-option"
                  }
                  onClick={() =>
                    setAnswers((previous) => ({
                      ...previous,
                      [question.id]: option,
                    }))
                  }
                >
                  <span className="pq-letter">{option}</span>
                  <span>{question[`option_${option.toLowerCase()}`]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pq-take-nav">
            <button
              type="button"
              className="pq-pill"
              disabled={current === 0}
              onClick={() => setCurrent((value) => value - 1)}
            >
              <ChevronLeft size={15} /> Previous
            </button>

            {current < activeQuestions.length - 1 ? (
              <button
                type="button"
                className="pq-next"
                onClick={() => setCurrent((value) => value + 1)}
              >
                Next <ChevronRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                className="pq-next"
                onClick={handleSubmitQuiz}
                disabled={loading}
              >
                {loading ? "Checking…" : "Submit quiz"}
              </button>
            )}
          </div>

          {error && <div className="pq-error">{error}</div>}
        </div>
      )}

      {result && (
        <div className="pq-result">
          <div className="pq-ring-wrap">
            <svg viewBox="0 0 120 120" className="pq-ring">
              <circle cx="60" cy="60" r="54" className="pq-ring-track" />
              <circle
                cx="60"
                cy="60"
                r="54"
                className="pq-ring-fill"
                strokeDasharray={ringLength}
                strokeDashoffset={ringLength * (1 - percentage / 100)}
              />
            </svg>
            <div className="pq-ring-label">
              <strong>{percentage}%</strong>
              <small>{score}/{total}</small>
            </div>
          </div>

          <h2>
            {percentage >= 80
              ? "Excellent work"
              : percentage >= 50
                ? "Solid effort"
                : "Keep practicing"}
          </h2>

          <div className="pq-reviews">
            {result.review.map((item, index) => (
              <div
                className={
                  item.is_correct ? "pq-review correct" : "pq-review wrong"
                }
                key={item.question_id}
              >
                <h4>
                  {index + 1}. {item.question_text}
                </h4>
                <p>
                  Your answer: <b>{item.selected_answer}</b>
                  {item.is_correct ? "" : ` · Correct: ${item.correct_answer}`}
                </p>
                {item.explanation && <p>{item.explanation}</p>}
              </div>
            ))}
          </div>

          <button type="button" className="pq-cta" onClick={closeQuiz}>
            Back to quizzes
          </button>
        </div>
      )}
    </section>
  );
}
