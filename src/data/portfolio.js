// src/data/portfolio.js
// Contenido del portafolio. Edita este archivo para cambiar textos, datos personales y enlaces.
// Un enlace vacío ('') se mostrará automáticamente como "Próximamente".

export const PROFILE = {
  name: 'Camilo Andres Muñoz', 
  initials: 'CM',
  roles: [
    'Estudiante de Ingeniería de Sistemas', 
    'Full-Stack Developer', 
    'Creative Designer', 
    'Desarrollador Web 3D'
  ],
  summary: 'Apasionado por la creación de experiencias web interactivas y 3D utilizando tecnologías modernas como React Three Fiber y Vite.',
}

// Prácticas del curso por semana
export const PRACTICES = [
  { 
    week: 1, 
    title: 'Cubo interactivo con modo alambre', 
    description: 'Primer Canvas con React Three Fiber: un cubo de seis colores que cambia a malla de alambre con un clic.', 
    url: '' 
  },
  { 
    week: 2, 
    title: 'Anillo, nudo y escena controlada con el rostro', 
    description: 'Geometrías animadas con texto expresivo, un modelo 3D de un lago y la escena movida con la cabeza usando la cámara web.', 
    url: '' 
  },
  { 
    week: 3, 
    title: 'Matcaps y materiales PBR', 
    description: 'Texturas PBR y matcaps aplicados a superficies avanzadas de una escena 3D.', 
    url: '' 
  },
  { 
    week: 4, 
    title: 'Faro, roca y casa con luces y sombras', 
    description: 'Modelos 3D optimizados con iluminación dinámica, sombras y ambientación general de la escena.', 
    url: '' 
  },
  { 
    week: 5, 
    title: 'Abeja animada entre girasoles', 
    description: 'Eventos de interacción por teclado y mouse con cambio de animaciones sobre un modelo 3D con esqueleto.', 
    url: '' 
  },
]

// Repositorios destacados
export const REPOS = [
  { 
    title: 'cm-portfolio-web3d', 
    description: 'Portafolio web interactivo 3D con React, Three.js, R3F, Zustand, navegación por islas y despliegue automatizado.', 
    url: 'https://github.com/AndresMZMZ/cm-portfolio-web3d' 
  },
]

// Redes sociales para los carteles 3D y el panel de la isla de contacto (HU28)
export const SOCIALS = [
  { id: 'github', label: 'GitHub', url: 'https://github.com/AndresMZMZ' },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    url: 'https://www.linkedin.com/in/camilo-andres-mu%C3%B1oz-4595b5455',
  },
]

export const CONTACT = {
  institutional: {
    emailUser: 'camilo.munoz.munoz',
    emailDomain: 'correounivalle.edu.co',
  },
  personal: {
    emailUser: 'camiloandresmz0113',
    emailDomain: 'gmail.com',
  },
}

