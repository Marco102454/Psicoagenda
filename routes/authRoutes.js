const express = require('express');
const rateLimit = require('express-rate-limit');
const { auth, db } = require('../firebase');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

// ───────────────────────── Helpers de validación
const EMAIL_RE   = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NOMBRE_RE  = /^[a-zA-Z\sáéíóúÁÉÍÓÚñÑ]{2,80}$/;
const PASS_RE    = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&.,;:#\-_=+(){}\[\]!]).{8,}$/;
const ROLES_PERMITIDOS = new Set(['admin','trabajador']);

// ───────────────────────── Config
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.warn('[auth] Falta JWT_SECRET en variables de entorno.');
}

const router = express.Router();

// Rate limit básico por IP para /login
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

// ───────────────────────── Registro
router.post('/register', async (req, res) => {
  const { nombre, email, password, rol } = req.body || {};

  // Validaciones de requerimientos
  if (!nombre || !email || !password)
    return res.status(400).json({ status: 'error', message: 'Faltan datos obligatorios' });

  if (!NOMBRE_RE.test(String(nombre)))
    return res.status(400).json({ status: 'error', message: 'Nombre inválido' });

  if (!EMAIL_RE.test(String(email)))
    return res.status(400).json({ status: 'error', message: 'Correo inválido' });

  if (!PASS_RE.test(String(password)))
    return res.status(400).json({ status: 'error', message: 'Contraseña débil: mínimo 8, mayúscula, minúscula, número y símbolo.' });

  try {
    // ⚠️ Nota: Firebase Auth ya almacena su propio hash. Guardar un hash en Firestore es opcional.
    const userRecord = await auth.createUser({ email, password, displayName: nombre });

    // Hash adicional (opcional, si decides conservarlo en Firestore)
    const passwordHash = await bcrypt.hash(password, 10);

    // Documento del usuario en Firestore (sin exponer datos sensibles)
    await db.collection('users').doc(userRecord.uid).set({
      uid: userRecord.uid,
      nombre,
      email,
      rol,
      passwordHash,         // puedes eliminar este campo si prefieres no duplicar hash
      failedLogin: 0,
      lockUntil: null,
      createdAt: new Date().toISOString(),
    }, { merge: true });

    // Link de verificación
    const verificationLink = await auth.generateEmailVerificationLink(email);

    // Email (usa App Password en Gmail)
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
    });

    await transporter.sendMail({
      from: '"PsicoAgenda" <psicopedagogiautsc@gmail.com>',
      to: email,
      subject: 'Verifica tu cuenta',
      html: `
        <h3>¡Bienvenido/a a PsicoAgenda!</h3>
        <p>Gracias por registrarte. Haz clic en el siguiente enlace para verificar tu correo:</p>
        <a href="${verificationLink}">Verificar cuenta</a>
        <p>Este enlace expirará en 24 horas.</p>
      `
    });

    return res.status(201).json({
      status: 'success',
      message: 'Usuario registrado. Verifica tu correo para activar la cuenta.',
      verificationLink,
      userId: userRecord.uid,
    });
  } catch (error) {
    console.error('Error registrando usuario:', error);
    return res.status(500).json({ status: 'error', message: error.message });
  }
});

// ───────────────────────── utilidades bloqueo
async function getUserAuthDataByEmail(email) {
  const userRecord = await auth.getUserByEmail(email);
  const userDoc = await db.collection('users').doc(userRecord.uid).get();
  if (!userDoc.exists) return { userRecord, userData: null };
  return { userRecord, userData: userDoc.data() };
}

async function setFailedAttempt(uid, failedLogin, lock) {
  await db.collection('users').doc(uid).set({
    failedLogin,
    lockUntil: lock ? lock.toISOString() : null
  }, { merge: true });
}

