document.getElementById('psicologa-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const nombre = document.getElementById('nombre').value.trim();
  const telefono = document.getElementById('telefono').value.trim();
  const correo = document.getElementById('correo').value.trim();

  // ✅ Obtener especialidades seleccionadas
  const checkboxes = document.querySelectorAll('input[name="especialidades"]:checked');
  const especialidadesSeleccionadas = Array.from(checkboxes).map(cb => cb.value);

  try {
    const response = await fetch('http://localhost:3000/psicologos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre,
        telefono,
        correo,
        especialidades: especialidadesSeleccionadas // <-- Aquí el cambio importante
      }),
    });

    const data = await response.json();
    const messageDiv = document.getElementById('message');

    if (response.ok) {
      messageDiv.textContent = '✅ Psicóloga registrada correctamente.';
      messageDiv.style.color = 'green';
      e.target.reset();
    } else {
      messageDiv.textContent = `❌ Error: ${data.message || 'No se pudo registrar'}`;
      messageDiv.style.color = 'red';
    }
  } catch (error) {
    const messageDiv = document.getElementById('message');
    messageDiv.textContent = '❌ Error de conexión con el servidor.';
    messageDiv.style.color = 'red';
  }
});


    document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('checkbox-container');

  try {
    const response = await fetch('http://localhost:3000/especialidades');
    const data = await response.json();

    if (!response.ok) {
      container.innerHTML = '<p>No se pudieron cargar las especialidades.</p>';
      return;
    }

    data.data.forEach(especialidad => {
      const div = document.createElement('div');
      div.classList.add('checkbox-item');
      div.innerHTML = `
  <input type="checkbox" name="especialidades" value="${especialidad.Nombre}" id="esp-${especialidad.id}" />
  <label for="esp-${especialidad.id}">${especialidad.Nombre}</label>
`;
      container.appendChild(div);
    });

  } catch (error) {
    console.error('Error cargando especialidades:', error);
    container.innerHTML = '<p>Error al conectar con el servidor.</p>';
  }
});
