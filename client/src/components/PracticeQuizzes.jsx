import { useEffect, useState } from "react";
import {
  getQuizzes,
  createQuiz,
  getQuizQuestions,
  submitQuiz,
  getQuizHistory,
} from "../api";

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
  const [showCreate, setShowCreate] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState("");
  const [aiQuestionCount, setAiQuestionCount] = useState(10);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiTitle, setAiTitle] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      const [quizData, historyData, documentResponse] = await Promise.all([
  getQuizzes(),
  getQuizHistory(),
  fetch(`${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/documents`, {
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
      setDocuments(documentResponse.documents || [])
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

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
    setQuestions((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  async function handleCreateQuiz(event) {

    async function handleGenerateAIQuiz(event) {
  event.preventDefault();

  if (!selectedDocument) {
    setError("Please select a PDF first.");
    return;
  }

  try {
    setAiGenerating(true);
    setError("");

    const response = await fetch(
      `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/quizzes/generate-from-document`,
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

    alert("AI quiz generated successfully!");

  } catch (err) {
    setError(err.message);
  } finally {
    setAiGenerating(false);
  }
}
    event.preventDefault();
    setError("");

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
      setShowCreate(false);

      await loadData();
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

    const response = await fetch(
      `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/quizzes/demo-from-document`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("unipilot_token")}`,
        },
        body: JSON.stringify({
          documentId: selectedDocument,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Demo quiz generation failed.");
    }

    await loadData();

    setSelectedDocument("");

    alert("Demo quiz created successfully!");

  } catch (err) {
    setError(err.message);
  } finally {
    setAiGenerating(false);
  }
}


  return (
    <section className="quiz-page">
      <div className="page-heading">
        <div>
          <h1>Practice Quizzes</h1>
          <p>Create quizzes, test your knowledge and review your results.</p>
        </div>

        {!activeQuiz && (
          <button
            className="primary-button"
            onClick={() => setShowCreate(!showCreate)}
          >
            {showCreate ? "Close Form" : "+ Create Quiz"}
          </button>
        )}
      </div>

      {error && <div className="quiz-error">{error}</div>}

      {!activeQuiz && (
  <div className="quiz-card">
    <h2>✨ Generate Quiz with AI</h2>
    <p>Choose an uploaded PDF to create practice questions automatically.</p>

    <form onSubmit={handleGenerateAIQuiz}>
      <label>Select PDF</label>
      <select
        value={selectedDocument}
        onChange={(e) => setSelectedDocument(e.target.value)}
        required
      >
        <option value="">Choose a PDF document</option>
        {documents.map((doc) => (
          <option key={doc.id} value={doc.id}>
            {doc.original_name}
          </option>
        ))}
      </select>

      <input
        placeholder="Quiz title (optional)"
        value={aiTitle}
        onChange={(e) => setAiTitle(e.target.value)}
      />

      <input
        placeholder="Subject"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
      />

      <input
        placeholder="Topic (optional)"
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
      />

      <label>Number of questions</label>
      <select
        value={aiQuestionCount}
        onChange={(e) => setAiQuestionCount(Number(e.target.value))}
      >
        <option value={5}>5 Questions</option>
        <option value={10}>10 Questions</option>
        <option value={15}>15 Questions</option>
        <option value={20}>20 Questions</option>
      </select>

      <button
        className="primary-button"
        type="submit"
        disabled={aiGenerating || documents.length === 0}
      >
        {aiGenerating ? "Generating..." : "Generate Quiz from PDF"}
      </button>
    </form>

    {documents.length === 0 && (
      <p>Upload a PDF in AI Tutor before generating a quiz.</p>
    )}
  </div>
)}

      {showCreate && !activeQuiz && (
        <form className="quiz-card" onSubmit={handleCreateQuiz}>
          <h2>Create a New Quiz</h2>

          <input
            placeholder="Quiz title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <input
            placeholder="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />

          <input
            placeholder="Topic (optional)"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />

          {questions.map((question, index) => (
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
                value={question.question_text}
                onChange={(e) =>
                  updateQuestion(index, "question_text", e.target.value)
                }
                required
              />

              {["a", "b", "c", "d"].map((option) => (
                <input
                  key={option}
                  placeholder={`Option ${option.toUpperCase()}`}
                  value={question[`option_${option}`]}
                  onChange={(e) =>
                    updateQuestion(
                      index,
                      `option_${option}`,
                      e.target.value
                    )
                  }
                  required
                />
              ))}

              <label>Correct answer</label>
              <select
                value={question.correct_answer}
                onChange={(e) =>
                  updateQuestion(index, "correct_answer", e.target.value)
                }
              >
                <option value="A">Option A</option>
                <option value="B">Option B</option>
                <option value="C">Option C</option>
                <option value="D">Option D</option>
              </select>

              <textarea
                placeholder="Explanation (optional)"
                value={question.explanation}
                onChange={(e) =>
                  updateQuestion(index, "explanation", e.target.value)
                }
              />
            </div>
          ))}

          <button
            type="button"
            className="secondary-button"
            onClick={addQuestion}
          >
            + Add Another Question
          </button>

          <button className="primary-button" type="submit" disabled={loading}>
            {loading ? "Saving..." : "Save Quiz"}
          </button>
        </form>
      )}

      {activeQuiz && (
        <div className="quiz-card">
          {!result ? (
            <>
              <h2>{activeQuiz.title}</h2>
              <p>{activeQuiz.subject}</p>

              {activeQuestions.map((question, index) => (
                <div className="quiz-question" key={question.id}>
                  <h3>
                    {index + 1}. {question.question_text}
                  </h3>

                  {["A", "B", "C", "D"].map((option) => (
                    <label className="quiz-option" key={option}>
                      <input
                        type="radio"
                        name={question.id}
                        checked={answers[question.id] === option}
                        onChange={() =>
                          setAnswers((previous) => ({
                            ...previous,
                            [question.id]: option,
                          }))
                        }
                      />
                      {option}. {question[`option_${option.toLowerCase()}`]}
                    </label>
                  ))}
                </div>
              ))}

              <button
                className="primary-button"
                onClick={handleSubmitQuiz}
                disabled={loading}
              >
                {loading ? "Submitting..." : "Submit Quiz"}
              </button>
              <button className="secondary-button" onClick={closeQuiz}>
                Cancel
              </button>
            </>
          ) : (
            <>
              <h2>Quiz Results</h2>
              <div className="quiz-score">
                {result.attempt.score} / {result.attempt.total_questions}
                <span>{result.percentage}%</span>
              </div>

              {result.review.map((item, index) => (
                <div className="quiz-review" key={item.question_id}>
                  <h3>{index + 1}. {item.question_text}</h3>
                  <p>Your answer: {item.selected_answer}</p>
                  <p>Correct answer: {item.correct_answer}</p>
                  <strong>
                    {item.is_correct ? "Correct" : "Incorrect"}
                  </strong>
                  {item.explanation && <p>{item.explanation}</p>}
                </div>
              ))}

              <button className="primary-button" onClick={closeQuiz}>
                Back to Quizzes
              </button>
            </>
          )}
        </div>
      )}

      {!activeQuiz && (
        <>
          <div className="quiz-card">
            <h2>My Quizzes</h2>

            {loading && <p>Loading quizzes...</p>}

            {!loading && quizzes.length === 0 && (
              <p>No quizzes yet. Create your first quiz!</p>
            )}

            <div className="quiz-list">
              {quizzes.map((quiz) => (
                <div className="quiz-list-item" key={quiz.id}>
                  <div>
                    <h3>{quiz.title}</h3>
                    <p>
                      {quiz.subject} · {quiz.question_count} questions
                    </p>
                  </div>
                  <button
                    className="primary-button"
                    onClick={() => startQuiz(quiz.id)}
                    disabled={loading}
                  >
                    Start Quiz
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="quiz-card">
            <h2>Quiz History</h2>

            {history.length === 0 ? (
              <p>Your completed quizzes will appear here.</p>
            ) : (
              history.map((attempt) => (
                <div className="quiz-history-item" key={attempt.id}>
                  <div>
                    <strong>{attempt.title}</strong>
                    <p>{attempt.subject}</p>
                  </div>
                  <span>
                    {attempt.score}/{attempt.total_questions}
                  </span>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </section>
  );
}