// Datos de formación, intereses y enlace a la hoja de vida (HU28)
export const RESUME = {
  studies: [
    {
      title: 'Ingeniería de Sistemas',
      place: 'Universidad del Valle, Cali',
      detail: 'En curso',
    },
    {
      title: 'Diseño de Experiencias Web 3D',
      place: 'Curso de la carrera',
      detail: 'Proyecto: este portafolio 3D',
    },
  ],
  interests: ['Fútbol', 'Experiencias web interactivas y 3D'],
  cvUrl: '', // Pega aquí el enlace a tu CV (Google Drive, PDF en public/, etc.) o déjalo '' para mostrar "Próximamente"
}
// Créditos de los recursos externos y propios (HU32). Es la misma información de docs/CREDITOS.md: si cambias uno, actualiza el otro.
// Nombres en inglés: group (grupo), items (elementos), title (título), file (archivo), author (autor), authorUrl (enlace del autor),
// sourceLabel y sourceUrl (nombre y enlace de la fuente), license y licenseUrl (licencia y su enlace), changes (modificaciones).
// Un enlace vacío ('') se muestra como texto sin enlace.
export const CREDITS = [
  {
    group: 'Modelos 3D',
    items: [
      {
        title: 'Lighthouse Diorama',
        file: 'lighthouse.glb',
        author: 'Jake.Hatt',
        authorUrl: 'https://sketchfab.com/Jake.Hatt',
        sourceLabel: 'Sketchfab - Lighthouse Diorama',
        sourceUrl: 'https://sketchfab.com/3d-models/lighthouse-diorama-de9ba38a375e42619370264a94bdd218',
        license: 'CC-BY-4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
        changes: 'Optimizado para web (compresión Draco y texturas WebP a 1024 px) e integrado con gltfjsx.',
      },
      {
        title: 'The Black Pearl',
        file: 'barco-prueba.glb',
        author: 'LakoGibibi',
        authorUrl: 'https://sketchfab.com/LakoGibibi',
        sourceLabel: 'Sketchfab - The Black Pearl',
        sourceUrl: 'https://sketchfab.com/3d-models/the-black-pearl-997a4cce88564232bd1ff01e2287f2b4',
        license: 'CC-BY-4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
        changes: 'Optimizado para web (compresión Draco y texturas WebP a 1024 px) e integrado con gltfjsx.',
      },
      {
        title: 'Sea Keep "Lonely Watcher"',
        file: 'isla-redes.glb',
        author: 'Artjoms Horosilovs',
        authorUrl: 'https://sketchfab.com/Artjoms_Horosilovs',
        sourceLabel: 'Sketchfab - Sea Keep "Lonely Watcher"',
        sourceUrl: 'https://sketchfab.com/3d-models/sea-keep-lonely-watcher-09a15a0c14cb4accaf060a92bc70413d',
        license: 'CC-BY-NC-SA-4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
        changes: 'Mallas separadas en Blender y optimizado para web (compresión Draco y texturas WebP a 1024 px). Esta versión modificada se comparte bajo la misma licencia.',
      },
      {
        title: 'Portal Vortex',
        file: 'portal-salida.glb',
        author: 'ayan13158',
        authorUrl: 'https://sketchfab.com/ayan13158',
        sourceLabel: 'Sketchfab - Portal Vortex',
        sourceUrl: 'https://sketchfab.com/3d-models/portal-vortex-d35db0fd78ef46caafc0e000e3b413ad',
        license: 'CC-BY-4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
        changes: 'Modelado de base escalonada circular en Blender, ajuste de materiales y tonalidad del arco exterior para integrarlo con la paleta del entorno, optimización de geometría y texturas para web mediante @gltf-transform/cli@4 optimize (compresión Draco y texturas WebP a 1024 px) e integración en React Three Fiber con gltfjsx.',
      },
      {
        title: 'Vórtice',
        file: 'vortice.glb',
        author: 'Camilo Andrés Muñoz Muñoz',
        authorUrl: '',
        sourceLabel: 'Creación propia (modelado y texturizado en Blender)',
        sourceUrl: '',
        license: 'Todos los derechos reservados',
        licenseUrl: '',
        changes: 'Modelado 3D, mapeo UV, texturizado procedural/PBR y animación desarrollados desde cero en Blender, optimizado para web mediante @gltf-transform/cli e integrado con gltfjsx.',
      },
      {
        title: 'Fluffy Cloud',
        file: 'nubes-vortice.glb',
        author: 'Loïc Norgeot',
        authorUrl: 'https://sketchfab.com/norgeotloic',
        sourceLabel: 'Fluffy Cloud',
        sourceUrl: 'https://sketchfab.com/3d-models/fluffy-cloud-2c887a28840f47cfae6b5dee0d11b842',
        license: 'CC-BY-4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
        changes: 'Reestructuración y dispersión de la malla en Blender para formar un anillo circular alrededor del vórtice (reduciendo planos superpuestos para mejorar el rendimiento), optimización de geometría y texturas para web mediante @gltf-transform/cli@4 optimize (compresión Draco y texturas WebP a 1024 px) e integración en React Three Fiber con gltfjsx.',
      },
    ],
  },
  {
    group: 'Tipografías',
    items: [
      {
        title: 'Pirata One',
        file: 'PirataOne-Regular.ttf',
        author: 'Tart Workshop (diseñador: Rodrigo Fuenzalida)',
        authorUrl: '',
        sourceLabel: 'Google Fonts - Pirata One',
        sourceUrl: 'https://fonts.google.com/specimen/Pirata+One',
        license: 'SIL Open Font License 1.1 (SIL OFL)',
        licenseUrl: 'https://openfontlicense.org',
        changes: '',
      },
    ],
  },
  {
    group: 'Imágenes e íconos',
    items: [
      {
        title: 'Rosa de los vientos',
        file: 'rosaDeLosVientos.webp',
        author: 'Diseño del equipo asistido por IA (Google Gemini)',
        authorUrl: '',
        sourceLabel: 'Referencia visual: Vintage Nautical Wind Rose (Pngtree)',
        sourceUrl: 'https://pngtree.com/freepng/vintage-nautical-wind-rose-compass-with-sea-monster-and-pocket-watch-vector-for-adventure-map-design_24105489.html',
        license: 'Uso libre para el proyecto (obra original generada mediante prompt)',
        licenseUrl: '',
        changes: 'Optimizada con Squoosh.app (formato WebP).',
      },
      {
        title: 'Cursor de estrella náutica',
        file: 'cursor-estrella.png',
        author: 'Diseño propio asistido por IA (Google Gemini)',
        authorUrl: '',
        sourceLabel: 'Referencia visual: Pinterest - Rosa náutica / Estrella de compás',
        sourceUrl: 'https://mx.pinterest.com/pin/682365781073785635/',
        license: 'Uso libre para el proyecto (obra original generada mediante prompt)',
        licenseUrl: '',
        changes: 'Exportado a PNG de 32×32 px con fondo transparente.',
      },
    ],
  },
]
