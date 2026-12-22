// Rutas de autenticacion: define los endpoints HTTP y conecta validaciones,
// limitadores y middlewares con las funciones del controlador auth. siuu
import { Router } from 'express';
import { body } from 'express-validator';
import { rateLimit } from 'express-rate-limit';
import {
    loginUsuario,
    loginGoogle,
    obtenerSesionActual,
} from './controllers/auth.controller.js';
import { validarCampos } from '../middlewares/validar-campos.js';
import { validarJWT } from '../middlewares/validar-jwt.js';

const router = Router();

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        ok: false,
        msg: 'Demasiados intentos. Inténtalo más tarde.',
    },
});


router.post(
    '/login',
    loginLimiter,
    [
        body('email').isEmail().withMessage('Email inválido'),
        body('password').isString().isLength({ min: 1, max: 200 }),
        validarCampos,
    ],
    loginUsuario
);

router.post(
    '/google',
    loginLimiter,
    [
        body('idToken').isString().notEmpty().withMessage('El token de Google es obligatorio'),
        validarCampos,
    ],
    loginGoogle
);

router.get('/me', validarJWT, obtenerSesionActual);

export default router;