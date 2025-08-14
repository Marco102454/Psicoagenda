const express = require('express');
const { db } = require('../firebase');

const router = express.Router();

// GET /especialidades → Obtener todas las especialidades
router.get('/', async (req, res) => {
  try {
    const snapshot = await db.collection('especialidades').get();

    if (snapshot.empty) {
      return res.status(404).json({ status: 'error', message: 'No hay especialidades registradas' });
    }

    const especialidades = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.status(200).json({ status: 'success', data: especialidades });
  } catch (error) {
    console.error('Error al obtener especialidades:', error);
    res.status(500).json({ status: 'error', message: 'Error al obtener especialidades' });
  }
});



module.exports = router;