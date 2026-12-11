import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'sileo'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './auth/AuthContext.jsx'


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
    {/* Toaster global: disponible también en el Login */}
    <Toaster position="bottom-center" theme="light" />
  </StrictMode>,
)
