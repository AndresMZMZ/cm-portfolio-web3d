import { REPOS, SOCIALS } from "@/data/portfolio";
import "./WebGLFallback.css";

// Mensaje cuando el navegador no puede mostrar la escena 3D (HU31).
// Nombres en inglés: steps (pasos), links (enlaces).
const steps = [
  "Activa la aceleración por hardware (o aceleración gráfica) en la configuración de tu navegador y reinícialo.",
  "Actualiza tu navegador a la versión más reciente.",
  "Prueba con otro navegador, como Chrome, Edge o Firefox.",
];

// Enlaces a los repositorios y al perfil de GitHub; los vacíos (url: "") se descartan.
const links = [
  ...REPOS.map((repo) => ({ label: repo.title, url: repo.url })),
  ...SOCIALS.filter((social) => social.id === "github").map((social) => ({
    label: "Mi perfil de GitHub",
    url: social.url,
  })),
].filter((link) => link.url);

export default function WebGLFallback() {
  return (
    <main className="wf-overlay">
      {/* role="alert": los lectores de pantalla anuncian el mensaje al aparecer */}
      <div className="wf-card" role="alert">
        <h1 className="wf-title">Tu navegador no puede mostrar el mundo 3D</h1>
        <p className="wf-text">
          Este portafolio es una escena 3D y necesita WebGL 2, una función
          gráfica que tu navegador no tiene o tiene desactivada. Por eso no
          ves el mundo.
        </p>
        <p className="wf-subtitle">Qué puedes hacer:</p>
        <ol className="wf-steps">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="wf-subtitle">Mientras tanto, mira mis proyectos:</p>
        <ul className="wf-links">
          {links.map((link) => (
            // rel="noopener noreferrer": la pestaña nueva no puede acceder a esta ventana
            <li key={link.url}>
              <a href={link.url} target="_blank" rel="noopener noreferrer">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}