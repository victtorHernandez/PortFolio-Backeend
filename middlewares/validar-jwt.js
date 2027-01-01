import jwt from 'jsonwebtoken';

const validarJWT = (req, res, next) => {
    const token = req.header('x-token');

    if (!token) {
        return res.status(401).json({ ok: false, msg: 'Autenticación requerida' });
    }

    try {
        const payload = jwt.verify(token, process.env.SECRET_JWT_SEED);
        if (
            typeof payload !== 'object' ||
            payload === null ||
            Array.isArray(payload) ||
            payload.uid === undefined
        ) {
            return res.status(401).json({ ok: false, msg: 'Token no válido o vencido' });
        }

        req.uid = payload.uid;
    } catch (error) {
        return res.status(401).json({ ok: false, msg: 'Token no válido o vencido' });
    }

    next();
};

const validarJWTOptional = (req, _res, next) => {
    const token = req.header('x-token');
    if (!token) return next();

    try {
        const payload = jwt.verify(token, process.env.SECRET_JWT_SEED);
        if (
            typeof payload === 'object' &&
            payload !== null &&
            !Array.isArray(payload) &&
            payload.uid !== undefined
        ) {
            req.uid = payload.uid;
        }
    } catch {
        // Una autenticación opcional no debe impedir una consulta pública.
    }

    next();
};

export { validarJWT, validarJWTOptional };