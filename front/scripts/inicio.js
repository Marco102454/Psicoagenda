document.getElementById('logout-btn').addEventListener('click', (e) => {
  e.preventDefault();
  localStorage.removeItem('token');
  window.location.href = 'index.html';
});

const token = localStorage.getItem('token');
if (!token) {
  window.location.href = 'index.html';
} else {
  document.addEventListener('DOMContentLoaded', async () => {
    const citaDiv = document.getElementById('cita-info');

    try {
      const response = await fetch('http://localhost:3000/auth/cita-info', {
        headers: { Authorization: `Bearer ${token}` }
      });

      let data;
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (response.ok && data.nombre) {
        const nombre = data.nombre;
        const cita = data.cita;

        citaDiv.className = 'cita-alerta';

        if (cita) {
          const fecha = new Date(cita.fecha);
          const opciones = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
          const diaTexto = fecha.toLocaleDateString('es-ES', opciones);

        citaDiv.innerHTML = `Hola ${nombre} tienes una cita el día <br> ${diaTexto} a las ${cita.hora} <br> con la psicól. ${cita.psicologa}.`;
          citaDiv.classList.add('success');
        } else {
          citaDiv.textContent = `Hola ${nombre}, aún no tienes una cita agendada.`;
          citaDiv.classList.add('info');
        }
        citaDiv.style.display = 'block';

      } else if (response.status === 401 || data.message === 'Token inválido') {
        localStorage.removeItem('token');
        window.location.href = 'index.html';
      } else {
        citaDiv.textContent = '❌ No se pudo obtener información de la cita.';
        citaDiv.className = 'cita-alerta error';
        citaDiv.style.display = 'block';
      }
    } catch (error) {
      console.error('Error al conectar con el servidor:', error);
      citaDiv.textContent = '❌ Error al conectar con el servidor.';
      citaDiv.className = 'cita-alerta error';
      citaDiv.style.display = 'block';
    }
  });
}