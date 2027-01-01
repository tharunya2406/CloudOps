
const API_BASE_URL = 'http://localhost:61108';

export async function apiFetch(endpoint, options = {}) {
    const savedUser = sessionStorage.getItem('cloudopsUser');
    const user = savedUser ? JSON.parse(savedUser) : null;

    const headers = {
        ...(options.headers || {}),
    };

    if (user?.token) {
        headers.Authorization = `Bearer ${user.token}`;
    }

    if (options.body && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
    });

    if (!response.ok) {
        const errorText = await response.text();

        throw new Error(
            errorText || `API Error: ${response.status}`
        );
    }

    if (response.status === 204) {
        return null;
    }

    const responseText = await response.text();

    if (!responseText) {
        return null;
    }

    try {
        return JSON.parse(responseText);
    } catch {
        return responseText;
    }
}
