// src/data/portfolio.js
// Contenido del portafolio. Edita este archivo para cambiar textos, datos personales y enlaces.
// Un enlace vacío ('') se mostrará automáticamente como "Próximamente".

export const PROFILE = {
  name: "Camilo Andres Muñoz",
  initials: "CM",
  summary:
    "Apasionado por la creación de experiencias web interactivas y 3D utilizando tecnologías modernas como React Three Fiber y Vite.",
};

// Prácticas del curso por semana
export const PRACTICES = [
  {
    week: 1,
    title: "Cubo interactivo con modo alambre",
    description:
      "Primer Canvas con React Three Fiber: un cubo de seis colores que cambia a malla de alambre con un clic.",
    url: "",
  },
  {
    week: 2,
    title: "Anillo, nudo y escena controlada con el rostro",
    description:
      "Geometrías animadas con texto expresivo, un modelo 3D de un lago y la escena movida con la cabeza usando la cámara web.",
    url: "",
  },
  {
    week: 3,
    title: "Matcaps y materiales PBR",
    description:
      "Texturas PBR y matcaps aplicados a superficies avanzadas de una escena 3D.",
    url: "",
  },
  {
    week: 4,
    title: "Faro, roca y casa con luces y sombras",
    description:
      "Modelos 3D optimizados con iluminación dinámica, sombras y ambientación general de la escena.",
    url: "",
  },
  {
    week: 5,
    title: "Abeja animada entre girasoles",
    description:
      "Eventos de interacción por teclado y mouse con cambio de animaciones sobre un modelo 3D con esqueleto.",
    url: "",
  },
];

// Repositorios destacados
export const REPOS = [
  {
    title: "cm-portfolio-web3d",
    description:
      "Portafolio web interactivo 3D con React, Three.js, R3F, Zustand, navegación por islas y despliegue automatizado.",
    url: "https://github.com/AndresMZMZ/cm-portfolio-web3d",
  },
];

// Redes sociales para los carteles 3D y el panel de la isla de contacto (HU28)
export const SOCIALS = [
  { id: "github", label: "GitHub", url: "https://github.com/AndresMZMZ" },
  {
    id: "linkedin",
    label: "LinkedIn",
    url: "https://www.linkedin.com/in/camilo-andres-mu%C3%B1oz-4595b5455",
  },
];

export const CONTACT = {
  institutional: {
    emailUser: "camilo.munoz.munoz",
    emailDomain: "correounivalle.edu.co",
  },
  personal: {
    emailUser: "camiloandresmz0113",
    emailDomain: "gmail.com",
  },
};

// RESUME (hoja de vida): ahora solo guarda el enlace del CV. Estudios y gustos pasaron a EXPERIENCE y ABOUT.
export const RESUME = {
  cvUrl: "", // Pega aquí el enlace a tu CV (Google Drive, PDF en public/, etc.) o déjalo '' para mostrar "Próximamente"
};

// Contenido de la isla Sobre mí (HU52). Puedes renombrar estas constantes y campos a tu gusto.
// Contenido de la isla Sobre mí (HU52). Puedes renombrar estas constantes y campos a tu gusto.
// badge (insignia), summary (resumen), interests (intereses), icon (clave del ícono en IslandInfoPanel.jsx).
export const ABOUT = {
  name: "Camilo Andrés Muñoz Muñoz",
  badge: "Ingeniería de Sistemas + Diseño Industrial 3D",
  summary:
    "Construyo experiencias web interactivas y mundos 3D uniendo el rigor del desarrollo de software con la precisión del modelado CAD industrial.",
  interests: [
    { label: "Fútbol", icon: "ball" },
    { label: "Experiencias web interactivas y mundos 3D", icon: "globe" },
    { label: "Ciberseguridad", icon: "shield" },
    { label: "Desarrollo backend", icon: "server" },
    { label: "Bioinformática", icon: "dna" },
  ],
};

