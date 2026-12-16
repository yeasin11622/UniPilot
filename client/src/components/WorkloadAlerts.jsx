import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  Clock,
  CheckCircle2,
  Plus,
  Trash2,
} from "lucide-react";

import {
  getStudyTasks,
  createStudyTask,
  updateStudyTask,
  deleteStudyTask,
} from "../api";

export default function WorkloadAlerts() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [type, setType] = useState("Assignment");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadTasks() {
        try {
        setLoading(true);
        setError("");

        const data = await getStudyTasks();

        setTasks(
            data.map((task) => ({
            id: task.id,
            title: task.title,
            dueDate: task.scheduled_for
                ? String(task.scheduled_for).slice(0, 10)
                : "",
            type: task.subject || "Assignment",
            completed: task.status === "completed",
            }))
        );
        } catch (err) {
        setError(err.message);
        } finally {
        setLoading(false);
        }
    }

    loadTasks();
    }, []);

  async function addTask(e) {
  e.preventDefault();

  if (!title.trim() || !dueDate) return;

  try {
    setSaving(true);
    setError("");

    const savedTask = await createStudyTask({
      title: title.trim(),
      subject: type,
      dueDate,
      priority: "Medium",
    });

    setTasks((previous) => [
      ...previous,
      {
        id: savedTask.id,
        title: savedTask.title,
        dueDate: String(savedTask.scheduled_for).slice(0, 10),
        type: savedTask.subject || type,
        completed: savedTask.status === "completed",
      },
    ]);

    setTitle("");
    setDueDate("");
    setType("Assignment");
  } catch (err) {
    setError(err.message);
  } finally {
    setSaving(false);
  }
}

  async function toggleTask(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;

  try {
    setError("");

    const newStatus = task.completed ? "pending" : "completed";

    await updateStudyTask(id, newStatus);

    setTasks((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, completed: !item.completed }
          : item
      )
    );
  } catch (err) {
    setError(err.message);
  }
}

  async function deleteTask(id) {
  try {
    setError("");

    await deleteStudyTask(id);

    setTasks((previous) =>
      previous.filter((task) => task.id !== id)
    );
  } catch (err) {
    setError(err.message);
  }
}

  const workload = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcoming = tasks.filter((task) => {
      if (task.completed) return false;

      const due = new Date(`${task.dueDate}T00:00:00`);
      const days = Math.ceil((due - today) / 86400000);

      return days >= 0 && days <= 7;
    }).length;

    if (upcoming >= 5) return "High";
    if (upcoming >= 3) return "Moderate";
    return "Low";
  }, [tasks]);

  const overdue = tasks.filter((task) => {
    if (task.completed) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return new Date(`${task.dueDate}T00:00:00`) < today;
  });

  return (

    <section className="workload-page">
        {error && (
    <div className="error-message">
    {error}
    </div>
    )}
      <div className="page-heading">
        <div>
          <span className="eyebrow">YOUR STUDY WELLNESS</span>
          <h1>Workload Alerts</h1>
          <p>Stay ahead of deadlines and manage your study workload.</p>
        </div>
      </div>

      <div className="workload-stats">
        <div className="stat-card">
          <CalendarDays />
          <span>Upcoming Tasks</span>
          <h2>{tasks.filter((task) => !task.completed).length}</h2>
        </div>

        <div className="stat-card">
          <AlertTriangle />
          <span>Overdue Tasks</span>
          <h2>{overdue.length}</h2>
        </div>

        <div className="stat-card">
          <Clock />
          <span>Workload Level</span>
          <h2>{workload}</h2>
        </div>
      </div>

      <div className="workload-card">
        <h2><Plus size={19} /> Add a Deadline</h2>

        <form className="workload-form" onSubmit={addTask}>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Assignment or exam name"
            required
          />

          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option>Assignment</option>
            <option>Exam</option>
            <option>Quiz</option>
            <option>Project</option>
          </select>

          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
          />

          <button type="submit">Add Deadline</button>
        </form>
      </div>

      {overdue.length > 0 && (
        <div className="workload-warning">
          <AlertTriangle />
          <div>
            <strong>You have overdue tasks.</strong>
            <p>Review them and update your study plan.</p>
          </div>
        </div>
      )}

      <div className="workload-card">
        <h2>My Deadlines</h2>

        {tasks.length === 0 ? (
          <p className="workload-empty">
            No deadlines added yet. Add your first assignment or exam above.
          </p>
        ) : (
          <div className="workload-task-list">
            { loading ? (
            <p>Loading deadlines...</p>
            ) : (            
            tasks.map((task) => (
              <div className="workload-task" key={task.id}>
                <button
                  type="button"
                  className="workload-check"
                  onClick={() => toggleTask(task.id)}
                  aria-label="Toggle task completion"
                >
                  {task.completed ? (
                    <CheckCircle2 />
                  ) : (
                    <Clock />
                  )}
                </button>

                <div className={task.completed ? "task-done" : ""}>
                  <strong>{task.title}</strong>
                  <p>{task.type} · Due: {task.dueDate}</p>
                </div>

                <button
                  type="button"
                  className="workload-delete"
                  onClick={() => deleteTask(task.id)}
                  aria-label="Delete task"
                >
                  <Trash2 />
                </button>
              </div>
            ))
            )}
          </div>
        )}
      </div>
    </section>
  );
}