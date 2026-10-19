// Small fetch wrapper for the LearnQuiz backend.
// Set VITE_API_URL in frontend/.env to point somewhere else (see .env.example).

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    const error = new Error('Cannot reach the server. Make sure the backend is running.');
    error.status = 0;
    throw error;
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    // Response had no JSON body.
  }

  if (!response.ok) {
    const error = new Error(data.message || 'Something went wrong. Please try again.');
    error.status = response.status;
    error.data = data; // the server's JSON body, e.g. { reason: 'chapters_incomplete' }
    throw error;
  }

  return data;
}
