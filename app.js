const express = require('express');
const morgan = require('morgan');
const authRoutes = require('./routes/authRoutes');
const psicologosRoutes = require('./routes/psicologosRoutes');
const especialidadesRoutes = require('./routes/especialidadesRoutes');
const citasRoutes = require('./routes/citasRoutes');
const cors = require('cors');


const app = express();

// Middleware
app.use(morgan('dev'));
app.use(cors());
app.use(express.json()); // Necesario para leer JSON en las peticiones

// Rutas
app.use('/auth', authRoutes); // Ahora las rutas estarán bajo /auth
app.use('/psicologos', psicologosRoutes);
app.use('/especialidades', especialidadesRoutes);
app.use('/citas', citasRoutes);

module.exports = app;
