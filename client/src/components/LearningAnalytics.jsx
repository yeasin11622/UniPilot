import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { getQuizHistory } from "../api";

export default function LearningAnalytics() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadAnalytics() {
      try {
        const data = await getQuizHistory();
        setHistory(data);
      } catch (err) {
        setError(err.message || "Unable to load analytics.");
      } finally {
        setLoading(false);
      }
    }

    loadAnalytics();
  }, []);

  const totalQuizzes = history.length;

  const totalQuestions = history.reduce(
    (sum, item) => sum + Number(item.total_questions || 0),
    0
  );

  const totalCorrect = history.reduce(
    (sum, item) => sum + Number(item.score || 0),
    0
  );

  const averageScore = totalQuestions
    ? Math.round((totalCorrect / totalQuestions) * 100)
    : 0;

  const chartData = history
    .slice()
    .reverse()
    .map((item, index) => ({
      name: `Quiz ${index + 1}`,
      score: item.total_questions
        ? Math.round(
            (Number(item.score) / Number(item.total_questions)) * 100
          )
        : 0,
    }));

  if (loading) {
    return <p>Loading your learning analytics...</p>;
  }

  if (error) {
    return <p className="analytics-error">{error}</p>;
  }

  return (
    <section className="analytics-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">YOUR LEARNING PROGRESS</span>
          <h1>Learning Analytics</h1>
          <p>Understand your quiz performance and track your progress.</p>
        </div>
      </div>

      <div className="analytics-stats">
        <div className="analytics-card">
          <span>Quizzes Completed</span>
          <h2>{totalQuizzes}</h2>
        </div>

        <div className="analytics-card">
          <span>Questions Answered</span>
          <h2>{totalQuestions}</h2>
        </div>

        <div className="analytics-card">
          <span>Correct Answers</span>
          <h2>{totalCorrect}</h2>
        </div>

        <div className="analytics-card">
          <span>Overall Accuracy</span>
          <h2>{averageScore}%</h2>
        </div>
      </div>

      <div className="analytics-chart-card">
        <h2>Quiz Performance</h2>

        {history.length === 0 ? (
          <p>Complete a quiz to see your performance chart.</p>
        ) : (
          <div className="analytics-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 100]} />
                <Tooltip formatter={(value) => `${value}%`} />
                <Bar dataKey="score" fill="#7564e8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="analytics-history">
        <h2>Recent Quiz Performance</h2>

        {history.length === 0 ? (
          <p>No quiz attempts yet. Complete your first quiz!</p>
        ) : (
          history.map((item) => (
            <div className="analytics-history-item" key={item.id}>
              <div>
                <strong>{item.title}</strong>
                <p>{item.subject}</p>
                <small>
                  {new Date(item.completed_at).toLocaleDateString()}
                </small>
              </div>

              <strong>
                {item.score}/{item.total_questions}
              </strong>
            </div>
          ))
        )}
      </div>
    </section>
  );
}