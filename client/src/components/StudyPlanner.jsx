import { useEffect, useState } from "react";
import {
  CalendarDays,
  Plus,
  CheckCircle2,
  Circle,
  Clock,
  BookOpen,
  Trash2,
} from "lucide-react";

import {
  getStudyTasks,
  createStudyTask,
  updateStudyTask,
  deleteStudyTask,
} from "../api";

export default function StudyPlanner() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("Medium");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Load tasks from PostgreSQL
  useEffect(() => {
    async function loadTasks() {
      try {
        setLoading(true);
        const data = await getStudyTasks();

        setTasks(
          data.map((task) => ({
            id: task.id,
            title: task.title,
            subject: task.subject,
            dueDate: String(task.scheduled_for).slice(0, 10),
            priority:
              task.priority.charAt(0).toUpperCase() +
              task.priority.slice(1),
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

  // Add a task to PostgreSQL
  async function addTask(e) {
    e.preventDefault();

    if (!title.trim() || !subject.trim() || !dueDate) {
      setError("Please fill in all task details.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const savedTask = await createStudyTask({
        title: title.trim(),
        subject: subject.trim(),
        dueDate,
        priority,
      });

      setTasks((previous) => [
        ...previous,
        {
          id: savedTask.id,
          title: savedTask.title,
          subject: savedTask.subject,
          dueDate: String(savedTask.scheduled_for).slice(0, 10),
          priority:
            savedTask.priority.charAt(0).toUpperCase() +
            savedTask.priority.slice(1),
          completed: savedTask.status === "completed",
        },
      ]);

      setTitle("");
      setSubject("");
      setDueDate("");
      setPriority("Medium");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // Update completion status in PostgreSQL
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

  // Delete a task from PostgreSQL
  async function removeTask(id) {
    try {
      setError("");
      await deleteStudyTask(id);
      setTasks((previous) => previous.filter((task) => task.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  const completed = tasks.filter((task) => task.completed).length;
  const pending = tasks.length - completed;
  const progress = tasks.length
    ? Math.round((completed / tasks.length) * 100)
    : 0;

  return (
    <section className="planner-page">
      <div className="page-heading">
        <div>
          <h1>Study Planner</h1>
          <p>Organize your study tasks and stay on track.</p>
        </div>
      </div>

      <div className="planner-stats">
        <div className="stat-card">
          <BookOpen size={22} />
          <div>
            <h3>Total Tasks</h3>
            <strong>{tasks.length}</strong>
          </div>
        </div>

        <div className="stat-card">
          <Clock size={22} />
          <div>
            <h3>Pending</h3>
            <strong>{pending}</strong>
          </div>
        </div>

        <div className="stat-card">
          <CheckCircle2 size={22} />
          <div>
            <h3>Completed</h3>
            <strong>{completed}</strong>
          </div>
        </div>
      </div>

      <div className="planner-card">
        <h2><Plus size={20} /> Add a Study Task</h2>

        <form className="planner-form" onSubmit={addTask}>
          <input
            type="text"
            placeholder="Task title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <input
            type="text"
            placeholder="Subject or course"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />

          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
          />

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>

          <button type="submit" disabled={saving}>
            <Plus size={16} />
            {saving ? "Saving..." : "Add Task"}
          </button>
        </form>

        {error && <p className="error-message">{error}</p>}
      </div>

      <div className="planner-card">
        <h2><CalendarDays size={20} /> My Study Tasks</h2>

        <div className="planner-progress">
          <p>Overall Progress: {progress}%</p>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {loading ? (
          <p className="planner-empty">Loading your tasks...</p>
        ) : tasks.length === 0 ? (
          <p className="planner-empty">
            No study tasks yet. Add your first task above!
          </p>
        ) : (
          <div className="planner-task-list">
            {tasks.map((task) => (
              <div className="planner-task" key={task.id}>
                <button
                  className="planner-check"
                  onClick={() => toggleTask(task.id)}
                  title="Toggle completion"
                >
                  {task.completed ? (
                    <CheckCircle2 size={22} />
                  ) : (
                    <Circle size={22} />
                  )}
                </button>

                <div className="planner-task-info">
                  <strong className={task.completed ? "task-done" : ""}>
                    {task.title}
                  </strong>
                  <p>{task.subject} · Due: {task.dueDate}</p>
                </div>

                <span className={`priority-${task.priority.toLowerCase()}`}>
                  {task.priority}
                </span>

                <button
                  className="planner-check"
                  onClick={() => removeTask(task.id)}
                  title="Delete task"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}