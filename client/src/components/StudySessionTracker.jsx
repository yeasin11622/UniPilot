import { useEffect, useState } from "react";
import {
    getStudySessions,
    startStudySession,
    stopStudySession
} from "../api.js";

export default function StudySessionTracker() {
    const [sessions, setSessions] = useState([]);
    const [activeSession, setActiveSession] = useState(null);
    const [title, setTitle] = useState("");
    const [seconds, setSeconds] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function loadSessions() {
            try {
                const data = await getStudySessions();

                setSessions(data);

                const active = data.find(
                    (session) => !session.ended_at
                );

                if (active) {
                    setActiveSession(active);
                    setSeconds(
                        Math.max(
                            0,
                            Math.floor(
                                (Date.now() - new Date(active.started_at).getTime()) / 1000
                            )
                        )
                    );
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }

        loadSessions();
    }, []);

    useEffect(() => {
        if (!activeSession) return;

        const interval = setInterval(() => {
            setSeconds(
                Math.max(
                    0,
                    Math.floor(
                        (Date.now() - new Date(activeSession.started_at).getTime()) / 1000
                    )
                )
            );
        }, 1000);

        return () => clearInterval(interval);
    }, [activeSession]);

    function formatTime(totalSeconds) {
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const secs = totalSeconds % 60;

        return [hours, minutes, secs]
            .map((number) => String(number).padStart(2, "0"))
            .join(":");
    }

    async function handleStart(e) {
        e.preventDefault();

        try {
            setError("");

            const session = await startStudySession(
                title.trim() || "Study Session"
            );

            setActiveSession(session);
            setSessions((previous) => [session, ...previous]);
            setSeconds(0);
            setTitle("");
        } catch (err) {
            setError(err.message);
        }
    }

    async function handleStop() {
        if (!activeSession) return;

        try {
            setError("");

            const stopped = await stopStudySession(activeSession.id);

            setSessions((previous) =>
                previous.map((session) =>
                    session.id === stopped.id ? stopped : session
                )
            );

            setActiveSession(null);
            setSeconds(0);
        } catch (err) {
            setError(err.message);
        }
    }

    if (loading) {
        return <p>Loading study sessions...</p>;
    }

    return (
        <section className="study-session-card">
            <h2>Study Session Timer</h2>
            <p>Track your real study time.</p>

            {error && (
                <p className="error-message">{error}</p>
            )}

            <h1>{formatTime(seconds)}</h1>

            {activeSession ? (
                <>
                    <p>Currently studying: {activeSession.title}</p>
                    <button type="button" onClick={handleStop}>
                        Stop Session
                    </button>
                </>
            ) : (
                <form onSubmit={handleStart}>
                    <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="What are you studying?"
                    />

                    <button type="submit">
                        Start Studying
                    </button>
                </form>
            )}

            <h3>Recent Sessions</h3>
            <div className="session-summary">
                <span>Total completed study time</span>
                <strong>
                    {formatTime(
                        sessions
                            .filter((session) => session.ended_at)
                            .reduce(
                                (total, session) =>
                                    total + (Number(session.duration_seconds) || 0),
                                0
                            )
                    )}
                </strong>
            </div>

            {sessions.filter((session) => session.ended_at).length === 0 ? (
                <p>No completed study sessions yet.</p>
            ) : (
                sessions
                    .filter((session) => session.ended_at)
                    .slice(0, 5)
                    .map((session) => (
                        <div key={session.id}>
                            <strong>{session.title}</strong>
                            <span>
                                {" "}
                                {formatTime(session.duration_seconds || 0)}
                            </span>
                        </div>
                    ))
            )}
        </section>
    );
}