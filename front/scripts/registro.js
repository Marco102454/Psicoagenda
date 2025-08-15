function validarFortaleza(password) {
  const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&.,;:#\-_=+(){}\[\]!]).{8,}$/;
  return regex.test(password);
}

function validarEmail(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

function validarTexto(nombre) {
  // Solo letras y espacios
  return /^[a-zA-Z\sáéíóúÁÉÍÓÚñÑ]+$/.test(nombre.trim());
}

async function registerUser(nombre, email, password, rol) {
  try {
    const response = await fetch('http://localhost:3000/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Encriptar datos sensibles en el front (opcional)
      body: JSON.stringify({ nombre, email, password, rol }),
    });

    const data = await response.json();

    if (response.ok && data.verificationLink) {
      showNotification("✅ Registro exitoso. Por favor revisa tu correo para verificarlo.");
    } else {
      showNotification(`❌ Error: ${data.message}`, 'error');
    }
  } catch (error) {
    showNotification('❌ Error de conexión con el servidor.');
  }
}

document.getElementById('register-form').addEventListener('submit', (e) => {
  e.preventDefault();

  const nombre = document.getElementById('username').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const rol = document.getElementById('rol').value;

  // 🔹 Validaciones antes de enviar al servidor
  if (!validarTexto(nombre)) {
    return showNotification('❌ El nombre solo puede contener letras y espacios.', 'error');
  }

  if (!validarEmail(email)) {
    return showNotification('❌ El correo electrónico no es válido.', 'error');
  }

  if (!validarFortaleza(password)) {
    return showNotification('❌ La contraseña debe tener al menos 8 caracteres, mayúscula, minúscula, número y caracter especial.', 'error');
  }

  // Si pasa todas las validaciones, registramos
  registerUser(nombre, email, password, rol);
  e.target.reset();
});

function showNotification(message, type = 'success') {
  const notification = document.getElementById('notification');
  notification.textContent = message;
  notification.className = `notification ${type} show`;

  setTimeout(() => {
    notification.classList.remove('show');
    notification.classList.add('hide');
    setTimeout(() => {
      notification.className = 'notification';
    }, 400);
  }, 4000);
}