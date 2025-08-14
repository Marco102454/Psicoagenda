document.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = 'index.html';
    return;
  }

  const headers = { Authorization: `Bearer ${token}` };

  async function cargar(url, containerId, renderFn) {
    try {
      const res = await fetch(url, { headers });
      const data = await res.json();
      const container = document.getElementById(containerId);
      container.innerHTML = '';

      if (res.ok) {
        data.forEach(item => container.innerHTML += renderFn(item));
      } else {
        container.innerHTML = `<p class="text-red-600">Error: ${data.message || 'No autorizado'}</p>`;
        if (res.status === 401 || res.status === 403) localStorage.removeItem('token');
      }
    } catch (err) {
      console.error(err);
      document.getElementById(containerId).innerHTML = '<p class="text-red-600">Error al cargar datos</p>';
    }
  }

  // Ajusta las URLs según tus rutas reales:
  cargar('http://localhost:3000/psicologos/admin/psicologas', 'psicologas-list', (p) => `
    <div class="border-b pb-2">
      <p><strong>${p.nombre}</strong> - ${p.especialidades?.join(', ') || 'Sin especialidades'}</p>
      <p class="text-sm text-gray-600">📧 ${p.correo} | 📞 ${p.telefono}</p>
    </div>
  `);

  cargar('http://localhost:3000/citas/admin/citas', 'citas-list', (c) => `
    <div class="border-b pb-2">
      <p><strong>${c.nombreUsuario}</strong> tiene cita con <strong>${c.nombrePsicologa}</strong></p>
      <p class="text-sm text-gray-600">📅 ${c.fecha} ⏰ ${c.hora}</p>
    </div>
  `);

  cargar('http://localhost:3000/auth/admin/usuarios', 'usuarios-list', (u) => `
    <div class="border-b pb-2">
      <p><strong>${u.nombre}</strong> (${u.role})</p>
      <p class="text-sm text-gray-600">📧 ${u.email}</p>
    </div>
  `);
});
