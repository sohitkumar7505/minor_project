import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import axios from 'axios'
import App from './App.jsx'
import { API_BASE_URL } from './constants/api'

axios.defaults.baseURL = API_BASE_URL
axios.defaults.withCredentials = true

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />

  </StrictMode>,
)
