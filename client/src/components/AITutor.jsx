import { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import {
  Bot,
  Send,
  Paperclip,
  FileText,
  RefreshCw,
  Copy,
  Check,
  Sparkles,
  Upload,
  ChevronDown,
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
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [models, setModels] = useState([]);
  const [model, setModel] = useState("auto");
  const [modelMenuOpen, setModelMenuOpen] = useState(false);

  const scrollRef = useRef(null);
  const fileInputRef = useRef(null);

  const token = () => localStorage.getItem("unipilot_token");

  useEffect(() => {
    const element = scrollRef.current;

    if (element) {
      element.scrollTop = element.scrollHeight;
    }
  }, [messages, loading]);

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

  useEffect(() => {
    async function loadModels() {
      try {
        const response = await fetch(`${API}/ai/models`, {
          headers: {
            Authorization: `Bearer ${token()}`,
          },
        });

        const data = await response.json();

        if (response.ok) {
          setModels(data.models || []);
        }
      } catch {
        // picker stays on Auto if the list can't load
      }
    }

    if (token()) {
      loadModels();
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

      setUploadMessage("PDF ready — ask anything about it.");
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
          model,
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

  async function copyAnswer(content) {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  function autoGrow(e) {
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 150)}px`;
  }

  const suggestions = [
    "Explain a difficult topic",
    "Summarize my lecture notes",
    "Prepare me for an exam",
    "Generate practice questions",
  ];

  const activeDocument = documents.find(
    (doc) => doc.id === selectedDocument
  );

  const modelOptions =
    models.length > 0
      ? models
      : [{ id: "auto", label: "Auto (best available)" }];

  const currentModelLabel =
    modelOptions.find((option) => option.id === model)?.label || "Auto";

  return (
    <section className="tutor">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        hidden
        onChange={handleUpload}
      />

      <header className="tutor-top">
        <span className="tutor-avatar">
          <Bot size={19} />
        </span>
        <div>
          <strong>UniPilot AI</strong>
          <small>
            {activeDocument
              ? `Reading: ${activeDocument.original_name}`
              : "Your study tutor"}
          </small>
        </div>
      </header>

      <div className="tutor-scroll" ref={scrollRef}>
        {messages.length === 0 && !loading ? (
          <div className="tutor-greeting">
            <span className="tutor-greeting-icon">
              <Sparkles size={24} />
            </span>
            <h2>What are we studying today?</h2>
            <p>
              Ask anything about your courses, attach a lecture PDF,
              or start with one of these.
            </p>
            <div className="tutor-chips">
              {suggestions.map((suggestion) => (
                <button
                  type="button"
                  key={suggestion}
                  onClick={() => setQuestion(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="tutor-thread">
            {messages.map((message, index) =>
              message.role === "user" ? (
                <div className="tutor-row" key={index}>
                  <div className="tutor-bubble">{message.content}</div>
                </div>
              ) : (
                <div className="tutor-row tutor-row-ai" key={index}>
                  <span className="tutor-avatar">
                    <Bot size={17} />
                  </span>
                  <div className="tutor-ai-body">
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                    {message.streaming && <span className="ai-caret" />}
                    {!message.streaming &&
                      index === messages.length - 1 && (
                        <button
                          type="button"
                          className="tutor-copy"
                          onClick={() => copyAnswer(message.content)}
                        >
                          {copied ? <Check size={13} /> : <Copy size={13} />}
                          {copied ? "Copied" : "Copy"}
                        </button>
                      )}
                  </div>
                </div>
              )
            )}

            {loading && !messages.some(
              (message) => message.role === "assistant"
            ) && (
              <div className="tutor-row tutor-row-ai">
                <span className="tutor-avatar">
                  <Bot size={17} />
                </span>
                <div className="tutor-thinking">
                  <span className="tutor-dots">
                    <i />
                    <i />
                    <i />
                  </span>
                  Thinking…
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {error && <p className="tutor-error">{error}</p>}

      <form className="tutor-composer" onSubmit={handleSend}>
        <div className="tutor-field">
          {activeDocument && (
            <span className="tutor-doc-chip">
              <FileText size={13} />
              {activeDocument.original_name}
              <button
                type="button"
                onClick={() => setSelectedDocument("")}
                aria-label="Stop using this PDF"
              >
                ×
              </button>
            </span>
          )}

          <div className="tutor-attach-wrap">
            <button
              type="button"
              className="tutor-attach"
              onClick={() => setMenuOpen((open) => !open)}
              disabled={uploading}
              title="Attach a lecture PDF"
            >
              {uploading ? (
                <RefreshCw size={18} className="tutor-spin" />
              ) : (
                <Paperclip size={18} />
              )}
            </button>

            {menuOpen && (
              <>
                <div
                  className="tutor-menu-backdrop"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="tutor-menu" role="menu">
                  <button
                    type="button"
                    className="tutor-menu-item"
                    onClick={() => {
                      setMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                  >
                    <Upload size={15} />
                    Upload a new PDF
                  </button>

                  {documents.map((doc) => (
                    <button
                      type="button"
                      key={doc.id}
                      className={`tutor-menu-item ${
                        selectedDocument === doc.id ? "active" : ""
                      }`}
                      onClick={() => {
                        setSelectedDocument(
                          selectedDocument === doc.id ? "" : doc.id
                        );
                        setMenuOpen(false);
                      }}
                    >
                      <FileText size={15} />
                      <span>{doc.original_name}</span>
                      {selectedDocument === doc.id && <Check size={14} />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <textarea
            value={question}
            onChange={(e) => {
              setQuestion(e.target.value);
              autoGrow(e.target);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend(e);
              }
            }}
            onInput={autoGrow}
            placeholder="Ask anything about your studies…"
            rows={1}
            disabled={loading}
          />

          <div className="tutor-attach-wrap">
            <button
              type="button"
              className="tutor-model-btn"
              onClick={() => setModelMenuOpen((open) => !open)}
              title="Choose AI model"
            >
              <span>{currentModelLabel}</span>
              <ChevronDown size={14} />
            </button>

            {modelMenuOpen && (
              <>
                <div
                  className="tutor-menu-backdrop"
                  onClick={() => setModelMenuOpen(false)}
                />
                <div className="tutor-menu" role="menu">
                  {modelOptions.map((option) => (
                    <button
                      type="button"
                      key={option.id}
                      className={`tutor-menu-item ${
                        model === option.id ? "active" : ""
                      }`}
                      onClick={() => {
                        setModel(option.id);
                        setModelMenuOpen(false);
                      }}
                    >
                      <span>{option.label}</span>
                      {model === option.id && <Check size={14} />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <button
            type="submit"
            className="tutor-send"
            disabled={!question.trim() || loading}
            title="Send"
          >
            <Send size={17} />
          </button>
        </div>

        {uploadMessage && <p className="tutor-uploaded">{uploadMessage}</p>}
      </form>

      <p className="tutor-note">
        Answers are AI-generated — double-check anything important.
      </p>
    </section>
  );
}
