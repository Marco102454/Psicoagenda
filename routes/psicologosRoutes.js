const express = require('express');
const { db } = require('../firebase');
const verificarToken = require('./verificarToken'); 
const router = express.Router();

// Registrar psicóloga con especialidades seleccionadas
router.post('/', async (req, res) => {
  const { nombre, telefono, correo, especialidades } = req.body;

  // Validación básica
  if (!nombre || !telefono || !correo || !especialidades || !especialidades.length) {
    return res.status(400).json({ status: 'error', message: 'Faltan datos obligatorios o especialidades' });
  }

  try {
    // Guardar en Firestore
    const nuevaPsicologa = {
      nombre,
      telefono,
      correo,
      especialidades, // Aquí se guarda como array de strings
      creadaEn: new Date().toISOString()
    };

    await db.collection('psicologas').add(nuevaPsicologa);

    res.status(201).json({ status: 'success', message: 'Psicóloga registrada correctamente' });
  } catch (error) {
    console.error('Error al registrar psicóloga:', error);
    res.status(500).json({ status: 'error', message: 'Error interno del servidor' });
  }
});

router.get('/admin/psicologas', verificarToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Acceso no autorizado' });
    }

    const snapshot = await db.collection('psicologas').get();
    const psicologas = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    res.status(200).json(psicologas);
  } catch (error) {
    console.error('Error obteniendo psicólogas:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

router.get('/', async (req, res) => {
  try {
    const { especialidad } = req.query;

    let snapshot;

    if (especialidad) {
      // Filtrar por especialidad
      snapshot = await db.collection('psicologas')
        .where('especialidades', 'array-contains', especialidad)
        .get();
    } else {
      // Todas las psicólogas
      snapshot = await db.collection('psicologas').get();
    }

    if (snapshot.empty) {
      return res.status(404).json({ status: 'error', message: 'No se encontraron psicólogas' });
    }

    const psicologas = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.status(200).json({ status: 'success', data: psicologas });

  } catch (error) {
    console.error('Error obteniendo psicólogas:', error);
    res.status(500).json({ status: 'error', message: 'Error del servidor' });
  }
});
module.exports = router;