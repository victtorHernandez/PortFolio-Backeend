# Portafolio Web Administrable (CMS Full-Stack)

Portafolio personal dinámico con panel de administración privado (CMS) para gestionar perfil, currículum en PDF, proyectos, estados de desarrollo, descripciones multi-idioma y videos de demostración.

**Demo en vivo:** [https://portafoliovictorh.vercel.app/](https://portafoliovictorh.vercel.app/)

---

## Características principales

### Vista Pública
- **Diseño Mobile First y Tema Dinámico:** Soporte para modo claro y oscuro persistente en `localStorage`, respetando la preferencia del sistema operativo, con animación de transición entre sol y luna.
- **Multi-idioma (`ES` / `EN`):** Contenido de perfil y proyectos administrable en varios idiomas mediante campos `Json` en PostgreSQL y selector personalizado (`CustomDropdown`).
- **Tech Stack Dinámico e Interactivo:** Los logos de tecnologías en el Hero se construyen y categorizan automáticamente (*Frontend*, *Backend*, *Bases de datos*, *Herramientas*) a partir de las `skills` de los proyectos. Hacer clic en cualquier logo filtra la galería, hace scroll suave hacia los proyectos y dispara una animación de aparición.
- **Galería de Proyectos con Vista Previa:**
  - Filtro por skill (dropdown custom, sin `<select>` nativo) y búsqueda en tiempo real.
  - Animaciones progresivas al hacer scroll (`IntersectionObserver`) respetando `prefers-reduced-motion`.
  - Insignias de estado (`Desplegado` / `En desarrollo`).
  - Descripción corta en la tarjeta y **vista previa de video al hacer hover** (optimizada con Cloudinary `f_auto,q_auto,vc_auto,so_0,du_6`).
- **Detalle de Proyecto (`/project/:slug`):** Portada en alta resolución, descripción extensa, skills, enlaces a Demo y Repositorio, y reproductor de video completo.
- **Currículum en PDF:** Descarga directa del CV actualizado desde el panel de administración.
- **Formulario de Contacto:** Envío real de correos mediante **Resend** con validación en cliente y servidor, protección anti-spam (*rate limiting*) y notificaciones toast.

### Panel de Administración (`/admin`)
- **Acceso de propietario único (sin registro público):**
  - Login local con credenciales cifradas (`bcryptjs`) y protección contra fuerza bruta (`express-rate-limit`).
  - Login con **Google OAuth 2.0** validando `idToken` en el servidor y restringido exclusivamente al `OWNER_EMAIL` (`403 Forbidden` para cualquier otro correo).
  - Sesión persistente mediante JWT en el header `x-token` y restauración automática con `GET /api/auth/me`.
- **Gestión de Perfil (`/admin`):** Edición de datos por idioma, reemplazo seguro de foto de perfil y subida/actualización de CV en PDF.
- **CRUD Visual de Proyectos (`/admin/projects`):** Crear, editar, alternar entre *Publicado* / *Borrador*, cambiar estado (*En desarrollo* / *Desplegado*), subir portada y video demo a Cloudinary, y eliminar con modal de confirmación personalizado (sin `alert()` ni `confirm()` nativos).

---

## Stack Tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite, Redux Toolkit, Axios, React Router, `react-hot-toast`, ESLint |
| **Backend** | Node.js, Express, PostgreSQL, Prisma ORM, `bcryptjs`, JWT, `express-validator`, `express-rate-limit`, Multer |
| **Servicios Externos** | Cloudinary (imágenes, videos y PDF), Resend (correos transaccionales), Google OAuth 2.0 |
| **Despliegue** | Frontend en **Vercel** · Backend y PostgreSQL en **Railway** |

---

## Estructura del Proyecto

```text
├── backend/
│   ├── controllers/       # Lógica de auth, profile, projects y contact
│   ├── middlewares/       # validarJWT, validarCampos, Multer (imágenes, PDF, video)
│   ├── prisma/            # schema.prisma, migraciones y seed.ts idempotente
│   ├── routes/            # Definición de endpoints REST (/api/*)
│   ├── services/          # Integración con Cloudinary y Resend
│   └── index.js           # Configuración de Express, CORS y puerto dinámico
└── frontend/
    ├── src/
    │   ├── api/           # Instancia de Axios con interceptor para x-token
    │   ├── components/    # CustomDropdown, ProjectCard, ThemeToggle, ContactForm, ProtectedRoute
    │   ├── config/        # techStack.ts (catálogo dinámico, alias y palabras clave)
    │   ├── helpers/       # optimizeCloudinary.ts
    │   ├── hooks/         # useAuthStore, useScrollReveal, useTheme
    │   ├── pages/         # HomePage, ProjectDetailPage, LoginPage, AdminProfilePage, AdminProjectsPage
    │   ├── router/        # AppRouter con rutas públicas y protegidas
    │   ├── store/         # Redux Toolkit (authSlice y thunks)
    │   └── types/         # Interfaces de TypeScript
    └── vercel.json        # Rewrites para SPA con React Router
```

---

## Endpoints Principales

### Públicos
- `GET /api/profile` — Obtiene la información pública del perfil y la URL del CV.
- `GET /api/profile/resume/download` — Entrega/descarga pública del PDF.
- `GET /api/projects` — Lista proyectos publicados (soporta filtros `?skill=` y `?q=`).
- `GET /api/projects/:slug` — Obtiene el detalle de un proyecto publicado.
- `POST /api/contact` — Envía un mensaje de contacto vía Resend (con rate limiting).

### Autenticación
- `POST /api/auth/login` — Inicio de sesión local (devuelve JWT).
- `POST /api/auth/google` — Inicio de sesión con Google OAuth 2.0 (solo `OWNER_EMAIL`).
- `GET /api/auth/me` — Valida el token `x-token` y devuelve la sesión actual.

### Privados (requieren header `x-token`)
- `PUT /api/profile` — Actualiza textos del perfil y/o reemplaza el avatar en Cloudinary.
- `PUT /api/profile/resume` — Sube o reemplaza el CV en formato PDF.
- `GET /api/projects/admin` — Lista todos los proyectos (publicados y borradores).
- `POST /api/projects` — Crea un proyecto con portada y video demo opcional.
- `PATCH /api/projects/:id` — Actualiza un proyecto y reemplaza sus archivos multimedia de forma segura.
- `DELETE /api/projects/:id` — Elimina un proyecto y limpia sus archivos en Cloudinary.

---

## Instalación y ejecución en local

### 1. Clonar el repositorio
```bash
git clone <url-de-tu-repositorio>
cd <nombre-del-repositorio>
```

### 2. Configurar el Backend
```bash
cd backend
npm install
```
Crea un archivo `.env` basado en `.env.example`:
```env
PORT=4001
DATABASE_URL="postgresql://usuario:password@localhost:5432/portafolio"
JWT_SECRET="tu_clave_secreta"
OWNER_EMAIL="tu.correo@gmail.com"
OWNER_PASSWORD="tu_password_segura"
GOOGLE_CLIENT_ID="tu_google_client_id"
CLOUDINARY_CLOUD_NAME="tu_cloud_name"
CLOUDINARY_API_KEY="tu_api_key"
CLOUDINARY_API_SECRET="tu_api_secret"
RESEND_API_KEY="re_tu_api_key"
CONTACT_FROM_EMAIL="Portafolio <onboarding@resend.dev>"
CONTACT_TO_EMAIL="tu.correo@gmail.com"
FRONTEND_URL="http://localhost:5173"
```
Ejecuta las migraciones, el seed inicial y levanta el servidor:
```bash
npx prisma migrate dev
npx prisma db seed
npm run dev
```

### 3. Configurar el Frontend
```bash
cd ../frontend
npm install
```
Crea un archivo `.env`:
```env
VITE_API_URL="http://localhost:4001/api"
VITE_GOOGLE_CLIENT_ID="tu_google_client_id"
```
Inicia la aplicación en modo desarrollo:
```bash
npm run dev
```

---

## Autor

**Víctor H.** — [Ver portafolio en vivo](https://portafoliovictorh.vercel.app/)