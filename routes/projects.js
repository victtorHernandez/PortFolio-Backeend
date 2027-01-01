import { Router } from 'express';
import { validarJWT, validarJWTOptional } from '../middlewares/validar-jwt.js';
import { uploadProjectMedia } from '../middlewares/validar-foto.js';
import {
    listarProyectosPublicos,
    listarProyectosAdmin,
    obtenerProyectoPorParametro,
    crearProyecto,
    actualizarProyecto,
    eliminarProyecto,
} from '../controllers/projects.js';

const router = Router();

//Rutas publicas
router.get('/', listarProyectosPublicos);

//Ruta privada /admin 
router.get('/admin', validarJWT, listarProyectosAdmin);
router.get('/:param', validarJWTOptional, obtenerProyectoPorParametro);

//rutas privadas de gestion
const projectMedia = uploadProjectMedia.fields([
    { name: 'coverImage', maxCount: 1 },
    { name: 'presentationVideo', maxCount: 1 },
    { name: 'demoVideo', maxCount: 1 },
]);

router.post('/', validarJWT, projectMedia, crearProyecto);
router.patch('/:id', validarJWT, projectMedia, actualizarProyecto);
router.delete('/:id', validarJWT, eliminarProyecto);

export default router;