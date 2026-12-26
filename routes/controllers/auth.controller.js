// Controlador de autenticacion: contiene la logica de login tradicional,
// autenticacion con Google y consulta de la sesion actual del usuario.
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import prisma from '../../database/prisma.js';
import { generarJWT } from '../../helpers/jwt.js';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const loginUsuario = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                ok: false,
                msg: 'El email y la contraseña son requeridos',
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const usuario = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        });

        const passwordValido = usuario?.password
            ? await bcrypt.compare(password, usuario.password)
            : false;

        if (!usuario || !passwordValido) {
            return res.status(401).json({
                ok: false,
                msg: 'Email o contraseña incorrectos',
            });
        }

        const token = await generarJWT(usuario.id);

        return res.json({
            ok: true,
            user: {
                uid: usuario.id,
                email: usuario.email,
            },
            token,
        });
    } catch (error) {
        return next(error);
    }
};

//POST /api/auth/google

const loginGoogle = async (req, res, next) => {
    try {
        const { idToken } = req.body;

        if (!process.env.GOOGLE_CLIENT_ID) {
            return res.status(500).json({
                ok: false,
                msg: 'Google OAuth no está configurado en el servidor',
            });
        }

        const ticket = await googleClient.verifyIdToken({
            idToken,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();
        if (!payload || !payload.email || payload.email_verified !== true) {
            return res.status(401).json({
                ok: false,
                msg: 'Token de Google no válido o correo no verificado',
            });
        }

        const googleEmail = payload.email.trim().toLowerCase();
        const ownerEmail = String(process.env.OWNER_EMAIL || '').trim().toLowerCase();

        if (googleEmail !== ownerEmail) {
            return res.status(403).json({
                ok: false,
                msg: 'Acceso denegado: el correo no corresponde al propietario',
            });
        }

        let usuario = await prisma.user.findUnique({
            where: { email: ownerEmail },
        });

        if (!usuario) {
            return res.status(404).json({
                ok: false, 
                msg: 'Propietario no inicializado en la base de datos',
            });
        }

        if (!usuario.googleId) {
            usuario = await prisma.user.update({
                where: { id: usuario.id },
                data: { googleId: payload.sub },
            });
        }

        const token = await generarJWT(usuario.id);

        return res.json({
            ok: true,
            user: {
                uid: usuario.id,
                email: usuario.email,
            },
            token,
        });
    } catch (error) {
        if (
            error?.message?.includes('Token') ||
            error?.message?.includes('token') ||
            error?.message?.includes('Wrong number of segments') ||
            error?.message?.includes('Invalid credentials')
        ) {
            return res.status(401).json({ ok: false, msg: 'Token de Google no válido' });
        }
        return next(error);
    }
};


// GET /api/auth/me

const obtenerSesionActual = async (req, res, next) => {
    try {
        const usuario = await prisma.user.findUnique({
            where: { id: req.uid },
            select: {
                id: true,
                email: true,
            },
        });

        if (!usuario) {
            return res.status(404).json({
                ok: false,
                msg: 'Usuario no encontrado',
            });
        }

        return res.json({
            ok: true,
            user: {
                uid: usuario.id,
                email: usuario.email,
            },
        });
    } catch (error) {
        return next(error);
    }
};




export { loginUsuario, loginGoogle, obtenerSesionActual };