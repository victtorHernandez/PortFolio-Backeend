import prisma from '../database/prisma.js';
import {
    subirFoto,
    borrarFoto,
    subirVideo,
    borrarVideo,
} from '../services/cloudinary.js';

const parseJsonField = (value, fallback) =>{
    if(value == undefined || value === null) return fallback

    if(typeof value === 'object') return value;
    try{
        return JSON.parse(value);
    }catch{
        return fallback;
    }
};

// Normaliza textos opcionales: los elimina si quedan vacios y conserva el valor anterior al actualizar.
const normalizeNullableText = (value, fallback = null) => {
    if (value === undefined) return fallback;
    return String(value).trim() || null;
};

// Convierte valores recibidos como texto a booleanos y conserva el valor predeterminado si no fueron enviados.
const normalizeBoolean = (value, fallback) => {
    if (value === undefined) return fallback;
    return String(value) === 'true';
};

// Limpia y convierte el slug a minusculas, conservando el actual cuando no llega uno nuevo.
const normalizeSlug = (value, fallback) => {
    if (!value) return fallback;
    return String(value).trim().toLowerCase();
};

const VALID_STATUSES = ['IN_DEVELOPMENT', 'DEPLOYED'];

const normalizeStatus = (value, fallback) => {
    if (value === undefined || value === null || String(value).trim() === '') {
        return fallback;
    }

    const status = String(value).trim().toUpperCase();
    return VALID_STATUSES.includes(status) ? status : null;
};

const serializeProject = (project) => ({
    ...project,
    keywords: Array.isArray(project?.keywords) ? project.keywords : [],
});

const normalizeKeywordsInput = (value, fallback) => {
    if (value === undefined) {
        return { ok: true, value: fallback };
    }

    let parsed = value;
    if (typeof value === 'string') {
        try {
            parsed = JSON.parse(value);
        } catch {
            return { ok: false, msg: 'keywords debe ser un arreglo de strings' };
        }
    }

    if (!Array.isArray(parsed)) {
        return { ok: false, msg: 'keywords debe ser un arreglo de strings' };
    }

    const cleaned = [];
    const seen = new Set();
    for (const item of parsed) {
        if (typeof item !== 'string') {
            return { ok: false, msg: 'keywords debe ser un arreglo de strings' };
        }

        const keyword = item.trim();
        if (!keyword) continue;
        if (keyword.length > 40) {
            return { ok: false, msg: 'Cada palabra clave debe tener máximo 40 caracteres' };
        }

        const duplicateKey = keyword.toLowerCase();
        if (seen.has(duplicateKey)) continue;
        seen.add(duplicateKey);
        cleaned.push(keyword);
        if (cleaned.length > 20) {
            return { ok: false, msg: 'Máximo 20 palabras clave por proyecto' };
        }
    }

    return { ok: true, value: cleaned };
};

//GET /api/projeccts/  PUBLICO, osea, solo publicados, con filtro opcional por skills o busqueda
const listarProyectosPublicos = async (req, res, next) =>{
    try{
        const {skills, q} = req.query;

        const where = {
            published: true,
        };

        if(skills){
            where.skills = {has: String(skills)};
        }

        let projects = await prisma.project.findMany({
            where,
            orderBy: {createdAt: 'desc'},
            select: {
                id: true, 
                slug: true,
                title: true,
                description: true,
                shortDescription: true,
                presentationVideoUrl: true,
                coverImageUrl: true,
                skills: true,
                keywords: true,
                demoUrl: true, 
                repoUrl: true,
                published: true,
                status: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        if(q){
            const search = String(q).toLowerCase().trim();
            projects = projects.filter((p) =>{
                const titleStr = JSON.stringify(p.title || {}).toLowerCase();
                const descStr = JSON.stringify(p.description || {}).toLowerCase();
                return titleStr.includes(search) || descStr.includes(search);
            });
        }

        return res.json({ ok: true, projects: projects.map(serializeProject)});
    }catch(error){
        return next(error);
    }
};



//. 2 GET /api/projects/admin (Privado: todos, incluidos borradores)
const listarProyectosAdmin = async(_req, res, next) =>{
    try{
        const projects = await prisma.project.findMany({
            orderBy: {createdAt: 'desc'},
        });
        return res.json({ok: true, projects: projects.map(serializeProject)});
    }catch(error){
        return next(error);
    }
};


//3 GET /api/projects/:slug (Publico: detalle de un proyecto publicado)

const obtenerProyectoPorParametro = async(req, res, next) =>{
    try{
        const {param} = req.params;

        if(req.uid){
            const adminProject = await prisma.project.findUnique({
                where: {id: param},
            });
            if(adminProject){
                return res.json({ok: true, project: serializeProject(adminProject)});
            }
        }
        
        const project = await prisma.project.findFirst({
            where: {
                slug: param,
                published: true,
            },
            select: {
                id: true, 
                slug: true,
                title: true,
                description: true,
                shortDescription: true,
                demoVideoUrl: true,
                coverImageUrl: true,
                skills: true, 
                keywords: true,
                demoUrl: true, 
                repoUrl: true,
                published: true,
                status: true,
                createdAt: true, 
                updatedAt: true,
            },
        });

        if(!project){
            return res.status(404).json({ok: false, msg: 'Proyecto no encontrado'});
        }

        return res.json({ok: true, project: serializeProject(project)});
    }catch(error){
        return next(error);
    }
};


//POST /api/projects (PRIVADO): crear proyecto con portada en cloudinary

const crearProyecto = async(req, res, next) =>{
    let portadaSubida = null;
    let presentationVideoSubido = null;
    let videoSubido = null;

    try{
        const portada = req.files?.coverImage?.[0];
        const presentationVideo = req.files?.presentationVideo?.[0];
        const demoVideo = req.files?.demoVideo?.[0];

        if(!portada){
            return res.status(400).json({ok: false, msg: 'La imagen de portada es obligatoria'});
        }
        if (portada.size > 5 * 1024 * 1024) {
            return res.status(413).json({ ok: false, msg: 'La portada debe pesar máximo 5 MB' });
        }
        if (presentationVideo && presentationVideo.size > 50 * 1024 * 1024) {
            return res.status(413).json({ ok: false, msg: 'El video de presentacion debe pesar máximo 50 MB' });
        }
        if (demoVideo && demoVideo.size > 50 * 1024 * 1024) {
            return res.status(413).json({ ok: false, msg: 'El video de demo debe pesar máximo 50 MB' });
        }

        const {slug, title, description, shortDescription, skills, keywords, demoUrl, repoUrl, published, status} = req.body;

        if(!slug || !title ||!description) {
            return res.status(400).json({
                ok:false, 
                msg: 'Los campos slug, title y   description son obligatorios',
            });
        }

        const statusNormalizado = normalizeStatus(status, 'DEPLOYED');
        if(!statusNormalizado){
            return res.status(400).json({
                ok: false,
                msg: 'El estado debe ser IN_DEVELOPMENT o DEPLOYED',
            });
        }

        const keywordsNormalizadas = normalizeKeywordsInput(keywords, []);
        if(!keywordsNormalizadas.ok){
            return res.status(400).json({ok: false, msg: keywordsNormalizadas.msg});
        }

        const cleanSlug  = String(slug).trim().toLowerCase();

        //Verificar que ele slug no exista
        const existing = await prisma.project.findUnique({
            where: {slug: cleanSlug},
        });
            
            if(existing){
                return res.status(400).json({ok: false, msg: 'Ya existe un proyecto con ese slug'})
            }

            portadaSubida = await subirFoto(portada.buffer, 'portfolio/projects');
            if (presentationVideo) {
                presentationVideoSubido = await subirVideo(presentationVideo.buffer, 'portfolio/projects/videos');
            }
            if (demoVideo) {
                videoSubido = await subirVideo(demoVideo.buffer, 'portfolio/projects/videos');
            }

            // Calcula los valores normalizados una sola vez antes de construir el proyecto.
            const demoUrlNormalizada = normalizeNullableText(demoUrl);
            const repoUrlNormalizada = normalizeNullableText(repoUrl);
            const publishedNormalizado = normalizeBoolean(published, true);

            const project = await prisma.project.create({
                data: {
                    slug: cleanSlug,
                    title: parseJsonField(title, {}),
                    description: parseJsonField(description, {}),
                    shortDescription: shortDescription === undefined
                        ? null
                        : parseJsonField(shortDescription, null),
                    coverImageUrl: portadaSubida.secure_url,
                    coverImageId: portadaSubida.public_id,
                    presentationVideoUrl: presentationVideoSubido?.secure_url ?? null,
                    presentationVideoId: presentationVideoSubido?.public_id ?? null,
                    demoVideoUrl: videoSubido?.secure_url ?? null,
                    demoVideoId: videoSubido?.public_id ?? null,
                    skills: parseJsonField(skills, []),
                    keywords: keywordsNormalizadas.value,
                    demoUrl: demoUrlNormalizada,
                    repoUrl: repoUrlNormalizada,
                    published: publishedNormalizado,
                    status: statusNormalizado,
                },
            });

            return res.status(201).json({ ok: true, project: serializeProject(project)});
    }catch(error){
        if (portadaSubida?.public_id){
            try{
                await borrarFoto(portadaSubida.public_id);
            }catch(cleanupError){
                console.error('Error limpiando portada tras fallo: ', cleanupError);
            }
        }
        if (presentationVideoSubido?.public_id) {
            try {
                await borrarVideo(presentationVideoSubido.public_id);
            } catch (cleanupError) {
                console.error('Error limpiando video de presentacion tras fallo: ', cleanupError);
            }
        }
        if (videoSubido?.public_id) {
            try {
                await borrarVideo(videoSubido.public_id);
            } catch (cleanupError) {
                console.error('Error limpiando video tras fallo: ', cleanupError);
            }
        }
        return next(error);
    }
};


//5 PATCH /api/projects/:id (PRIVADO: actualizar y reemplazar portada si viene con archivo)

const actualizarProyecto = async (req, res, next) =>{
    let nuevaPortada = null;
    let nuevoPresentationVideo = null;
    let nuevoVideo = null;

    try{
        const {id} = req.params;
        const proyectoActual = await prisma.project.findUnique({ where: {id}});

        if(!proyectoActual){
            return res.status(404).json({ok: false, msg: 'Proyecto no encontrado'});
        }

        const {
            slug,
            title,
            description,
            shortDescription,
            skills,
            keywords,
            demoUrl,
            repoUrl,
            published,
            status,
            removePresentationVideo,
            removeDemoVideo,
        } = req.body;
        const statusNormalizado = normalizeStatus(status, proyectoActual.status);

        if(!statusNormalizado){
            return res.status(400).json({
                ok: false,
                msg: 'El estado debe ser IN_DEVELOPMENT o DEPLOYED',
            });
        }

        const keywordsNormalizadas = normalizeKeywordsInput(
            keywords,
            Array.isArray(proyectoActual.keywords) ? proyectoActual.keywords : [],
        );
        if(!keywordsNormalizadas.ok){
            return res.status(400).json({ok: false, msg: keywordsNormalizadas.msg});
        }

        const portadaAnteriorId = proyectoActual.coverImageId;
        const presentationVideoAnteriorId = proyectoActual.presentationVideoId;
        const videoAnteriorId = proyectoActual.demoVideoId;
        const portada = req.files?.coverImage?.[0];
        const presentationVideo = req.files?.presentationVideo?.[0];
        const demoVideo = req.files?.demoVideo?.[0];
        const eliminarPresentationVideo = normalizeBoolean(removePresentationVideo, false);
        const eliminarVideo = normalizeBoolean(removeDemoVideo, false);

        if (portada) {
            if (portada.size > 5 * 1024 * 1024) {
                return res.status(413).json({ ok: false, msg: 'La portada debe pesar máximo 5 MB' });
            }
            nuevaPortada = await subirFoto(portada.buffer, 'portfolio/projects');
        }
        if (presentationVideo) {
            if (presentationVideo.size > 50 * 1024 * 1024) {
                return res.status(413).json({ ok: false, msg: 'El video de presentacion debe pesar máximo 50 MB' });
            }
            nuevoPresentationVideo = await subirVideo(presentationVideo.buffer, 'portfolio/projects/videos');
        }
        if (demoVideo) {
            if (demoVideo.size > 50 * 1024 * 1024) {
                return res.status(413).json({ ok: false, msg: 'El video de demo debe pesar máximo 50 MB' });
            }
            nuevoVideo = await subirVideo(demoVideo.buffer, 'portfolio/projects/videos');
        }

        // Conserva los valores existentes cuando un campo no fue enviado en la actualizacion.
        const slugNormalizado = normalizeSlug(slug, proyectoActual.slug);
        const demoUrlNormalizada = normalizeNullableText(demoUrl, proyectoActual.demoUrl);
        const repoUrlNormalizada = normalizeNullableText(repoUrl, proyectoActual.repoUrl);
        const publishedNormalizado = normalizeBoolean(published, proyectoActual.published);

        const dataToUpdate  = {
            slug: slugNormalizado,
            title: parseJsonField(title, proyectoActual.title),
            description: parseJsonField(description, proyectoActual.description),
            shortDescription: shortDescription === undefined
                ? proyectoActual.shortDescription
                : parseJsonField(shortDescription, proyectoActual.shortDescription),
            skills: parseJsonField(skills, proyectoActual.skills),
            keywords: keywordsNormalizadas.value,
            demoUrl: demoUrlNormalizada,
            repoUrl: repoUrlNormalizada,
            published: publishedNormalizado,
            status: statusNormalizado,
        };

        if(nuevaPortada) {
            dataToUpdate.coverImageUrl = nuevaPortada.secure_url;
            dataToUpdate.coverImageId = nuevaPortada.public_id;
        }
        if (nuevoPresentationVideo) {
            dataToUpdate.presentationVideoUrl = nuevoPresentationVideo.secure_url;
            dataToUpdate.presentationVideoId = nuevoPresentationVideo.public_id;
        } else if (eliminarPresentationVideo) {
            dataToUpdate.presentationVideoUrl = null;
            dataToUpdate.presentationVideoId = null;
        }
        if (nuevoVideo) {
            dataToUpdate.demoVideoUrl = nuevoVideo.secure_url;
            dataToUpdate.demoVideoId = nuevoVideo.public_id;
        } else if (eliminarVideo) {
            dataToUpdate.demoVideoUrl = null;
            dataToUpdate.demoVideoId = null;
        }

        const project = await prisma.project.update({
            where: {id},
            data: dataToUpdate,
        });

        if(nuevaPortada && portadaAnteriorId && portadaAnteriorId !== nuevaPortada.public_id){
            try{
                await borrarFoto(portadaAnteriorId);
            }catch(cleanupError){
                console.error('No se pudo borrar la portada anterior', cleanupError);
            }
        }
        if ((nuevoPresentationVideo || eliminarPresentationVideo) && presentationVideoAnteriorId &&
            (!nuevoPresentationVideo || presentationVideoAnteriorId !== nuevoPresentationVideo.public_id)) {
            try {
                await borrarVideo(presentationVideoAnteriorId);
            } catch (cleanupError) {
                console.error('No se pudo borrar el video de presentacion anterior', cleanupError);
            }
        }
        if ((nuevoVideo || eliminarVideo) && videoAnteriorId &&
            (!nuevoVideo || videoAnteriorId !== nuevoVideo.public_id)) {
            try {
                await borrarVideo(videoAnteriorId);
            } catch (cleanupError) {
                console.error('No se pudo borrar el video anterior', cleanupError);
            }
        }

        return res.json({ok: true, project: serializeProject(project)});
    }catch(error){
        if(nuevaPortada?.public_id){
            try{
                await borrarFoto(nuevaPortada.public_id);
            }catch(cleanupError){
                console.error('Error limpiando nueva portada tras fallo', cleanupError);
            }
        }
        if (nuevoPresentationVideo?.public_id) {
            try {
                await borrarVideo(nuevoPresentationVideo.public_id);
            } catch (cleanupError) {
                console.error('Error limpiando nuevo video de presentacion tras fallo', cleanupError);
            }
        }
        if (nuevoVideo?.public_id) {
            try {
                await borrarVideo(nuevoVideo.public_id);
            } catch (cleanupError) {
                console.error('Error limpiando nuevo video tras fallo', cleanupError);
            }
        }
        return next(error);
    }
};



//6 DELETE /api/projects/:id (PRIVADOO: borra  de postgreSQL y de CLoudinary)

const eliminarProyecto = async(req, res, next) => {
    try {
        const {id} = req.params;
        const proyecto = await prisma.project.findUnique({ where: {id}});

        if(!proyecto){
            return res.status(404).json({ok: false, msg: 'Proyecto no encontrado'});
        }

        await prisma.project.delete({where: {id}});

        if(proyecto.coverImageId){
            try{
                await borrarFoto(proyecto.coverImageId);
            }catch(cleanupError){
                console.error('No se pudo borrar la portada en Cloudinary: ', cleanupError);
            }
        }
        if (proyecto.demoVideoId) {
            try {
                await borrarVideo(proyecto.demoVideoId);
            } catch (cleanupError) {
                console.error('No se pudo borrar el video en Cloudinary: ', cleanupError);
            }
        }
        if (proyecto.presentationVideoId) {
            try {
                await borrarVideo(proyecto.presentationVideoId);
            } catch (cleanupError) {
                console.error('No se pudo borrar el video de presentacion en Cloudinary: ', cleanupError);
            }
        }

        return res.json({ok: true, msg: 'Proyecto eliminado correctamente'});
    }catch(error){
        return next(error);
    }
};
export {
    listarProyectosPublicos,
    listarProyectosAdmin,
    obtenerProyectoPorParametro,
    crearProyecto,
    actualizarProyecto,
    eliminarProyecto,
}