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


const uploadProjectMedia = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 50 * 1024 * 1024,
        files: 3,
    },
    fileFilter: (_req, file, cb) => {
        if (file.fieldname === 'coverImage') {
            if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype)) {
                const error = new Error('La portada debe ser JPEG, PNG, WebP o GIF');
                error.status = 400;
                return cb(error);
            }
        } else if (file.fieldname === 'presentationVideo') {
            if (!['image/gif', 'video/mp4', 'video/webm', 'video/quicktime'].includes(file.mimetype)) {
                const error = new Error('El video de presentacion debe ser GIF, MP4, WebM o MOV');
                error.status = 400;
                return cb(error);
            }
        } else if (file.fieldname === 'demoVideo') {
            if (!['image/gif', 'video/mp4', 'video/webm', 'video/quicktime'].includes(file.mimetype)) {
                const error = new Error('El video de demo debe ser GIF, MP4, WebM o MOV');
                error.status = 400;
                return cb(error);
            }
        }
        return cb(null, true);
    },
});

export { upload, uploadProjectMedia };