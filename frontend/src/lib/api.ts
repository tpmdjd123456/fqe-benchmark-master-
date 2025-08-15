import axios from "axios"

export const api = axios.create({
    baseURL: 'http://localhost:8080',
    timeout: 10_000,
    headers: { 'Content-Type': 'application/json' },
})

api.interceptors.response.use(
    res => res,
    err => {
        console.error('API error:', err)
        return Promise.reject(err)
    }
)