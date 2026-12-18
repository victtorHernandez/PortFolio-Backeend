import { Router } from 'express';
import { validarJWT } from '../middlewares/validar-jwt.js';
import { upload } from '../middlewares/validar-foto.js';
import {
    listarProyectosPublicos,
    listarProyectosAdmin,
    obtenerProyectoPorSlug,
    crearProyecto,
    actualizarProyecto,
    eliminarProyecto,
} from '../controllers/projects.js';

const router = Router();

//Rutas publicas
router.get('/', listarProyectosPublicos);

//Ruta privada /admin 
router.get('/admin', validarJWT, listarProyectosAdmin);
router.get('/:slug', obtenerProyectoPorSlug);

//rutas privadas de gestion
router.post('/', validarJWT, upload.single('coverImage'), crearProyecto);
router.patch('/:id', validarJWT, upload.single('coverImage'), actualizarProyecto);
router.delete('/:id', validarJWT, eliminarProyecto);

export default router;