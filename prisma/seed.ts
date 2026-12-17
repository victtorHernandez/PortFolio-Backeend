import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
    throw new Error("DATABASE_URL no está definida en el archivo .env");
}

const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
});

async function main() {
    const { OWNER_EMAIL, OWNER_PASSWORD } = process.env;

    if (!OWNER_EMAIL || !OWNER_PASSWORD) {
        throw new Error("Faltan OWNER_EMAIL u OWNER_PASSWORD en el archivo .env");
    }
    if (OWNER_PASSWORD.length < 12) {
        throw new Error("OWNER_PASSWORD debe tener al menos 12 caracteres");
    }

    const email = OWNER_EMAIL.trim().toLowerCase();
    const existingUsers = await prisma.user.findMany({
        take: 2,
        select: { email: true },
    });

    if (existingUsers.length > 1) {
        throw new Error("Ya existen varios usuarios en la base de datos");
    }
    if (existingUsers.length === 1) {
        if (existingUsers[0].email.toLowerCase() !== email) {
            throw new Error("Ya existe otro usuario distinto en la base de datos");
        }
        console.log("El usuario propietario ya existe");
    } else {
        const hashedPassword = await bcrypt.hash(OWNER_PASSWORD, 12);

        await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
            },
        });
        console.log(`Usuario propietario creado: ${email}`);
    }

    const existingProfile = await prisma.profile.findFirst();

    if (!existingProfile) {
        await prisma.profile.create({
            data: {
                fullName: "Victor Manuel Hernandez Ortiz",
                headline: {
                    es: "Desarrollador Web UI y Frontend",
                    en: "Web UI and Frontend Developer",
                },
                bio: {
                    es: "Apasionado por crear interfaces web limpias, responsivas y centradas en el usuario.",
                    en: "Passionate about building clean, responsive, user-centered web interfaces.",
                },
                languages: ["es", "en"],
                contactEmail: email,
                location: "Cali, Colombia",
                linkedinUrl: "https://linkedin.com/in/victorHernandez",
            },
        });
        console.log("Perfil inicial creado");
    } else {
        console.log("El perfil ya existe");
    }

    const projectCount = await prisma.project.count();

    if (projectCount === 0) {
        await prisma.project.createMany({
            data: [
                {
                    slug: "ecommerce-ui-moderno",
                    title: { es: "E-commerce UI moderno", en: "Modern UI E-commerce" },
                    description: {
                        es: "Tienda online responsiva con carrito interactivo y filtros dinámicos.",
                        en: "Responsive online store with an interactive cart and dynamic filters.",
                    },
                    coverImageUrl: "https://placehold.co/800x500/1e293b/ffffff?text=Proyecto+1",
                    coverImageId: "seed_project_1",
                    skills: ["React", "CSS3", "JavaScript"],
                    demoUrl: "https://ejemplo.com",
                    repoUrl: "https://github.com/ejemplo/proyecto1",
                    published: true,
                },
                {
                    slug: "dashboard-analiticas",
                    title: { es: "Dashboard de analíticas", en: "Analytics Dashboard" },
                    description: {
                        es: "Panel de control con visualización de métricas en tiempo real y modo oscuro.",
                        en: "Dashboard with real-time metrics visualization and dark mode.",
                    },
                    coverImageUrl: "https://placehold.co/800x500/0f172a/ffffff?text=Proyecto+2",
                    coverImageId: "seed_project_2",
                    skills: ["React", "Node.js", "PostgreSQL"],
                    demoUrl: "https://ejemplo.com",
                    repoUrl: "https://github.com/ejemplo/proyecto-2",
                    published: true,
                },
                {
                    slug: "app-gestion-tareas",
                    title: { es: "Gestor de tareas Kanban", en: "Kanban Task Manager" },
                    description: {
                        es: "Aplicación web para organizar flujos de trabajo con arrastrar y soltar.",
                        en: "Web application to organize workflows with drag and drop.",
                    },
                    coverImageUrl: "https://placehold.co/800x500/334155/ffffff?text=Proyecto+3",
                    coverImageId: "seed_project_3",
                    skills: ["HTML5", "CSS3", "JavaScript"],
                    demoUrl: "https://ejemplo.com",
                    repoUrl: "https://github.com/ejemplo/proyecto-3",
                    published: true,
                },
                {
                    slug: "api-rest-portafolio",
                    title: { es: "API REST y CMS personal", en: "REST API and Personal CMS" },
                    description: {
                        es: "Backend seguro con autenticación JWT, Prisma ORM y subida de imágenes.",
                        en: "Secure backend with JWT authentication, Prisma ORM, and image uploads.",
                    },
                    coverImageUrl: "https://placehold.co/800x500/1e1b4b/ffffff?text=Proyecto+4",
                    coverImageId: "seed_project_4",
                    skills: ["Node.js", "Express", "Prisma"],
                    repoUrl: "https://github.com/ejemplo/proyecto-4",
                    published: false,
                },
            ],
        });
        console.log("Se crearon 4 proyectos de ejemplo");
    } else {
        console.log("Ya existen proyectos en la base de datos");
    }
}

main()
    .catch((error) => {
        console.error("Falló la carga de datos iniciales:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });