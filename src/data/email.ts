/**
 * Envío de la factura por correo con EmailJS (https://www.emailjs.com).
 * Funciona sin servidor, también en GitHub Pages.
 * Llena estos 3 datos desde tu cuenta de EmailJS:
 *  - serviceId:  Email Services → el servicio conectado (ej. Gmail) → Service ID
 *  - templateId: Email Templates → la plantilla "Factura ARIA" → Template ID
 *  - publicKey:  Account → General → Public Key
 * La plantilla del correo está en /email/plantilla-factura.html.
 */
export const EMAILJS = {
  serviceId: 'service_hzabik6',
  templateId: 'template_x92s7fm',
  publicKey: 'RRQ-iat-bbyK6v-H_',
}

export const emailReady = () => Boolean(EMAILJS.serviceId && EMAILJS.templateId && EMAILJS.publicKey)
