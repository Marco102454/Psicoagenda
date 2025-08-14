document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('psicologas-container');

  try {
    const response = await fetch('http://localhost:3000/psicologos');
    const data = await response.json();

    if (!data.data || data.data.length === 0) {
      container.innerHTML = '<p>No hay psicólogas registradas.</p>';
      return;
    }

    data.data.forEach(psico => {
      const card = document.createElement('div');
      card.className = 'bg-white p-4 rounded-lg shadow mb-4';

      card.innerHTML = `
        <h2 class="text-indigo-600 font-semibold">${psico.nombre}</h2>
        <p class="text-gray-700">📞 Teléfono: ${psico.telefono}</p>
        <p class="text-gray-700">📧 Correo: ${psico.correo}</p>
        <p class="text-gray-700">📝 Especialidades: ${psico.especialidades.join(', ')}</p>
        <p class="text-gray-700">📅 Registrada: ${new Date(psico.creadaEn).toLocaleDateString()}</p>
      `;

      container.appendChild(card);
    });

  } catch (err) {
    console.error(err);
    container.innerHTML = '<p class="text-red-600">Error al cargar las psicólogas.</p>';
  }
});
