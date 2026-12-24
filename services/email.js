import { Resend } from 'resend';

const escapeHtml = (value) => String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');


const sendContactEmail = async ({ name, email, message }) => {
    if (!process.env.RESEND_API_KEY?.trim()) {
        throw new Error('Falta configurar RESEND_API_KEY en el servidor');
    }

    const to = process.env.CONTACT_TO_EMAIL?.trim()
        || process.env.OWNER_EMAIL?.trim();

    if (!to) {
        throw new Error('Falta configurar CONTACT_TO_EMAIL u OWNER_EMAIL');
    }

    if (
        typeof name !== 'string'
        || typeof email !== 'string'
        || typeof message !== 'string'
        || !name.trim()
        || !email.trim()
        || !message.trim()
    ) {
        throw new Error('Nombre, correo y mensaje son obligatorios');
    }

    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = process.env.CONTACT_FROM_EMAIL?.trim()
        || 'Portafolio <onboarding@resend.dev>';

    const safeName = escapeHtml(name.trim());
    const safeEmail = escapeHtml(email.trim());
    const safeMessage = escapeHtml(message.trim()).replace(/\r?\n/g, '<br>');

    const { data, error } = await resend.emails.send({
        from,
        to,
        replyTo: email.trim(),
        subject: `Nuevo mensaje de ${name.trim()}`,
        text: `Nombre: ${name.trim()}
Correo: ${email.trim()}
Mensaje:
${message.trim()}`,
        html: `
            <div style="
                margin: 0;
                padding: 35px 15px;
                background-color: #111111;
                font-family: Arial, Helvetica, sans-serif;
                color: #ffffff;
            ">
                <table style="
                    width: 100%;
                    max-width: 600px;
                    margin: 0 auto;
                    background-color: #1c1c1c;
                    border-radius: 12px;
                    overflow: hidden;
                    border: 1px solid #333333;
                ">
                    <tr>
                        <td style="
                            padding: 30px;
                            background-color: #242424;
                            border-bottom: 3px solid #dc2626;
                        ">
                            <p style="
                                margin: 0 0 10px;
                                color: #ef4444;
                                font-size: 12px;
                                font-weight: bold;
                                letter-spacing: 2px;
                                text-transform: uppercase;
                            ">Notificación de contacto</p>
                            <h1 style="
                                margin: 0;
                                color: #ffffff;
                                font-size: 25px;
                                line-height: 1.3;
                            ">¡Tienes un nuevo mensaje!</h1>
                            <p style="
                                margin: 12px 0 0;
                                color: #aaaaaa;
                                font-size: 14px;
                                line-height: 1.6;
                            ">Alguien se ha puesto en contacto contigo desde tu portafolio web.</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 30px;">
                            <p style="
                                margin: 0 0 20px;
                                color: #cccccc;
                                font-size: 14px;
                            ">Información del remitente</p>
                            <div style="
                                margin-bottom: 18px;
                                padding: 15px;
                                background-color: #292929;
                                border-radius: 8px;
                                border-left: 3px solid #dc2626;
                            ">
                                <p style="
                                    margin: 0 0 7px;
                                    color: #999999;
                                    font-size: 11px;
                                    text-transform: uppercase;
                                    letter-spacing: 1px;
                                ">Nombre</p>
                                <p style="
                                    margin: 0;
                                    color: #ffffff;
                                    font-size: 16px;
                                    font-weight: bold;
                                ">${safeName}</p>
                            </div>
                            <div style="
                                margin-bottom: 25px;
                                padding: 15px;
                                background-color: #292929;
                                border-radius: 8px;
                                border-left: 3px solid #dc2626;
                            ">
                                <p style="
                                    margin: 0 0 7px;
                                    color: #999999;
                                    font-size: 11px;
                                    text-transform: uppercase;
                                    letter-spacing: 1px;
                                ">Correo electrónico</p>
                                <p style="
                                    margin: 0;
                                    font-size: 15px;
                                    word-break: break-word;
                                ">
                                    <a href="mailto:${safeEmail}" style="
                                        color: #f87171;
                                        text-decoration: none;
                                    ">${safeEmail}</a>
                                </p>
                            </div>
                            <p style="
                                margin: 0 0 12px;
                                color: #cccccc;
                                font-size: 14px;
                                font-weight: bold;
                            ">Mensaje recibido</p>
                            <div style="
                                padding: 20px;
                                background-color: #292929;
                                border-radius: 8px;
                                border: 1px solid #383838;
                            ">
                                <p style="
                                    margin: 0;
                                    color: #eeeeee;
                                    font-size: 14px;
                                    line-height: 1.8;
                                    white-space: pre-wrap;
                                    overflow-wrap: anywhere;
                                ">${safeMessage}</p>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td style="
                            padding: 22px 30px;
                            background-color: #242424;
                            border-top: 1px solid #383838;
                            text-align: center;
                        ">
                            <p style="
                                margin: 0;
                                color: #999999;
                                font-size: 12px;
                                line-height: 1.6;
                            ">Este mensaje fue enviado desde el formulario de contacto de tu portafolio.</p>
                            <p style="
                                margin: 12px 0 0;
                                color: #dc2626;
                                font-size: 12px;
                                font-weight: bold;
                                letter-spacing: 1px;
                            ">NUEVO CONTACTO</p>
                        </td>
                    </tr>
                </table>
            </div>
        `,
    });

    if (error) {
        throw new Error(error.message || 'No se pudo enviar el correo');
    }

    return data;
};





export { sendContactEmail };
export default sendContactEmail;