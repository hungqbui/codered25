import axios from "./init"

export const login = (email, password) => {
    try {
        return axios.post("/auth/login", { email, password });
    } catch (error) {
        console.error("Login failed:", error);
        throw error;
    }
}

export const signup = (email, password) => {
    try {
        return axios.post("/auth/register", { email, password });
    } catch (error) {
        console.error("Signup failed:", error);
        throw error;
    }
}