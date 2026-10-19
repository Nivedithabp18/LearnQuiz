// Real authentication against the LearnQuiz backend (JWT).
// The token and basic user info are kept in localStorage so a refresh keeps you signed in.

import { apiRequest } from './api';
import { readJSON, writeJSON, removeKey } from './storage';

const USER_KEY = 'learnquiz_user';
const TOKEN_KEY = 'learnquiz_token';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export const getToken = () => readJSON(TOKEN_KEY);

// A user only counts as signed in if a token is stored too.
export const getCurrentUser = () => (getToken() ? readJSON(USER_KEY) : null);

const saveSession = (token, user) => {
  writeJSON(TOKEN_KEY, token);
  writeJSON(USER_KEY, user);
};

export const clearSession = () => {
  removeKey(TOKEN_KEY);
  removeKey(USER_KEY);
};

export async function loginUser({ email, password, role = 'student' }) {
  const cleanEmail = (email || '').trim().toLowerCase();

  if (!cleanEmail || !password) {
    return { ok: false, error: 'Enter your email and password.' };
  }
  if (!EMAIL_PATTERN.test(cleanEmail)) {
    return { ok: false, error: 'Enter a valid email address.' };
  }

  try {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email: cleanEmail, password },
    });

    // The Student / Teacher switch on the login page must match the account. The server decides
    // the real role; this only stops someone logging in under the wrong tab by mistake.
    if (data.user.role !== role) {
      return {
        ok: false,
        error: `This is a ${data.user.role} account. Choose ${
          data.user.role === 'teacher' ? 'Teacher' : 'Student'
        } to log in.`,
      };
    }

    saveSession(data.token, data.user);
    return { ok: true, user: data.user };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

export async function registerUser({ name, email, password }) {
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();

  if (!cleanName) return { ok: false, error: 'Enter your full name.' };
  if (!EMAIL_PATTERN.test(cleanEmail)) {
    return { ok: false, error: 'Enter a valid email address.' };
  }
  if (!password || password.length < 6) {
    return { ok: false, error: 'Use a password with at least 6 characters.' };
  }

  try {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: { name: cleanName, email: cleanEmail, password }, // registration always creates a student
    });
    saveSession(data.token, data.user);
    return { ok: true, user: data.user };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

// Asks the backend who the stored token belongs to.
// `unauthorized` is true only when the server says the token is no longer valid.
export async function fetchCurrentUser() {
  const token = getToken();
  if (!token) return { ok: false, unauthorized: true };

  try {
    const data = await apiRequest('/auth/me', { token });
    writeJSON(USER_KEY, data.user);
    return { ok: true, user: data.user };
  } catch (error) {
    return { ok: false, unauthorized: error.status === 401, error: error.message };
  }
}

export const logoutUser = () => clearSession();
