const jwt = require('jsonwebtoken');

function verificarToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ status: 'error', message: 'No se proporcionó token' });
  }

  const token = authHeader.split(' ')[1]; // "Bearer <token>"

  if (!token) {
    return res.status(401).json({ status: 'error', message: 'Token no encontrado' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'secret_key', (err, decoded) => {
    if (err) {
      return res.status(401).json({ status: 'error', message: 'Token inválido' });
    }

    req.user = decoded; // aquí guardamos la info del token para usarla luego
    next();
  });
}

module.exports = verificarToken;
