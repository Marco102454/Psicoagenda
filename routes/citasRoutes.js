const express = require('express');
const { db } = require('../firebase');
const nodemailer = require('nodemailer');
const verificarToken = require('./verificarToken'); 
const router = express.Router();

const HORARIOS_BASE = [
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00'
];

// GET /citas/horarios-disponibles?psicologaId=...&fecha=...
router.get('/horarios-disponibles', async (req, res) => {
  const { psicologaId, fecha } = req.query;

  if (!psicologaId || !fecha) {
    return res.status(400).json({
      status: 'error',
      message: 'Se requiere el ID de la psicóloga y la fecha'
    });
  }

  try {
    // Buscar citas ya ocupadas en esa fecha
    const snapshot = await db.collection('citas')
      .where('psicologaId', '==', psicologaId)
      .where('fecha', '==', fecha)
      .get();

    const horariosOcupados = snapshot.docs.map(doc => doc.data().hora);

    // Filtrar horarios disponibles
    const horariosDisponibles = HORARIOS_BASE.filter(h => !horariosOcupados.includes(h));

    return res.status(200).json({
      status: 'success',
      data: horariosDisponibles
    });
  } catch (error) {
    console.error('Error obteniendo horarios disponibles:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Error al obtener los horarios disponibles'
    });
  }
});


router.post('/', async (req, res) => {
  const { nombreUsuario, psicologaId, fecha, hora, motivo, emailUsuario } = req.body;

  if (!nombreUsuario || !psicologaId || !fecha || !hora || !motivo || !emailUsuario) {
    return res.status(400).json({
      status: 'error',
      message: 'Faltan datos obligatorios para agendar la cita (incluyendo emailUsuario)'
    });
  }

  try {
    // Obtener datos de la psicóloga
    const psicologaDoc = await db.collection('psicologas').doc(psicologaId).get();

    if (!psicologaDoc.exists) {
      return res.status(404).json({
        status: 'error',
        message: 'Psicóloga no encontrada'
      });
    }

    // Verificar si ya existe cita con la misma psicóloga, fecha y hora
    const snapshot = await db.collection('citas')
      .where('psicologaId', '==', psicologaId)
      .where('fecha', '==', fecha)
      .where('hora', '==', hora)
      .get();

    if (!snapshot.empty) {
      return res.status(409).json({
        status: 'error',
        message: 'Ya existe una cita agendada con esta psicóloga en esa fecha y hora.'
      });
    }

    const psicologa = psicologaDoc.data();

    // Guardar la cita en Firestore
    await db.collection('citas').add({
      nombreUsuario,
      emailUsuario,
      psicologaId,
      nombrePsicologa: psicologa.nombre,
      fecha,
      hora,
      motivo,
      creadaEn: new Date().toISOString()
    });

    // Configurar nodemailer para enviar correo de confirmación
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,  // tu email
        pass: process.env.EMAIL_PASS   // tu contraseña o app password
      }
    });

    const mailOptions = {
      from: `"PsicoAgenda" <${process.env.EMAIL_USER}>`,
      to: emailUsuario,
      subject: 'Confirmación de cita agendada',
      html: `
        <h3>Hola ${nombreUsuario},</h3>
        <p>Tu cita con la psicóloga <strong>${psicologa.nombre}</strong> ha sido agendada correctamente.</p>
        <p><strong>Fecha:</strong> ${fecha}</p>
        <p><strong>Hora:</strong> ${hora}</p>
        <p><strong>Motivo:</strong> ${motivo}</p>
        <p>Gracias por confiar en PsicoAgenda.</p>
      `
    };

    await transporter.sendMail(mailOptions);

    return res.status(201).json({
      status: 'success',
      message: 'Cita agendada correctamente se ha enviado un correo de confirmacion'
    });

  } catch (error) {
    console.error('Error al agendar cita:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Error al agendar la cita'
    });
  }
});

router.get('/admin/citas', verificarToken, async (req, res) => {
  try {
    if (req.user.rol !== 'admin') {
      return res.status(403).json({ message: 'Acceso no autorizado' });
    }

    const snapshot = await db.collection('citas').orderBy('fecha', 'desc').get();
    const citas = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    res.status(200).json(citas);
  } catch (error) {
    console.error('Error obteniendo citas:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});


module.exports = router;