// Contenido de la isla Habilidades (HU48): solo nombres, agrupados por módulos.
// Cada módulo: id (identificador), title (título), items (elementos).
export const SKILL_MODULES = [
  {
    id: "languages",
    title: "Lenguajes",
    items: [
      "JavaScript",
      "Python",
      "Java",
      "Scala",
      "C++",
      "SQL",
      "Racket (DrRacket)",
    ],
  },
  {
    id: "web-3d",
    title: "Desarrollo Web, Móvil & 3D",
    items: [
      "React",
      "Three.js",
      "React Three Fiber",
      "HTML/CSS",
      "Vite",
      "Android Studio",
      "Blender",
    ],
  },
  {
    id: "cad",
    title: "Diseño CAD, Simulación 3D & Ecosistema Industrial",
    items: [
      "CATIA V5 R19",
      "ENOVIA (SmartTeam / VPLM)",
      "DELMIA",
      "SIMULIA (Abaqus)",
      "3DVIA Composer",
      "AutoCAD",
      "Autodesk Inventor",
      "SolidWorks",
      "SketchUp",
      "Adobe Photoshop",
    ],
  },
  {
    id: "data",
    title: "Bases de Datos & Analítica",
    items: ["PostgreSQL", "MongoDB", "Firebase", "Power BI"],
  },
  {
    id: "cloud",
    title: "Cloud, DevOps & SO",
    items: [
      "AWS",
      "Docker",
      "Docker Compose",
      "Kubernetes",
      "VirtualBox",
      "Linux",
      "Kali Linux",
      "Windows",
    ],
  },
  {
    id: "software-security",
    title: "Diseño de Software, Ciberseguridad & Herramientas",
    items: [
      "UML",
      "Patrones de diseño",
      "Arquitectura por capas",
      "APIs REST",
      "Postman",
      "Nmap",
      "Zenmap",
      "MiniZinc IDE",
      "Figma",
      "Jira",
      "Git/GitHub",
      "VS Code",
      "Cursor",
      "Antigravity",
      "Microsoft Office",
    ],
  },
  {
    id: "bioinformatics",
    title: "Bioinformática & Bases de Datos Genómicas",
    items: ["MEGA", "BioEdit", "NCBI", "UCSC Genome Browser"],
  },
];

// Contenido de la isla Experiencia (HU48): línea de tiempo en el orden de visita.
export const EXPERIENCE = [
  {
    id: "systems-engineering",
    title: "Ingeniería de Sistemas",
    place: "Universidad del Valle",
    city: "Cali",
    detail: "8.º semestre, en curso",
    tools: [],
  },
  {
    id: "internship",
    title: "Prácticas Profesionales: Diseño de Equipos Industriales CAD 3D",
    place: "Tecnoquímicas",
    city: "Yumbo",
    detail: "Diseño de equipos industriales en CAD 3D",
    tools: ["CATIA V5 R19"],
  },
  {
    id: "caspi",
    title:
      "Tecnólogo en Producción de Contenidos Animados para Procesos Industriales (CASPI)",
    place: "SENA, Complejo Salomia",
    city: "Cali",
    detail: "Ecosistema Dassault Systèmes",
    tools: ["CATIA V5 R19", "Ecosistema Dassault Systèmes"],
  },
];

