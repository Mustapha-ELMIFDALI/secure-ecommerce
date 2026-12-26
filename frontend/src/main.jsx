import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import '@fontsource-variable/plus-jakarta-sans/wght.css'
import './styles.css'
import { SessionProvider } from './session.jsx'
import { ShopProvider } from './shop.jsx'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter useTransitions={false}>
      <SessionProvider>
        <ShopProvider>
          <App />
        </ShopProvider>
      </SessionProvider>
    </BrowserRouter>
  </StrictMode>,
)
