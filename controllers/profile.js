import prisma from '../database/prisma.js';
import { subirFoto, borrarFoto, subirPdf, borrarPdf } from '../services/cloudinary.js';

const parseJsonField = (value, fallback) => {
    if (value === undefined || value === null) return fallback;
    if (typeof value === 'object') return value;

    try {
        return JSON.parse(value);
    } catch {
        return fallback;
    }
};

const obtenerPerfil = async (_req, res, next) => {
    try {
        const profile = await prisma.profile.findFirst({
            select: {
                id: true,
                fullName: true,
                avatarUrl: true,
                avatarId: true,
                resumeUrl: true,
                resumeId: true,
                headline: true,
                bio: true,
                languages: true,
                contactEmail: true,
                phone: true,
                location: true,
                githubUrl: true,
                linkedinUrl: true,
                updatedAt: true,
            },
        });

        if (!profile) {
            return res.status(404).json({
                ok: false,
                msg: 'Perfil no encontrado. Ejecuta el seed inicial',
            });
        }

        return res.json({
            ok: true,
            profile,
        });
    } catch (error) {
        return next(error);
    }
};

const actualizarPerfil = async (req, res, next) => {
    let nuevaFoto = null;

    try {
        const profileActual = await prisma.profile.findFirst();
        if (!profileActual) {
            return res.status(404).json({
                ok: false,
                msg: 'Perfil no encontrado',
            });
        }

        const {
            fullName,
            headline,
            bio,
            languages,
            contactEmail,
            phone,
            location,
            githubUrl,
            linkedinUrl,
        } = req.body;

        const fotoAnteriorId = profileActual.avatarId;
        if (req.file) {
            nuevaFoto = await subirFoto(req.file.buffer, 'portfolio/profile');
        }

        const dataToUpdate = {
            fullName: fullName !== undefined ? String(fullName).trim() : profileActual.fullName,
            headline: parseJsonField(headline, profileActual.headline),
            bio: parseJsonField(bio, profileActual.bio),
            languages: parseJsonField(languages, profileActual.languages),
            contactEmail: contactEmail !== undefined
                ? String(contactEmail).trim().toLowerCase()
                : profileActual.contactEmail,
            phone: phone !== undefined ? String(phone).trim() || null : profileActual.phone,
            location: location !== undefined
                ? String(location).trim() || null
                : profileActual.location,
            githubUrl: githubUrl !== undefined
                ? String(githubUrl).trim() || null
                : profileActual.githubUrl,
            linkedinUrl: linkedinUrl !== undefined
                ? String(linkedinUrl).trim() || null
                : profileActual.linkedinUrl,
        };

        if (nuevaFoto) {
            dataToUpdate.avatarUrl = nuevaFoto.secure_url;
            dataToUpdate.avatarId = nuevaFoto.public_id;
        }

        const perfilActualizado = await prisma.profile.update({
            where: { id: profileActual.id },
            data: dataToUpdate,
            select: {
                id: true,
                fullName: true,
                avatarUrl: true,
                avatarId: true,
                resumeUrl: true,
                resumeId: true,
                headline: true,
                bio: true,
                languages: true,
                contactEmail: true,
                phone: true,
                location: true,
                githubUrl: true,
                linkedinUrl: true,
                updatedAt: true,
            },
        });

        if (nuevaFoto && fotoAnteriorId && fotoAnteriorId !== nuevaFoto.public_id) {
            try {
                await borrarFoto(fotoAnteriorId);
            } catch (cleanupError) {
                console.error('No se pudo borrar el avatar anterior de Cloudinary:', cleanupError);
            }
        }

        return res.json({
            ok: true,
            profile: perfilActualizado,
        });
    } catch (error) {
        if (nuevaFoto?.public_id) {
            try {
                await borrarFoto(nuevaFoto.public_id);
            } catch (cleanupError) {
                console.error('No se pudo limpiar la nueva foto tras un error:', cleanupError);
            }
        }
        return next(error);
    }
};

const actualizarResume = async (req, res, next) => {
    let nuevoPdf = null;

    try {
        if (!req.file) {
            return res.status(400).json({
                ok: false,
                msg: 'Debes adjuntar un archivo PDF',
            });
        }

        const perfilActual = await prisma.profile.findFirst();
        if (!perfilActual) {
            return res.status(404).json({
                ok: false,
                msg: 'Perfil no encontrado',
            });
        }

        nuevoPdf = await subirPdf(req.file.buffer, 'portfolio/resume');
        const anteriorId = perfilActual.resumeId;

        const profile = await prisma.profile.update({
            where: { id: perfilActual.id },
            data: {
                resumeUrl: nuevoPdf.secure_url,
                resumeId: nuevoPdf.public_id,
            },
            select: {
                id: true,
                fullName: true,
                avatarUrl: true,
                avatarId: true,
                resumeUrl: true,
                resumeId: true,
                headline: true,
                bio: true,
                languages: true,
                contactEmail: true,
                phone: true,
                location: true,
                githubUrl: true,
                linkedinUrl: true,
                updatedAt: true,
            },
        });

        if (anteriorId && anteriorId !== nuevoPdf.public_id) {
            try {
                await borrarPdf(anteriorId);
            } catch (cleanupError) {
                console.error('No se pudo borrar el PDF anterior:', cleanupError);
            }
        }

        return res.json({ ok: true, profile });
    } catch (error) {
        if (nuevoPdf?.public_id) {
            try {
                await borrarPdf(nuevoPdf.public_id);
            } catch (cleanupError) {
                console.error('Error limpiando el PDF tras el fallo:', cleanupError);
            }
        }
        return next(error);
    }
};

export { obtenerPerfil, actualizarPerfil, actualizarResume };
