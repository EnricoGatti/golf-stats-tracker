const API_BASE_URL = "http://127.0.0.1:5000/api";

async function request(endpoint, options = {}) {
    const token = localStorage.getItem("token");
    const headers = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
    };

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
    });

    if (response.status === 204) {
        return null;
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || `HTTP error ${response.status}`);
    }

    return data;
}

export const api = {
    // Auth
    login: (credentials) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(credentials) }),
    register: (userData) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(userData) }),
    getMe: () => request("/auth/me"),

    // Courses
    getCourses: () => request("/courses"),
    createCourse: (courseData) =>
    request("/courses", { method: "POST", body: JSON.stringify(courseData) }),

    // Rounds
    getRounds: () => request("/rounds"),
    createRound: (roundData) =>
    request("/rounds", { method: "POST", body: JSON.stringify(roundData) }),
    updateRound: (id, roundData) =>
    request(`/rounds/${id}`, { method: "PUT", body: JSON.stringify(roundData) }),
    deleteRound: (id) => request(`/rounds/${id}`, { method: "DELETE" }),

    // Stats
    getStatsSummary: () => request("/stats/summary"),
};