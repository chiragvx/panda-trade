import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter as Router } from 'react-router-dom'
import App from './App'
import { React95Provider } from './react95/theme'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <React95Provider>
      <Router>
        <App />
      </Router>
    </React95Provider>
  </React.StrictMode>,
)
