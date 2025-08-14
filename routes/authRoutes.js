const express = require('express');
const { auth, db } = require('../firebase');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const admin = require('firebase-admin');
const verificarToken = require('./verificarToken'); // ajusta la ruta si es necesario

const router = express.Router();


// Registro de usuario
router.post('/register', async (req, res) => {
  const { nombre, email, password, rol } = req.body;

  if (!nombre || !email || !password || !rol) {
    return res.status(400).json({ status: 'error', message: 'Faltan datos obligatorios' });
  }

  try {
    // Crear usuario en Firebase Authentication
    const userRecord = await auth.createUser({
      email,
      password,
      displayName: nombre,
    });

    // Hashear contraseña para Firestore
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Guardar usuario en Firestore
    await db.collection('users').doc(userRecord.uid).set({
      uid: userRecord.uid,
      nombre,
      email,
      passwordHash,
      rol,
    });

    // Generar link de verificación
    const verificationLink = await auth.generateEmailVerificationLink(email);

    // Configura el transporter de Nodemailer con tu correo de Gmail
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Define el mensaje de correo
const mailOptions = {
  from: '"PsicoAgenda" <psicopedagogiautsc@gmail.com>',
  to: email,
  subject: 'Verifica tu cuenta',
  html: `
    <h3>¡Bienvenido/a a PsicoAgenda!</h3>
    <p>Gracias por registrarte. Haz clic en el siguiente enlace para verificar tu correo:</p>
    <a href="${verificationLink}">Verificar cuenta</a>
    <p>Este enlace expirará en 24 horas.</p>
  `
};

// Enviar el correo
await transporter.sendMail(mailOptions);

    // Responder con el link para que el cliente lo use
    return res.status(201).json({
      status: 'Exito',
      message: 'Usuario registrado. Verifica tu correo para activar la cuenta.',
      verificationLink,
      userId: userRecord.uid,
    });
  } catch (error) {
    console.error('Error registrando usuario:', error);
    return res.status(500).json({ status: 'error', message: error.message });
  }
});

// Login de usuario
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ status: 'error', message: 'Faltan datos obligatorios' });
  }

  try {
    const userRecord = await auth.getUserByEmail(email);
    const userDoc = await db.collection('users').doc(userRecord.uid).get();

    if (!userDoc.exists) {
      return res.status(404).json({ status: 'error', message: 'Usuario no encontrado' });
    }

    if (!userRecord.emailVerified) {
      return res.status(403).json({
        status: 'error',
        message: 'Correo no verificado. Por favor verifica tu email antes de iniciar sesión.',
      });
    }

    const userData = userDoc.data();
    const isValidPassword = await bcrypt.compare(password, userData.passwordHash);

    if (!isValidPassword) {
      return res.status(401).json({ status: 'error', message: 'Contraseña incorrecta' });
    }

    const JWT_SECRET = process.env.JWT_SECRET || 'secret_key';
    const token = jwt.sign(
  { uid: userRecord.uid,
    email,
    nombre: userData.nombre,
    rol: userData.rol
   },
  'secret_key',
  { expiresIn: '1h' }
);
    return res.status(200).json({ status: 'success', token });

  } catch (error) {
    console.error('Error al iniciar sesión:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno del servidor' });
  }
});

router.get('/cita-info', verificarToken, async (req, res) => {
  try {
    const nombre = req.user.nombre; 
    const emailUsuario = req.user.email;
    const hoy = new Date().toISOString().split('T')[0]; // fecha actual en formato yyyy-mm-dd

    const snapshot = await db.collection('citas')
      .where('emailUsuario', '==', emailUsuario)
      .where('fecha', '>=', hoy)       // solo citas hoy o futuras
      .orderBy('fecha')
      .limit(1)
      .get();

    if (snapshot.empty) {
  return res.status(200).json({
    nombre: req.user.nombre,
    cita: null
  });
    }

    const doc = snapshot.docs[0];
    const cita = doc.data();

    res.status(200).json({
      nombre: req.user.nombre,
      cita: {
        fecha: cita.fecha,
        hora: cita.hora,
        psicologa: cita.nombrePsicologa
      }
    });
  } catch (error) {
    console.error('Error obteniendo cita:', error);
    res.status(500).json({ message: 'Error al obtener la cita' });
  }
});

// Obtener todos los usuarios
router.get('/admin/usuarios', verificarToken, async (req, res) => {
  try {
    if (req.user.rol !== 'admin') {
      return res.status(403).json({ message: 'Acceso no autorizado' });
    }

    const snapshot = await db.collection('users').get();
    const usuarios = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    res.status(200).json(usuarios);
  } catch (error) {
    console.error('Error obteniendo usuarios:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

module.exports = router;
