const API_BASE_URL = "http://localhost:5000/api";

function authHeaders() {
  const token = localStorage.getItem("unipilot_token");

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

// Retrieve all courses
export async function getCourses() {
  const response = await fetch(`${API_BASE_URL}/courses`, {
  headers: authHeaders(),
});
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to retrieve courses");
  }

  return data.courses;
}

// Create a course
export async function createCourse(course) {
  const response = await fetch(`${API_BASE_URL}/courses`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(course),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to create course");
  }

  return data.course;
}

// Update a course
export async function updateCourse(id, course) {
  const response = await fetch(`${API_BASE_URL}/courses/${id}`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify(course),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to update course");
  }

  return data.course;
}

// Delete a course
export async function deleteCourse(id) {
  const response = await fetch(`${API_BASE_URL}/courses/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to delete course");
  }

  return data;
}

// Register a new student
export async function registerUser(userData) {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(userData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Registration failed");
  }

  return data;
}

// Login an existing student
export async function loginUser(credentials) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(credentials),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Login failed");
  }

  return data;
}

// Save authentication information
export function saveAuth(data) {
  localStorage.setItem("unipilot_token", data.token);
  localStorage.setItem("unipilot_user", JSON.stringify(data.user));
}

// Retrieve saved user
export function getSavedUser() {
  const user = localStorage.getItem("unipilot_user");
  return user ? JSON.parse(user) : null;
}

// Logout
export function logoutUser() {
  localStorage.removeItem("unipilot_token");
  localStorage.removeItem("unipilot_user");
}

export async function getProfile() {
  const response = await fetch("http://localhost:5000/api/profile", {
    headers: authHeaders(),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to load profile");
  }

  return data.user;
}

export async function updateProfile(profileData) {
  const response = await fetch("http://localhost:5000/api/profile", {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify(profileData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to update profile");
  }

  return data.user;
}

// Study Planner API

export async function getStudyTasks() {
  const response = await fetch(
    "http://localhost:5000/api/study-planner",
    { headers: authHeaders() }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to load study tasks.");
  }

  return data;
}

export async function createStudyTask(task) {
  const response = await fetch(
    "http://localhost:5000/api/study-planner",
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(task),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to create study task.");
  }

  return data;
}

export async function updateStudyTask(id, status) {
  const response = await fetch(
    `http://localhost:5000/api/study-planner/${id}`,
    {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify({ status }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to update study task.");
  }

  return data;
}

export async function deleteStudyTask(id) {
  const response = await fetch(
    `http://localhost:5000/api/study-planner/${id}`,
    {
      method: "DELETE",
      headers: authHeaders(),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to delete study task.");
  }

  return data;
}