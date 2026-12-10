import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function enviarEmailConfirmacion({
  email, nombreCliente, listaBicisMail, inicio, dias, metodoPago, total
}: {
  email: string;
  nombreCliente: string;
  listaBicisMail: string[];
  inicio: Date;
  dias: number;
  metodoPago: string;
  total: number;
}) {
  if (!process.env.RESEND_API_KEY) {
    console.log("No RESEND_API_KEY config, skipping email");
    return;
  }

  try {
    await resend.emails.send({
      from: 'Ushuaia Bike Rental <onboarding@resend.dev>',
      to: email,
      subject: `🚲 Reserva Confirmada — ${nombreCliente}`,
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; background-color: #0f172a; color: #f8fafc; padding: 40px; border-radius: 20px;">
          <h1 style="color: #22d3ee; text-transform: uppercase; letter-spacing: -1px;">¡Tu aventura comienza!</h1>
          <p style="font-size: 16px; color: #94a3b8;">Hola <strong>${nombreCliente}</strong>, tu reserva en Ushuaia Bike Rental ha sido confirmada con éxito.</p>
          
          <div style="background-color: #1e293b; padding: 20px; border-radius: 15px; margin: 20px 0; border: 1px solid #334155;">
            <h3 style="margin-top: 0; color: #22d3ee; font-size: 12px; text-transform: uppercase;">Resumen del equipo:</h3>
            <ul style="list-style: none; padding: 0; margin: 0; font-size: 18px;">
              ${listaBicisMail.map(linea => `<li style="margin-bottom: 5px;">• ${linea}</li>`).join('')}
            </ul>
          </div>

          <table style="width: 100%; border-collapse: collapse; color: #94a3b8; font-size: 14px;">
            <tr>
              <td style="padding: 10px 0;"><strong>Fecha de Retiro:</strong></td>
              <td style="text-align: right; color: #f8fafc;">${inicio.toLocaleDateString('es-AR')}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0;"><strong>Días de alquiler:</strong></td>
              <td style="text-align: right; color: #f8fafc;">${dias} día(s)</td>
            </tr>
            <tr>
              <td style="padding: 10px 0;"><strong>Método de pago:</strong></td>
              <td style="text-align: right; color: #f8fafc;">${metodoPago}</td>
            </tr>
            <tr style="font-size: 20px;">
              <td style="padding: 20px 0; border-top: 1px solid #334155;"><strong>TOTAL:</strong></td>
              <td style="padding: 20px 0; border-top: 1px solid #334155; text-align: right; color: #22d3ee; font-weight: 900;">$${total.toLocaleString('es-AR')}</td>
            </tr>
          </table>

          <p style="text-align: center; margin-top: 30px; font-size: 12px; color: #64748b;">
            Ushuaia, Tierra del Fuego, Argentina.<br/>
            Presentá este mail al momento del retiro.
          </p>
        </div>
      `
    });
    console.log("✅ Email de confirmación enviado a:", email);
  } catch (mailError) {
    console.error("⚠️ Error al enviar el correo:", mailError);
  }
}
