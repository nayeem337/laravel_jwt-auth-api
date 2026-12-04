
import api from './api';

const TOKEN_KEY = 'access_token';

// Login user and store the access token.
export async function login(credentials) {
    const response = await api.post('/login', credentials);

    const token = response.data?.data?.access_token;

    if (!token) {
        throw new Error('Login response did not contain an access token.');
    }

    sessionStorage.setItem(TOKEN_KEY, token);

    return response.data;
}

// Get the currently authenticated user.
export async function getUser() {
    const response = await api.get('/me');

    return response.data.user;
}

// Logout the authenticated user.
export async function logout() {
    try {
        const response = await api.post('/logout');

        return response.data;
    } finally {
        sessionStorage.removeItem(TOKEN_KEY);
    }
}

// Get the currently stored access token.
export function getToken() {
    return sessionStorage.getItem(TOKEN_KEY);
}

// Check whether an access token exists.
export function isAuthenticated() {
    return Boolean(getToken());
}
