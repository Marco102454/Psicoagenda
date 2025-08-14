const token = localStorage.getItem('token');

fetch('http://localhost:3000/auth/admin/usuarios', {
  headers: {
    Authorization: `Bearer ${token}`
  }
})
.then(async response => {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Error desconocido');
  }

  const contenedor = document.getElementById('usuarios-lista');
  data.forEach(usuario => {
    const card = document.createElement('div');
    card.className = 'bg-white p-4 rounded shadow mb-4';
    card.innerHTML = `
      <p><strong>Nombre:</strong> ${usuario.nombre}</p>
      <p><strong>Email:</strong> ${usuario.email}</p>
      <p><strong>Rol:</strong> ${usuario.rol}</p>
    `;
    contenedor.appendChild(card);
  });
})
.catch(error => {
  console.error('Error cargando usuarios:', error);
  document.getElementById('usuarios-lista').innerHTML = `
    <p class="text-red-600">⚠️ ${error.message}</p>
  `;
});
