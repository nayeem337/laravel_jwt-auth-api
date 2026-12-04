import axios from 'axios';

const TOKEN_KEY = 'access_token';
const LOGIN_URL = '/login';

const api = axios.create({
    baseURL: '/api',
    headers: {
        'X-Requested-With': 'XMLHttpRequest',
        'Accept': 'application/json',
    },
});

// Prevent multiple simultaneous refresh requests.
let refreshPromise = null;

// Clear authentication state and redirect to login.
function clearAuthentication() {
    sessionStorage.removeItem(TOKEN_KEY);

    if (window.location.pathname !== LOGIN_URL) {
        window.location.replace(LOGIN_URL);
    }
}

// Refresh the expired access token.
async function refreshAccessToken() {
    if (!refreshPromise) {
         refreshPromise = axios.post('/api/refresh', null, {
            headers: {
                'Accept': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                'Authorization': `Bearer ${sessionStorage.getItem(TOKEN_KEY)}`,
            },
        })
            .then((response) => {
                const newToken = response.data?.data?.access_token;

                if (!newToken) {
                    throw new Error('Refresh response did not contain an access token.');
                }

                sessionStorage.setItem(TOKEN_KEY, newToken);

                return newToken;
            })
            .finally(() => {
                refreshPromise = null;
            });
    }

    return refreshPromise;
}

// Attach the current access token to API requests.
api.interceptors.request.use((config) => {
    const token = sessionStorage.getItem(TOKEN_KEY);

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

// Handle expired access tokens.
api.interceptors.response.use(
    (response) => response,

    async (error) => {
        const originalRequest = error.config;

        if (
            error.response?.status !== 401 ||
            !originalRequest ||
            originalRequest._retry ||
            originalRequest.url?.includes('/refresh') ||
            originalRequest.url?.includes('/login')
        ) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {
            const newToken = await refreshAccessToken();

            originalRequest.headers.Authorization = `Bearer ${newToken}`;

            return api(originalRequest);
        } catch (refreshError) {
            clearAuthentication();

            return Promise.reject(refreshError);
        }
    }
);

export default api;
