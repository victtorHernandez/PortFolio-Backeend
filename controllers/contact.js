import sendContactEmail from '../services/email.js';

const enviarMensajeContacto = async (req, res, next) =>{
    try{
        const name = String(req.body.name || '').trim();
        const email = String(req.body.email ||  '').trim().toLowerCase();
        const message = String(req.body.message || '').trim();

        await sendContactEmail({name, email, message});

        return res.status(200).json({
            ok: true,
            msg: 'Mensaje enviado correctamente. !Gracias por contactarme!',
        });
    }catch(error){
        return next(error);
    }
}

export { enviarMensajeContacto };

