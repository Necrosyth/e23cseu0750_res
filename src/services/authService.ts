import { AuthResponse, AuthUser, LoginCredentials, SignupCredentials } from '../types/Resume';

// Base URL for API
const API_URL = '/api';

// Register new user
export const signup = async (credentials: SignupCredentials): Promise<AuthResponse> => {
  const response = await fetch(`${API_URL}/auth/signup`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include', // Include cookies in request
    body: JSON.stringify({
      email: credentials.email,
      password: credentials.password,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to sign up');
  }

  return response.json();
};

// Login user
export const login = async (credentials: LoginCredentials): Promise<AuthResponse> => {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include', // Include cookies in request
    body: JSON.stringify(credentials),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to log in');
  }

  return response.json();
};

// Logout user
export const logout = async (): Promise<void> => {
  const response = await fetch(`${API_URL}/auth/logout`, {
    method: 'POST',
    credentials: 'include', // Include cookies in request
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to log out');
  }
};

// Get current user
export const getCurrentUser = async (): Promise<AuthUser> => {
  const response = await fetch(`${API_URL}/auth/me`, {
    credentials: 'include', // Include cookies in request
  });

  if (!response.ok) {
    // If 401, then user is not logged in
    if (response.status === 401) {
      throw new Error('Not authenticated');
    }
    
    const error = await response.json();
    throw new Error(error.message || 'Failed to get current user');
  }

  const data = await response.json();
  return data.user;
}; 