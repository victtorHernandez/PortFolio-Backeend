//Multer intercepta las peticiones. guarda temporalmente imagen en la RAM
//y valida que pese maximo 5mb y valida los formatos tambien antes de que
//pasen al controlador y asi. xd

import multer from 'multer';

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
    },
    fileFilter: (_req, file, callback) =>{
        const allowed = ['image/jpeg', 'image/png', 'image/webp'];
        if (!allowed.includes(file.mimetype)) {
            const error = new Error('Formato permitido: JPEG, PNG o Webp');
            error.status = 400;
            return callback(error);
        }
        return callback(null, true);
    },
});

export { upload };
