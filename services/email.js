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
        text: `Nombre: ${name.trim()}\nCorreo: ${email.trim()}\nMensaje:\n${message.trim()}`,
        html: `
            <h1 style={color: red}>Nuevo mensaje desde tu portafolio</h1>
            <p><strong>Nombre:</strong> ${safeName}</p>
            <p><strong>Correo:</strong> ${safeEmail}</p>
            <p><strong>Mensaje:</strong></p>
            <p>${safeMessage}</p>
        `,
    });

    if (error) {
        throw new Error(error.message || 'No se pudo enviar el correo');
    }

    return data;
};





export { sendContactEmail };
export default sendContactEmail;