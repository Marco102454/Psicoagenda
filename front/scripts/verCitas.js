document.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('token');
  const container = document.getElementById('citas-container');

  if (!token) {
    container.innerHTML = '<p class="text-red-600">No estás autenticado.</p>';
    return;
  }

  try {
    const response = await fetch('http://localhost:3000/citas/admin/citas', {
      headers: { Authorization: `Bearer ${token}` }
    });

    const data = await response.json();

    if (!Array.isArray(data) || data.length === 0) {
      container.innerHTML = '<p class="text-gray-700">No hay citas registradas.</p>';
      return;
    }

    data.forEach(cita => {
      const card = document.createElement('div');
      card.className = 'bg-white p-4 rounded-lg shadow';

      card.innerHTML = `
        <h2 class="text-indigo-600 font-semibold">Cita con ${cita.nombrePsicologa}</h2>
        <p class="text-gray-700">📅 Fecha: ${cita.fecha}</p>
        <p class="text-gray-700">⏰ Hora: ${cita.hora}</p>
        <p class="text-gray-700">👤 Usuario: ${cita.nombreUsuario}</p>
        <p class="text-gray-700">📧 Correo: ${cita.emailUsuario}</p>
        <p class="text-gray-700">📝 Motivo: ${cita.motivo}</p>
      `;

      container.appendChild(card);
    });

  } catch (err) {
    console.error(err);
    container.innerHTML = '<p class="text-red-600">Error al cargar las citas.</p>';
  }
});
