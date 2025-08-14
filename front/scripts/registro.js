async function registerUser(nombre, email, password) {
  try {
    const response = await fetch('http://localhost:3000/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre, email, password, rol}),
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
  registerUser(nombre, email, password, rol);
  e.target.reset();
});

function showNotification(message, type = 'success') {
  const notification = document.getElementById('notification');
  notification.textContent = message;
  notification.className = `notification ${type} show`;

  // Oculta con animación luego de 4 segundos
  setTimeout(() => {
    notification.classList.remove('show');
    notification.classList.add('hide');

    // Elimina la clase 'hide' después que termine la animación
    setTimeout(() => {
      notification.className = 'notification';
    }, 400);
  }, 4000);
}w<<wwaqzeah 