// Créditos de los recursos externos y propios (HU32). Es la misma información de docs/CREDITOS.md: si cambias uno, actualiza el otro.
// Nombres en inglés: group (grupo), items (elementos), title (título), file (archivo), author (autor), authorUrl (enlace del autor),
// sourceLabel y sourceUrl (nombre y enlace de una fuente), sources (fuentes con sus autores), license y licenseUrl, changes (modificaciones).
// Un enlace vacío ('') se muestra como texto sin enlace.
export const CREDITS = [
  {
    group: "Modelos 3D",
    items: [
      {
        title: "Lighthouse Diorama",
        file: "lighthouse.glb",
        author: "Jake.Hatt",
        authorUrl: "https://sketchfab.com/Jake.Hatt",
        sourceLabel: "Sketchfab - Lighthouse Diorama",
        sourceUrl:
          "https://sketchfab.com/3d-models/lighthouse-diorama-de9ba38a375e42619370264a94bdd218",
        license: "CC-BY-4.0",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        changes:
          "Optimizado para web (compresión Draco y texturas WebP a 1024 px) e integrado con gltfjsx.",
      },
      {
        title: "The Black Pearl",
        file: "barco-prueba.glb",
        author: "LakoGibibi",
        authorUrl: "https://sketchfab.com/LakoGibibi",
        sourceLabel: "Sketchfab - The Black Pearl",
        sourceUrl:
          "https://sketchfab.com/3d-models/the-black-pearl-997a4cce88564232bd1ff01e2287f2b4",
        license: "CC-BY-4.0",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        changes:
          "Optimizado para web (compresión Draco y texturas WebP a 1024 px) e integrado con gltfjsx.",
      },
      {
        title: 'Sea Keep "Lonely Watcher"',
        file: "isla-redes.glb",
        author: "Artjoms Horosilovs",
        authorUrl: "https://sketchfab.com/Artjoms_Horosilovs",
        sourceLabel: 'Sketchfab - Sea Keep "Lonely Watcher"',
        sourceUrl:
          "https://sketchfab.com/3d-models/sea-keep-lonely-watcher-09a15a0c14cb4accaf060a92bc70413d",
        license: "CC-BY-NC-SA-4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
        changes:
          "Mallas separadas en Blender y optimizado para web (compresión Draco y texturas WebP a 1024 px). Esta versión modificada se comparte bajo la misma licencia.",
      },
      {
        title: "Portal Vortex",
        file: "portal-salida.glb",
        author: "ayan13158",
        authorUrl: "https://sketchfab.com/ayan13158",
        sourceLabel: "Sketchfab - Portal Vortex",
        sourceUrl:
          "https://sketchfab.com/3d-models/portal-vortex-d35db0fd78ef46caafc0e000e3b413ad",
        license: "CC-BY-4.0",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        changes:
          "Modelado de base escalonada circular en Blender, ajuste de materiales y tonalidad del arco exterior para integrarlo con la paleta del entorno, optimización de geometría y texturas para web mediante @gltf-transform/cli@4 optimize (compresión Draco y texturas WebP a 1024 px) e integración en React Three Fiber con gltfjsx.",
      },
      {
        title: "Vórtice",
        file: "vortice.glb",
        author: "Camilo Andrés Muñoz Muñoz",
        authorUrl: "",
        sourceLabel: "Creación propia (modelado y texturizado en Blender)",
        sourceUrl: "",
        license: "Todos los derechos reservados",
        licenseUrl: "",
        changes:
          "Modelado 3D, mapeo UV, texturizado procedural/PBR y animación desarrollados desde cero en Blender, optimizado para web mediante @gltf-transform/cli e integrado con gltfjsx.",
      },
      {
        title: "Fluffy Cloud",
        file: "nubes-vortice.glb",
        author: "Loïc Norgeot",
        authorUrl: "https://sketchfab.com/norgeotloic",
        sourceLabel: "Fluffy Cloud",
        sourceUrl:
          "https://sketchfab.com/3d-models/fluffy-cloud-2c887a28840f47cfae6b5dee0d11b842",
        license: "CC-BY-4.0",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        changes:
          "Reestructuración y dispersión de la malla en Blender para formar un anillo circular alrededor del vórtice (reduciendo planos superpuestos para mejorar el rendimiento), optimización de geometría y texturas para web mediante @gltf-transform/cli@4 optimize (compresión Draco y texturas WebP a 1024 px) e integración en React Three Fiber con gltfjsx.",
      },
      {
        title: "Baker and the Bridge (Isla Sobre mí)",
        file: "isla-sobre-mi.glb",
        author: "Conrad Justin",
        authorUrl: "https://sketchfab.com/ConradJustin",
        sourceLabel: "Baker and the Bridge",
        sourceUrl:
          "https://sketchfab.com/3d-models/baker-and-the-bridge-da3f6e7b85ed44b7aa8bb5571e365abc",
        license: "Free Standard (Sketchfab)",
        licenseUrl: "https://sketchfab.com/licenses",
        changes:
          "Pequeños ajustes del modelo y de la animación de la rueda en Blender; la rueda Rueda_Molino conserva un pivote centrado. En la aplicación, el molino se integra en React Three Fiber y gira continuamente con useFrame.",
      },
      {
        title: "The Last Stronghold (Isla de Experiencia)",
        file: "isla-experiencia.glb",
        author: "Conrad Justin",
        authorUrl: "https://sketchfab.com/ConradJustin",
        sourceLabel: "The Last Stronghold",
        sourceUrl:
          "https://sketchfab.com/3d-models/the-last-stronghold-animated-6b4ac951cefb43a791b2bd084b53a201",
        license: "Free Standard (Sketchfab)",
        licenseUrl: "https://sketchfab.com/licenses",
        changes:
          "Compresión Draco, ajuste de la llamada de texturas y escalado en Blender. En la aplicación se reproducen sus animaciones con useAnimations (React Three Fiber).",
      },
      {
        title: "Mobile Home (Isla de Habilidades)",
        file: "isla-habilidades.glb",
        author: "Conrad Justin",
        authorUrl: "https://sketchfab.com/ConradJustin",
        sourceLabel: "Mobile Home",
        sourceUrl:
          "https://sketchfab.com/3d-models/mobile-home-5240b1dbc29c4ea28be7f91b3638951a",
        license: "Free Standard (Sketchfab)",
        licenseUrl: "https://sketchfab.com/licenses",
        changes:
          "Compresión Draco y eliminación de algunos objetos en Blender. En la aplicación se reproduce su animación con useAnimations (React Three Fiber).",
      },
      {
        title: "Isla volcánica",
        file: "isla-volcan.glb",
        author: "Varios autores",
        authorUrl: "",
        sources: [
          {
            sourceLabel: "Sketchfab - Snowy Volcano",
            sourceUrl:
              "https://sketchfab.com/3d-models/snowy-volcano-4c8e17a5c16c46d99e4632046be23986",
            author: "PukarS",
            authorUrl: "https://sketchfab.com/PukarS",
          },
          {
            sourceLabel: "Sketchfab - Realistic Old Tree 3D",
            sourceUrl:
              "https://sketchfab.com/3d-models/realistic-old-tree-3d-model-free-4ba3182c52f848d79e9eb1149a4bab25",
            author: "iGauravRajput",
            authorUrl: "https://sketchfab.com/iGauravRajput",
          },
          {
            sourceLabel: "Sketchfab - Big Banyan Tree",
            sourceUrl:
              "https://sketchfab.com/3d-models/big-banyan-tree-3d-model-free-730023dc312a45668e0734bf6c66c265",
            author: "iGauravRajput",
            authorUrl: "https://sketchfab.com/iGauravRajput",
          },
          {
            sourceLabel: "Sketchfab - Low Poly Big Old Tree",
            sourceUrl:
              "https://sketchfab.com/3d-models/low-poly-big-old-tree-3d-model-free-0fa336169ce544cd9125cb8103cc228c",
            author: "iGauravRajput",
            authorUrl: "https://sketchfab.com/iGauravRajput",
          },
        ],
        license: "CC-BY-4.0",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        changes:
          "Composición, modificación, optimización y texturizado en Blender: creación de una base personalizada Island_Base y un río de lava desde el cráter hacia la costa; escalado proporcional, distribución orgánica e instanciación de los tres tipos de árboles; horneado de mapas, ajuste de materiales y compresión de texturas WebP; reducción poligonal, limpieza de geometría huérfana y exportación .glb con compresión Draco para WebGL/Three.js.",
      },
    ],
  },
  {
    group: "Tipografías",
    items: [
      {
        title: "Pirata One",
        file: "PirataOne-Regular.ttf",
        author: "Tart Workshop (diseñador: Rodrigo Fuenzalida)",
        authorUrl: "",
        sourceLabel: "Google Fonts - Pirata One",
        sourceUrl: "https://fonts.google.com/specimen/Pirata+One",
        license: "SIL Open Font License 1.1 (SIL OFL)",
        licenseUrl: "https://openfontlicense.org",
        changes: "",
      },
    ],
  },
  {
    group: "Imágenes e íconos",
    items: [
      {
        title: "Rosa de los vientos",
        file: "rosaDeLosVientos.webp",
        author: "Diseño del equipo asistido por IA (Google Gemini)",
        authorUrl: "",
        sourceLabel: "Referencia visual: Vintage Nautical Wind Rose (Pngtree)",
        sourceUrl:
          "https://pngtree.com/freepng/vintage-nautical-wind-rose-compass-with-sea-monster-and-pocket-watch-vector-for-adventure-map-design_24105489.html",
        license:
          "Uso libre para el proyecto (obra original generada mediante prompt)",
        licenseUrl: "",
        changes: "Optimizada con Squoosh.app (formato WebP).",
      },
      {
        title: "Cursor de estrella náutica",
        file: "cursor-estrella.png",
        author: "Diseño propio asistido por IA (Google Gemini)",
        authorUrl: "",
        sourceLabel:
          "Referencia visual: Pinterest - Rosa náutica / Estrella de compás",
        sourceUrl: "https://mx.pinterest.com/pin/682365781073785635/",
        license:
          "Uso libre para el proyecto (obra original generada mediante prompt)",
        licenseUrl: "",
        changes: "Exportado a PNG de 32×32 px con fondo transparente.",
      },
      {
        title: "Logos de tecnologías (cubos de habilidades)",
        file: "public/skill-icons/*.svg",
        author: "Simple Icons (colaboradores)",
        authorUrl: "https://simpleicons.org/",
        sourceLabel: "Simple Icons",
        sourceUrl: "https://simpleicons.org/",
        license:
          "CC0 1.0 (dominio público). Las marcas pertenecen a sus respectivos propietarios.",
        licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
        changes:
          "SVG con fondo oscuro, recoloreados con el color de la marca y dibujados sobre las caras de los cubos. Las caras de NCBI y CATIA son texto propio.",
      },
    ],
  },
];