// ───────────────────────── Login con bloqueo
router.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password)
    return res.status(400).json({ status: 'error', message: 'Faltan datos obligatorios' });

  if (!EMAIL_RE.test(String(email)))
    return res.status(400).json({ status: 'error', message: 'Correo inválido' });

  try {
    const { userRecord, userData } = await getUserAuthDataByEmail(email);
    if (!userData)
      return res.status(404).json({ status: 'error', message: 'Usuario no encontrado' });

    // Verificación de correo
    if (!userRecord.emailVerified) {
      return res.status(403).json({
        status: 'error',
        message: 'Correo no verificado. Por favor verifica tu email antes de iniciar sesión.'
      });
    }

    // Bloqueo por intentos fallidos
    const now = new Date();
    const lockUntil = userData.lockUntil ? new Date(userData.lockUntil) : null;
    if (lockUntil && now < lockUntil) {
      const minutos = Math.ceil((lockUntil - now) / 60000);
      return res.status(429).json({ status: 'error', message: `Usuario bloqueado. Intenta de nuevo en ${minutos} min.` });
    }

    // Validar contraseña (si guardas passwordHash). Si NO lo guardas, autentica con Firebase Custom Token.
    const ok = await bcrypt.compare(password, userData.passwordHash || '');
    if (!ok) {
      const nextFailed = (userData.failedLogin || 0) + 1;
      // A la 5ª falla, bloquea 15 minutos
      if (nextFailed >= 5) {
        const lock = new Date(now.getTime() + 15 * 60 * 1000);
        await setFailedAttempt(userRecord.uid, nextFailed, lock);
        return res.status(429).json({ status: 'error', message: 'Demasiados intentos fallidos. Cuenta bloqueada 15 minutos.' });
      }
      await setFailedAttempt(userRecord.uid, nextFailed, null);
      return res.status(401).json({ status: 'error', message: 'Credenciales inválidas' });
    }

    // Resetear contador al éxito
    await setFailedAttempt(userRecord.uid, 0, null);

    // Token con expiración corta (cierre por inactividad)
    const token = jwt.sign(
      { uid: userRecord.uid, email: userRecord.email, nombre: userData.nombre, rol: userData.rol },
      JWT_SECRET,
      { expiresIn: '30m' } // ajusta según tu política
    );

    // Evita devolver passwordHash
    const { passwordHash, ...safeUser } = userData;

    return res.status(200).json({ status: 'success', token, user: safeUser });
  } catch (error) {
    console.error('Error al iniciar sesión:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno del servidor' });
  }
});

// ───────────────────────── Rutas protegidas (ejemplos)
const verificarToken = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'No autorizado' });

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ message: 'Token inválido o expirado' });
    req.user = decoded;
    next();
  });
};

router.get('/cita-info', verificarToken, async (req, res) => {
  try {
    const emailUsuario = req.user.email;
    const hoy = new Date().toISOString().split('T')[0];

    const snapshot = await db.collection('citas')
      .where('emailUsuario', '==', emailUsuario)
      .where('fecha', '>=', hoy)
      .orderBy('fecha')
      .limit(1)
      .get();

    if (snapshot.empty) {
      return res.status(200).json({ nombre: req.user.nombre, cita: null });
    }

    const cita = snapshot.docs[0].data();
    res.status(200).json({
      nombre: req.user.nombre,
      cita: { fecha: cita.fecha, hora: cita.hora, psicologa: cita.nombrePsicologa }
    });
  } catch (error) {
    console.error('Error obteniendo cita:', error);
    res.status(500).json({ message: 'Error al obtener la cita' });
  }
});

router.get('/admin/usuarios', verificarToken, async (req, res) => {
  try {
    if (req.user.rol !== 'admin') return res.status(403).json({ message: 'Acceso no autorizado' });

    const snapshot = await db.collection('users').get();
    const usuarios = snapshot.docs.map(d => {
      const { passwordHash, ...safe } = d.data();
      return { id: d.id, ...safe };
    });

    res.status(200).json(usuarios);
  } catch (error) {
    console.error('Error obteniendo usuarios:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

module.exports = router;
