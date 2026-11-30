import WebGLFallback from "@/components/ui/WebGLFallback";
import { Component } from "react";

// Límite de errores (Error Boundary) de la escena 3D (HU31, escenario 2).
// React solo permite esto con una clase: getDerivedStateFromError cambia el estado y render muestra el mensaje en vez de la pantalla en blanco.
// SEGURIDAD (OWASP, manejo inadecuado de errores / CWE-209): el detalle técnico va solo a la consola, nunca al visitante.
// Nombres en inglés: failed (falló).
export default class SceneErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error("Falla en la escena 3D:", error, info.componentStack);
  }

  render() {
    return this.state.failed ? <WebGLFallback /> : this.props.children;
  }
}