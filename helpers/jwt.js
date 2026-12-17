import jwt from 'jsonwebtoken';

const generarJWT = (uid) => {
    return new Promise((resolve, reject) => {
        const secret = process.env.SECRET_JWT_SEED;
        if (!secret) {
            return reject(new Error('SECRET_JWT_SEED no está configurado'));
        }

        const payload = { uid };

        jwt.sign(
            payload,
            secret,
            { expiresIn: process.env.JWT_EXPIRES_IN || '2h' },
            (err, token) => {
                if (err) {
                    return reject(err);
                }

                resolve(token);
            }
        );
    });
};

export { generarJWT };

