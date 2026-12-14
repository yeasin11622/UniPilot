import { useEffect, useState } from "react";
import { getProfile, updateProfile } from "../api";

export default function Profile() {
  const [profile, setProfile] = useState({
    full_name: "",
    email: "",
    university: "",
    department: "",
    academic_semester: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const user = await getProfile();
        setProfile({
          full_name: user.full_name || "",
          email: user.email || "",
          university: user.university || "",
          department: user.department || "",
          academic_semester: user.academic_semester || "",
        });
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const updatedUser = await updateProfile({
        full_name: profile.full_name,
        university: profile.university,
        department: profile.department,
        academic_semester: profile.academic_semester,
      });

      setProfile((previous) => ({
        ...previous,
        ...updatedUser,
      }));

      setMessage("Profile updated successfully!");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="profile-loading">Loading profile...</div>;
  }

  return (
    <section className="profile-page">
      <div className="profile-heading">
        <div>
          <h1>My Profile</h1>
          <p>Manage your personal and academic information.</p>
        </div>
      </div>

      <div className="profile-card">
        <div className="profile-avatar">
          {profile.full_name.charAt(0).toUpperCase() || "S"}
        </div>

        <h2>{profile.full_name}</h2>
        <p>{profile.email}</p>

        <form onSubmit={handleSubmit}>
          <div className="profile-form-grid">
            <label>
              Full Name
              <input
                name="full_name"
                value={profile.full_name}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Email Address
              <input value={profile.email} disabled />
            </label>

            <label>
              University
              <input
                name="university"
                value={profile.university}
                onChange={handleChange}
              />
            </label>

            <label>
              Department
              <input
                name="department"
                value={profile.department}
                onChange={handleChange}
              />
            </label>

            <label className="profile-full-width">
              Academic Semester
              <input
                name="academic_semester"
                value={profile.academic_semester}
                onChange={handleChange}
                placeholder="Example: 5th Semester"
              />
            </label>
          </div>

          {message && <p className="profile-success">{message}</p>}
          {error && <p className="profile-error">{error}</p>}

          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>
    </section>
  );
}