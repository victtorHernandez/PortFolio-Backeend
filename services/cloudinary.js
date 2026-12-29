import { v2 as cloudinary } from 'cloudinary';



cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
});

const missingCloudinaryVariables = () =>
    ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'].filter(
        (name) => !process.env[name]?.trim()
    );

const subirFoto = (buffer, folder = 'portfolio/profile') => {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        return Promise.reject(new Error('El archivo enviado no es válido'));
    }

    if (typeof folder !== 'string' || !folder.trim()) {
        return Promise.reject(new Error('La carpeta de Cloudinary no es válida'));
    }

    const missingVariables = missingCloudinaryVariables();
    if (missingVariables.length > 0) {
        return Promise.reject(
            new Error(`Missing required environment variables: ${missingVariables.join(', ')}`)
        );
    }

    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: folder.trim(),
                resource_type: 'image',
                allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
                transformation: [{ width: 800, height: 800, crop: 'limit' }],
            },
            (error, result) => {
                if (error) {
                    return reject(error);
                }
                if (!result) {
                    return reject(new Error('Cloudinary no devolvió ningún resultado'));
                }
                return resolve(result);
            }
        );

        stream.on('error', reject);
        stream.end(buffer);
    });
};

const borrarFoto = (publicId) => {
    if (typeof publicId !== 'string' || !publicId.trim()) {
        return Promise.resolve();
    }

    const missingVariables = missingCloudinaryVariables();
    if (missingVariables.length > 0) {
        return Promise.reject(
            new Error(`Missing required environment variables: ${missingVariables.join(', ')}`)
        );
    }

    return cloudinary.uploader.destroy(publicId.trim(), {
        resource_type: 'image',
        invalidate: true,
    });
};

const subirPdf = (buffer, folder = 'portfolio/resume') => {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        return Promise.reject(new Error('El archivo enviado no es válido'));
    }

    if (typeof folder !== 'string' || !folder.trim()) {
        return Promise.reject(new Error('La carpeta de Cloudinary no es válida'));
    }

    const missingVariables = missingCloudinaryVariables();
    if (missingVariables.length > 0) {
        return Promise.reject(
            new Error(`Missing required environment variables: ${missingVariables.join(', ')}`)
        );
    }

    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: folder.trim(),
                resource_type: 'image',
                public_id: `cv-${Date.now()}`,
                allowed_formats: ['pdf'],
                format: 'pdf',
            },
            (error, result) => {
                if (error) {
                    return reject(error);
                }
                if (!result) {
                    return reject(new Error('Cloudinary no devolvió ningún resultado'));
                }
                return resolve(result);
            }
        );

        stream.on('error', reject);
        stream.end(buffer);
    });
};

const borrarPdf = (publicId) => {
    if (typeof publicId !== 'string' || !publicId.trim()) {
        return Promise.resolve();
    }

    const missingVariables = missingCloudinaryVariables();
    if (missingVariables.length > 0) {
        return Promise.reject(
            new Error(`Missing required environment variables: ${missingVariables.join(', ')}`)
        );
    }

    return cloudinary.uploader.destroy(publicId.trim(), {
        resource_type: 'image',
        invalidate: true,
    }).then((result) => {
        if (result?.result !== 'not found') {
            return result;
        }

        return cloudinary.uploader.destroy(publicId.trim(), {
            resource_type: 'raw',
            invalidate: true,
        });
    });
};


const subirVideo = (buffer, folder = 'portfolio/projects/videos') => {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        return Promise.reject(new Error('El archivo enviado no es válido'));
    }

    if (typeof folder !== 'string' || !folder.trim()) {
        return Promise.reject(new Error('La carpeta de Cloudinary no es válida'));
    }

    const missingVariables = missingCloudinaryVariables();
    if (missingVariables.length > 0) {
        return Promise.reject(
            new Error(`Missing required environment variables: ${missingVariables.join(', ')}`)
        );
    }

    const isGif = buffer.length >= 6 &&
        buffer.subarray(0, 6).toString('ascii') === 'GIF87a' ||
        buffer.length >= 6 &&
        buffer.subarray(0, 6).toString('ascii') === 'GIF89a';

    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: folder.trim(),
                resource_type: isGif ? 'image' : 'video',
                ...(isGif ? { allowed_formats: ['gif'] } : {}),
            },
            (error, result) => {
                if (error) {
                    return reject(error);
                }
                if (!result) {
                    return reject(new Error('Cloudinary no devolvió ningún resultado'));
                }
                return resolve(result);
            }
        );

        stream.on('error', reject);
        stream.end(buffer);
    });
};

const borrarVideo = (publicId) => {
    if (typeof publicId !== 'string' || !publicId.trim()) {
        return Promise.resolve();
    }

    const missingVariables = missingCloudinaryVariables();
    if (missingVariables.length > 0) {
        return Promise.reject(
            new Error(`Missing required environment variables: ${missingVariables.join(', ')}`)
        );
    }

    return cloudinary.uploader.destroy(publicId.trim(), {
        resource_type: 'video',
        invalidate: true,
    }).then((result) => {
        if (result?.result !== 'not found') {
            return result;
        }

        return cloudinary.uploader.destroy(publicId.trim(), {
            resource_type: 'image',
            invalidate: true,
        });
    });
};

export {
    subirFoto,
    borrarFoto,
    subirPdf,
    borrarPdf,
    subirVideo,
    borrarVideo,
};
export default {
    subirFoto,
    borrarFoto,
    subirPdf,
    borrarPdf,
    subirVideo,
    borrarVideo,
};
