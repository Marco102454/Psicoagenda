document.getElementById('login-form').addEventListener('submit', function(e) {
  e.preventDefault();

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  loginUser(email, password);
});

async function loginUser(email, password) {
  try {
    const response = await fetch('http://localhost:3000/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (data.token) {
  const tokenPayload = JSON.parse(atob(data.token.split('.')[1]));
  const rol = tokenPayload.rol;

  localStorage.setItem('token', data.token);

  if (rol === 'admin') {
    window.location.href = 'admin.html';
  } else if (rol === 'trabajador') {
    window.location.href = 'trabajador.html';
  } else {
    window.location.href = 'inicio.html';
  }
}

    if (response.ok) {
      showToast('✅ Inicio de sesión exitoso', 'success');
      localStorage.setItem('token', data.token);
      setTimeout(() => {
        window.location.href = 'inicio.html';
      }, 2000);
    } else {
      // Mensaje específico si el correo no está verificado
      if (data.message && data.message.toLowerCase().includes('no verificado')) {
        showToast('⚠️ Tu correo no ha sido verificado. Revisa tu bandeja de entrada.', 'warning');
      } else {
        showToast(`❌ ${data.message || 'Error al iniciar sesión'}`, 'error');
      }
    }
  } catch (error) {
    showToast('❌ Error de conexión con el servidor', 'error');
  }
}

// Función showToast fuera de loginUser para que sea global
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) {
    console.error('No existe el contenedor #toast-container en el HTML.');
    return;
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span>${message}</span>
    <button class="close-toast">&times;</button>
  `;

  container.appendChild(toast);

  // Auto cerrar a los 4 segundos
  const timeout = setTimeout(() => {
    toast.classList.add('hide');
    toast.addEventListener('transitionend', () => toast.remove());
  }, 4000);

  // Cerrar al dar clic en la X
  toast.querySelector('.close-toast').addEventListener('click', () => {
    clearTimeout(timeout);
    toast.classList.add('hide');
    toast.addEventListener('transitionend', () => toast.remove());
  });
}
