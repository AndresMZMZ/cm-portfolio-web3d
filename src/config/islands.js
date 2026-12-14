// Configuración de las islas del portafolio: ubicación, aspecto e interacción y colisiones con el barco (HU09).
export const ISLANDS = [
  {
    id: "proyectos",
    name: "Isla de Proyectos",
    shortName: "Proyectos", // Nombre corto para el minimapa y la interfaz de navegación
    title: "EL FARO DE LOS PROYECTOS",
    position: [4700, 0, 400], // Centro de la isla en el mundo: [X, Y, Z].
    rotationY: 0, // Rotación sobre el eje vertical, en radianes.
    mapArrival: {
      offset: [0, 0, 220], // Aguas despejadas delante del collider; el rumbo 0 mira hacia la isla.
      heading: 0,
    },

    // Aquí manipulas la altura (eje Y) de la isla respecto al nivel del mar (SHIP.waterline = 5).
    modelY: 107.068,
    // Aquí se puede manipular la escala de la isla respecto al barco.
    modelScale: 0.7, // Escala uniforme de todo el modelo; modifica el tamaño general.
    titleOffset: [18, 129, 77], // Desplazamiento del letrero [X, Y, Z].
    interactRadius: 280, // Radio desde el centro: al entrar, aparece el botón y empieza el frenado.
    minSpeed: 0.35, // Velocidad mínima permitida dentro del radio, como fracción de SHIP.speed (0.35 = 35%).
    description:
      "Isla principal del portafolio con proyectos de desarrollo web y diseño 3D.",
    minimapIcon: "lighthouse", // Ícono temático de faro en el minimapa (HU11)

    // Collider continuo que envuelve la roca visible y bloquea el paso del barco.
    // Los bordes son relativos al centro de la isla; los límites del mundo están en config/world.js.
    colliders: [
      {
        label: "isla",
        left: -76, // borde izquierdo (-X), ajustado al terreno visible
        right: 117, // borde derecho (+X), evita colisiones fuera de la roca
        back: -158, // borde trasero (-Z, hacia el fondo)
        front: 64, // borde delantero (+Z, hacia donde nace el barco)
        bottom: -73, // borde inferior (-Y,sumergido bajo el agua)
        top: 118, // borde superior (+Y)
      },
    ],
  },
  // Isla de redes y hv (HU28): modelo se ubica en public/models/isla-redes.glb, dibujado por IslandRedes.jsx.
  // El modelo se centra con las mallas Agua_Exterior/Fortress_* y la arena queda a la altura beachY.
  {
    id: "redes",
    name: "Isla de Redes y Hoja de Vida",
    shortName: "Redes", // Nombre corto para el minimapa y la interfaz de navegación
    title: "EL PUERTO DE LAS REDES",
    position: [4500, 0, -7300],
    mapArrival: {
      offset: [0, 0, 430], // Aguas despejadas delante del collider; el rumbo 0 mira hacia la isla.
      heading: 0,
    },
    beachY: 5, // Altura de la superficie de la arena en el eje Y.
    modelScale: 0.7,
    rotationY: 0, // Rotación de la isla sobre el eje vertical, en radianes.

    modelY: 107.068, // Altura del modelo respecto al nivel del mar (SHIP.waterline = 5).
    titleOffset: [-25, 228, 68],
    interactRadius: 500,
    minSpeed: 0.35,
    description:
      "Redes sociales, correos de contacto y hoja de vida del autor.",
    minimapIcon: "port", // Ícono temático de puerto/fortaleza en el minimapa (HU11)

    // Cuboide de colisión (IslandColliders.jsx); bordes relativos al centro de la isla.
    colliders: [
      {
        label: "isla",
        left: -205,
        right: 245,
        back: -264,
        front: 245,
        bottom: -65,
        top: 7,
      },
    ],
    // Carteles clicables (IslandSigns.jsx). position = [X, Y, Z] relativo al centro de la isla; rotationY = hacia dónde miran.
    signs: [
      {
        id: "github",
        label: "GitHub",
        position: [-85, 7, 220], // ubicación en la playa frontal izquierda
        rotationY: -0.45,
        scale: 0.85,
        link: "github",
      },
      {
        id: "cv",
        label: "Hoja de vida",
        position: [0, 7, 145], // ubicación en el centro frente al muelle
        rotationY: -0.45,
        scale: 0.85,
        panel: "redes",
      },
      {
        id: "linkedin",
        label: "LinkedIn",
        position: [115, 7, 130], // ubicación en la playa frontal derecha
        rotationY: -0.45,
        scale: 0.85,
        link: "linkedin",
      },
      {
        id: "correo",
        label: "Correo",
        position: [-155, 7, 140], // playa frontal izquierda, separado de los otros carteles
        rotationY: -0.45,
        scale: 0.85,
        copy: "institutional",
      },
    ],
  },
  // Isla de Sobre mí (HU52): modelo public/models/isla-sobre-mi.glb, dibujado por IslaSobreMi.jsx.
  // Valores iniciales calculados con las medidas del .glb; ajústalos con ?debug (Physics debug).
  {
    id: "sobre-mi",
    name: "Isla de Sobre mí",
    shortName: "Sobre mí",
    title: "LA BITÁCORA DEL CAPITÁN",
    position: [-4800, 0, -5200],
    rotationY: 0,
    mapArrival: {
      offset: [0, 0, 430], // Aguas despejadas delante del collider; el rumbo 0 mira hacia la isla.
      heading: 0,
    },
    modelY: -48, // El fondo del modelo queda bajo el agua (SHIP.waterline = 5).
    modelScale: 13, // El .glb mide ~36 u. de ancho: queda de ~580 u.
    titleOffset: [0, 200, 0], // Sube o baja el letrero si queda dentro de la copa de los árboles.
    interactRadius: 500,
    minSpeed: 0.35,
    description: "Presentación personal de Camilo y sus intereses.",
    minimapIcon: "island",
    colliders: [
      {
        label: "terreno",
        left: -220,
        right: 235,
        back: -194,
        front: 167,
        bottom: -65,
        top: 80,
      },
      {
        label: "rio",
        left: -100,
        right: 100,
        back: -160,
        front: 160,
        bottom: -65,
        top: 80,
      },
    ],
  },

  {
    id: "experiencia",
    name: "Isla de Experiencia",
    shortName: "Experiencia",
    title: "ISLA DE EXPERIENCIA",
    position: [0, 0, 8000],
    rotationY: 90,
    mapArrival: {
      offset: [0, 0, -430],
      heading: Math.PI,
    },
    modelY: 65,
    modelScale: 2.5,
    titleOffset: [0, 200, -60],
    titleFontSize: 30,
    interactRadius: 650,
    minSpeed: 0.35,
    description: "Trayectoria académica y profesional.",
    minimapIcon: "island",
    colliders: [
      {
        label: "isla",
        left: -155,
        right: 150,
        back: -144,
        front: 35,
        bottom: -66,
        top: 131,
      },
    ],
  },
];
