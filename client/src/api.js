const API_BASE_URL = "http://localhost:5000/api";

// Retrieve all courses
export async function getCourses() {
  const response = await fetch(`${API_BASE_URL}/courses`);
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
    headers: {
      "Content-Type": "application/json",
    },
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
    headers: {
      "Content-Type": "application/json",
    },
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
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to delete course");
  }

  return data;
}