import axios from 'axios'

/**
 * Shared Axios instance for communicating with the backend API.
 *
 * Set VITE_API_BASE_URL in your local .env file (see .env.example) once
 * the backend team shares the server URL. Do not place secret API keys here.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

export default apiClient
