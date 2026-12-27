import './styles/base.css'
import './styles/home.css'
import './styles/panels.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { start } from './lib/live'

// Os preços do painel entram antes do primeiro desenho, para ninguém ver um valor trocar na tela.
void start().then(() => createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>))
