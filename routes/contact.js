import { Router } from 'express';
import { body } from 'express-validator';
import { rateLimit } from 'express-rate-limit';
import { enviarMensajeContacto } from '../controllers/contact.js';
import { validarCampos } from '../middlewares/validar-campos.js';

// Crea el router encargado de recibir los mensajes enviados desde el formulario de contacto.
const router = Router();

// Limita los intentos de envío para evitar mensajes repetidos o abuso del endpoint.
const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        ok: false,
        msg: 'Has enviado muchos mensajes seguidos. Inténtalo de nuevo.',
    },
});

// Recibe, valida y procesa los datos del formulario de contacto.
router.post(
    '/',
    contactLimiter,
    [
        body('name').isString().trim().isLength({ min: 2, max: 100 }).withMessage('El nombre es obligatorio'),
        body('email').isEmail().withMessage('Ingresa un correo electrónico válido'),
        body('message').isString().trim().isLength({ min: 10, max: 2000 }).withMessage('El mensaje debe tener al menos 10 caracteres'),
        validarCampos,
    ],
    enviarMensajeContacto
);

export default router;
