import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import SceneErrorBoundary from '@/components/ui/SceneErrorBoundary'
import WebGLFallback from '@/components/ui/WebGLFallback'
import { hasWebGL2 } from '@/utils/webgl'

// soporte de WebGL 2 (puedes renombrar esta variable a tu gusto): se comprueba una sola vez, antes de montar la escena
const webgl2Supported = hasWebGL2()
// Busca el contenedor vacío llamado 'root' en el HTML y monta allí todo el mundo 3D
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SceneErrorBoundary>
      {webgl2Supported ? <App /> : <WebGLFallback />}
    </SceneErrorBoundary>
  </StrictMode>,
)