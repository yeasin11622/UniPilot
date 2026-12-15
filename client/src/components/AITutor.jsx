import { useState } from "react";
import {
  Bot,
  Send,
  Paperclip,
  BookOpen,
  Sparkles,
  User,
} from "lucide-react";

export default function AITutor() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const suggestions = [
    "Explain a difficult topic",
    "Summarize my lecture notes",
    "Prepare me for an exam",
    "Generate practice questions",
  ];

  async function handleSend(e) {
    e?.preventDefault();

    const message = question.trim();

    if (!message || loading) return;

    const token = localStorage.getItem("unipilot_token");

    if (!token) {
      setError("Please log in again to use the AI Tutor.");
      return;
    }

    setQuestion("");
    setError("");

    setMessages((previous) => [
      ...previous,
      { role: "user", content: message },
    ]);

    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to get an answer.");
      }

      setMessages((previous) => [
        ...previous,
        { role: "assistant", content: data.answer },
      ]);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="ai-tutor-page">
      <div className="ai-tutor-heading">
        <div>
          <span className="eyebrow">YOUR PERSONAL STUDY ASSISTANT</span>
          <h1>AI Tutor</h1>
          <p>Learn smarter with an AI study companion.</p>
        </div>

        <div className="ai-tutor-icon">
          <Bot size={28} />
        </div>
      </div>

      <div className="ai-tutor-workspace">
        {messages.length === 0 ? (
          <>
            <div className="ai-welcome">
              <div className="ai-welcome-icon">
                <Sparkles size={30} />
              </div>

              <h2>How can I help you learn today?</h2>

              <p>
                Ask questions, understand difficult concepts, and
                study more effectively using your learning materials.
              </p>
            </div>

            <div className="ai-suggestions">
              {suggestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setQuestion(item)}
                >
                  <BookOpen size={17} />
                  {item}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="ai-chat-messages">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`ai-message ai-message-${message.role}`}
              >
                <div className="ai-message-icon">
                  {message.role === "user" ? (
                    <User size={18} />
                  ) : (
                    <Bot size={18} />
                  )}
                </div>

                <div className="ai-message-content">
                  <strong>
                    {message.role === "user" ? "You" : "UniPilot AI"}
                  </strong>
                  <p>{message.content}</p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="ai-loading">
                <Bot size={18} />
                UniPilot is thinking...
              </div>
            )}
          </div>
        )}

        {error && <p className="ai-error">{error}</p>}

        <form className="ai-chat-input" onSubmit={handleSend}>
          <button
            type="button"
            className="ai-attach-button"
            title="PDF upload will be available in a future milestone"
            disabled
          >
            <Paperclip size={20} />
          </button>

          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask your study question..."
            rows={2}
            disabled={loading}
          />

          <button
            type="submit"
            className="ai-send-button"
            disabled={!question.trim() || loading}
            title="Send question"
          >
            <Send size={19} />
          </button>
        </form>

        <p className="ai-disclaimer">
          AI-generated answers are for educational support. Verify important information.
        </p>
      </div>
    </section>
  );
}