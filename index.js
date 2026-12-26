import "dotenv/config";
import cors from "cors";
import express from "express";
import multer from "multer";

const requiredEnvironmentVariables = [
    "DATABASE_URL",
    "SECRET_JWT_SEED",
    "OWNER_EMAIL",
    "GOOGLE_CLIENT_ID"
];


const missingEnvironmentVariables = requiredEnvironmentVariables.filter(
    (name) => !process.env[name]?.trim()
);

if (missingEnvironmentVariables.length > 0) {
    throw new Error(
        `Missing required environment variables: ${missingEnvironmentVariables.join(", ")}`
    );
}


const { default: prisma } = await import("./database/prisma.js");
const { default: authRoutes } = await import("./routes/auth.routes.js");
const { default: profileRoutes } = await import("./routes/profile.js");
const { default: projectsRoutes } = await import("./routes/projects.js");
const { default: contactRoutes } = await import("./routes/contact.js");

const app = express();

app.set("trust proxy", 1);

app.use(
    cors({
        origin: (origin, callback) => {
            const allowedOrigins = new Set([
                "http://localhost:5173",
                "https://portafoliovictorh.vercel.app",
            ]);

            if (!origin || allowedOrigins.has(origin)) {
                callback(null, true);
                return;
            }

            callback(null, false);
        },
        methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization", "x-token"],
        optionsSuccessStatus: 204,
    })
);
app.use(express.json({ limit: "100kb" }));

app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/projects", projectsRoutes);
app.use("/api/contact", contactRoutes);

app.use("/api", (_req, res) => {
    return res.status(404).json({
        ok: false,
        msg: "Endpoint no encontrado",
    });
});

app.use((error, _req, res, next) => {
    console.error(error);

    if (res.headersSent) {
        return next(error);
    }

    if (error?.code === "LIMIT_FILE_SIZE" || error?.status === 413) {
        return res.status(413).json({
            ok: false,
            msg: "Solicitud demasiado grande",
        });
    }

    if (error instanceof multer.MulterError || error?.status === 400) {
        return res.status(400).json({
            ok: false,
            msg: "Solicitud no válida",
        });
    }

    return res.status(500).json({
        ok: false,
        msg: "Error interno del servidor",
    });
});

const startServer = async () => {
    await prisma.$connect();

    const port = process.env.PORT || 4001;
    app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
    });
};

startServer().catch((error) => {
    console.error("Failed to start server:", error);
    process.exitCode = 1;
});
