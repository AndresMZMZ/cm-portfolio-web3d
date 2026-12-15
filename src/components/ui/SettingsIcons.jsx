// Íconos SVG simples del panel "Antes de zarpar". Heredan el color del texto (currentColor).
// Nombres en inglés (puedes renombrarlos a tu gusto): Icon (ícono), SlidersIcon (ícono de ajustes),
// CompassIcon (brújula), CrosshairIcon (mira), HelmIcon (timón), CloseIcon (cerrar).
// Documentación: https://developer.mozilla.org/en-US/docs/Web/SVG/Element/path (busca "d attribute").

function Icon({ children, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function SlidersIcon() {
  return (
    <Icon>
      <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="8" cy="17" r="2" />
    </Icon>
  );
}

export function CompassIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </Icon>
  );
}

export function CrosshairIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="7" />
      <path d="M12 2v5M12 17v5M2 12h5M17 12h5" />
    </Icon>
  );
}

export function HelmIcon() {
  return (
    <Icon size={22}>
      <circle cx="12" cy="12" r="3" />
      <circle cx="12" cy="12" r="7" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
    </Icon>
  );
}

export function CloseIcon() {
  return (
    <Icon size={18}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Icon>
  );
}
// Íconos de la isla Sobre mí. CapIcon (birrete), BallIcon (balón), GlobeIcon (globo),
// ShieldIcon (escudo), ServerIcon (servidor), DnaIcon (ADN).
export function CapIcon() {
  return (
    <Icon>
      <path d="M2 9l10-5 10 5-10 5z" />
      <path d="M6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5M22 9v6" />
    </Icon>
  );
}

export function BallIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8.5l3 2.2-1.1 3.6h-3.8L9 10.7zM12 8.5V3.2M15 10.7l5-1.6M13.9 14.3l3 4.2M10.1 14.3l-3 4.2M9 10.7l-5-1.6" />
    </Icon>
  );
}

export function GlobeIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z" />
    </Icon>
  );
}

export function ShieldIcon() {
  return (
    <Icon>
      <path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z" />
      <path d="M9 12l2 2 4-4" />
    </Icon>
  );
}

export function ServerIcon() {
  return (
    <Icon>
      <rect x="3" y="4" width="18" height="6" rx="1.5" />
      <rect x="3" y="14" width="18" height="6" rx="1.5" />
      <path d="M7 7h.01M7 17h.01" />
    </Icon>
  );
}

export function DnaIcon() {
  return (
    <Icon>
      <path d="M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9M9 6.5h6M9 17.5h6" />
    </Icon>
  );
}
