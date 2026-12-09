import { useEffect, useState } from "react";
import { Plus, BookOpen, Pencil, Trash2, X } from "lucide-react";
import {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
} from "../api.js";

const USER_ID = "a04ceabb-c7ab-4d82-8b57-6a98edc77c22";

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    course_code: "",
    course_name: "",
    description: "",
  });

  async function loadCourses() {
    try {
      setLoading(true);
      setError("");
      const result = await getCourses();
      setCourses(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCourses();
  }, []);

  function openAddForm() {
    setEditingId(null);
    setForm({
      course_code: "",
      course_name: "",
      description: "",
    });
    setShowForm(true);
  }

  function openEditForm(course) {
    setEditingId(course.id);
    setForm({
      course_code: course.course_code,
      course_name: course.course_name,
      description: course.description || "",
    });
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    try {
      setSaving(true);

      const courseData = {
        ...form,
        user_id: USER_ID,
      };

      if (editingId) {
        await updateCourse(editingId, courseData);
      } else {
        await createCourse(courseData);
      }

      setShowForm(false);
      setEditingId(null);
      await loadCourses();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this course?")) {
      return;
    }

    try {
      await deleteCourse(id);
      await loadCourses();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="courses-page">
      <div className="courses-heading">
        <div>
          <h2>My Courses</h2>
          <p>Organize and manage your semester courses.</p>
        </div>

        <button className="course-add-btn" onClick={openAddForm}>
          <Plus size={17} />
          Add Course
        </button>
      </div>

      {error && <p className="course-error">{error}</p>}

      {showForm && (
        <form className="course-form" onSubmit={handleSubmit}>
          <div className="course-form-heading">
            <h3>{editingId ? "Edit Course" : "Add New Course"}</h3>
            <button
              type="button"
              className="course-close-btn"
              onClick={() => setShowForm(false)}
            >
              <X size={19} />
            </button>
          </div>

          <label>Course Code</label>
          <input
            value={form.course_code}
            onChange={(e) =>
              setForm({ ...form, course_code: e.target.value })
            }
            placeholder="e.g. CSE327"
            required
          />

          <label>Course Name</label>
          <input
            value={form.course_name}
            onChange={(e) =>
              setForm({ ...form, course_name: e.target.value })
            }
            placeholder="e.g. Software Engineering"
            required
          />

          <label>Description</label>
          <textarea
            value={form.description}
            onChange={(e) =>
              setForm({ ...form, description: e.target.value })
            }
            placeholder="Enter course description"
            rows="3"
          />

          <button className="course-save-btn" disabled={saving}>
            {saving ? "Saving..." : editingId ? "Update Course" : "Save Course"}
          </button>
        </form>
      )}

      {loading ? (
        <p>Loading courses...</p>
      ) : courses.length === 0 ? (
        <div className="courses-empty">
          <BookOpen size={34} />
          <h3>No courses yet</h3>
          <p>Add your first course to get started.</p>
        </div>
      ) : (
        <div className="courses-grid">
          {courses.map((course) => (
            <article className="course-card" key={course.id}>
              <div className="course-card-icon">
                <BookOpen size={22} />
              </div>

              <span className="course-code">{course.course_code}</span>
              <h3>{course.course_name}</h3>
              <p>{course.description || "No description provided."}</p>

              <div className="course-actions">
                <button onClick={() => openEditForm(course)}>
                  <Pencil size={15} />
                  Edit
                </button>

                <button
                  className="course-delete-btn"
                  onClick={() => handleDelete(course.id)}
                >
                  <Trash2 size={15} />
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}