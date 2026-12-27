import multer from 'multer';

const uploadPdf = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
    },
    fileFilter: (_req, file, callback) => {
        if (file.mimetype !== 'application/pdf') {
            const error = new Error('Solo se permiten archivos PDF');
            error.status = 400;
            return callback(error);
        }
        return callback(null, true);
    },
});

export { uploadPdf };

