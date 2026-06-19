// Controlador del webhook de Twilio — recibe mensajes de WhatsApp
const { procesarMensaje } = require('../services/chatbot.service');

async function handleWebhook(req, res) {
  console.log('=== WEBHOOK RECIBIDO ===');
  console.log('Body:', JSON.stringify(req.body));

  res.set('Content-Type', 'text/xml');
  res.send('<Response></Response>');

  const { From, Body, MediaUrl0, NumMedia, MessageSid } = req.body;

  procesarMensaje({
    from: From,
    body: Body || '',
    mediaUrl: parseInt(NumMedia, 10) > 0 ? MediaUrl0 : null,
    twilioSid: MessageSid,
  }).catch((err) => console.error('Error en procesarMensaje:', err));
}

module.exports = { handleWebhook };
