import { Router } from 'express';
import { validarJWT } from '../middlewares/validar-jwt.js';
import { upload } from '../middlewares/validar-foto.js';
import { uploadPdf } from '../middlewares/validar-pdf.js';
import { obtenerPerfil, actualizarPerfil, actualizarResume } from '../controllers/profile.js';

const router = Router();

//Ruta publica para la vista del portafolio
router.get('/', obtenerPerfil);

//Ruta privada para administrar perfil y subir/reeemplazar avatar
router.put('/', validarJWT, upload.single('avatar'), actualizarPerfil);
router.put('/resume', validarJWT, uploadPdf.single('resume'), actualizarResume);

export default router;

