import { useState, useEffect, useRef } from "react";
import {
  Bot,
  Send,
  Paperclip,
  BookOpen,
  Sparkles,
  User,
  FileText,
  Upload,
  Trash2,
  CheckCircle,
  RefreshCw,
} from "lucide-react";

const API =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";
export default function AITutor() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [documents, setDocuments] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");

  const fileInputRef = useRef(null);

  const token = () => localStorage.getItem("unipilot_token");

  async function loadDocuments() {
    try {
      const response = await fetch(`${API}/documents`, {
        headers: {
          Authorization: `Bearer ${token()}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load documents.");
      }

      setDocuments(data.documents || []);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    if (token()) {
      loadDocuments();
    }
  }, []);

  async function handleUpload(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    setError("");
    setUploadMessage("");

    if (file.type !== "application/pdf") {
      setError("Please select a PDF file.");
      e.target.value = "";
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      setError("Maximum PDF size is 25 MB.");
      e.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("document", file);

    setUploading(true);

    try {
      const response = await fetch(`${API}/documents/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token()}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "PDF upload failed.");
      }

      setUploadMessage("PDF uploaded successfully!");
      await loadDocuments();

      if (data.document?.id) {
        setSelectedDocument(data.document.id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSend(e) {
    e?.preventDefault();

    const message = question.trim();

    if (!message || loading) return;

    if (!token()) {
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
      const response = await fetch(`${API}/ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token()}`,
        },
        body: JSON.stringify({
        message,
        documentId: selectedDocument || null,
        }),
      });

      const contentType = response.headers.get("content-type") || "";

      if (!response.ok || !contentType.includes("text/plain")) {
        const data = await response.json().catch(() => null);

        throw new Error(data?.message || "Unable to get an answer.");
      }

      setMessages((previous) => [
        ...previous,
        { role: "assistant", content: "", streaming: true },
      ]);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      for (;;) {
        const { done, value } = await reader.read();

        if (done) break;

        const text = decoder.decode(value, { stream: true });

        setMessages((previous) => {
          const next = [...previous];
          const last = next[next.length - 1];

          next[next.length - 1] = { ...last, content: last.content + text };

          return next;
        });
      }

      setMessages((previous) => {
        const next = [...previous];
        const last = next[next.length - 1];

        next[next.length - 1] = { ...last, streaming: false };

        return next;
      });
    } catch (err) {
      setMessages((previous) => {
        const last = previous[previous.length - 1];

        if (last?.role === "assistant" && !last.content) {
          return previous.slice(0, -1);
        }

        return previous;
      });

      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const suggestions = [
    "Explain a difficult topic",
    "Summarize my lecture notes",
    "Prepare me for an exam",
    "Generate practice questions",
  ];

  return (
    <section className="ai-tutor-page">
      <div className="ai-tutor-heading">
        <div>
          <span className="eyebrow">
            YOUR PERSONAL STUDY ASSISTANT
          </span>
          <h1>AI Tutor</h1>
          <p>Learn smarter with an AI study companion.</p>
        </div>

        <div className="ai-tutor-icon">
          <Bot size={28} />
        </div>
      </div>

      <div className="ai-tutor-workspace">

        {/* PDF UPLOAD */}

        <div className="ai-documents-section">
          <div>
            <h3>
              <FileText size={19} /> Study Materials
            </h3>
            <p>Upload your lecture notes and PDF materials.</p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            hidden
            onChange={handleUpload}
          />

          <button
            type="button"
            className="ai-upload-button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? (
              <RefreshCw size={17} />
            ) : (
              <Upload size={17} />
            )}
            {uploading ? "Uploading..." : "Upload PDF"}
          </button>

          {uploadMessage && (
            <p className="ai-success">
              <CheckCircle size={16} />
              {uploadMessage}
            </p>
          )}

          {documents.length > 0 ? (
            <div className="ai-document-list">
              {documents.map((doc) => (
                <button
                  type="button"
                  key={doc.id}
                  className={`ai-document-item ${
                    selectedDocument === doc.id ? "selected" : ""
                  }`}
                  onClick={() => setSelectedDocument(doc.id)}
                >
                  <FileText size={20} />
                  <span>
                    <strong>{doc.original_name}</strong>
                    <small>
                      {(Number(doc.file_size) / (1024 * 1024)).toFixed(2)} MB
                    </small>
                  </span>
                  {selectedDocument === doc.id && (
                    <CheckCircle size={18} />
                  )}
                </button>
              ))}
            </div>
          ) : (
            <p className="ai-empty-documents">
              No PDF materials uploaded yet.
            </p>
          )}
        </div>

        {/* CHAT WELCOME */}

        {messages.length === 0 ? (
          <>
            <div className="ai-welcome">
              <div className="ai-welcome-icon">
                <Sparkles size={30} />
              </div>

              <h2>How can I help you learn today?</h2>

              <p>
                Ask questions, understand difficult concepts,
                and study more effectively using your learning materials.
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
                  <p>
                    {message.content}
                    {message.streaming && <span className="ai-caret" />}
                  </p>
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
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            title="Upload PDF"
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
          AI-generated answers are for educational support.
          Verify important information.
        </p>
      </div>
    </section>
  );
}