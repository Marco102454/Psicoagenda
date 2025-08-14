document.getElementById('logout-btn').addEventListener('click', (e) => {
    e.preventDefault(); // Evita que recargue la página
    localStorage.removeItem('token'); // Elimina el token JWT
    window.location.href = 'index.html'; // Redirige al login
  });


document.addEventListener('DOMContentLoaded', async () => {
  const select = document.getElementById('psicologaSelect');
  const mensajeDiv = document.getElementById('mensaje-cita');
  

  try {
    const response = await fetch('http://localhost:3000/psicologos');
    const data = await response.json();

    if (!response.ok) {
      mensajeDiv.textContent = '❌ No se pudieron cargar las psicólogas.';
      mensajeDiv.style.color = 'red';
      return;
    }

    data.data.forEach(psico => {
      const option = document.createElement('option');
      option.value = psico.id; // Asumiendo que psico.id es el ID del documento
      option.textContent = psico.nombre;
      select.appendChild(option);
    });
  } catch (error) {
    mensajeDiv.textContent = '❌ Error al conectar con el servidor.';
    mensajeDiv.style.color = 'red';
  }
});

async function cargarHorariosDisponibles() {
  const psicologaId = document.getElementById('psicologaSelect').value;
  const fecha = document.getElementById('fecha').value;
  const horaSelect = document.getElementById('hora');

  // Limpiar y desactivar mientras se carga
  horaSelect.innerHTML = '<option>Cargando...</option>';
  horaSelect.disabled = true;

  if (!psicologaId || !fecha) return;

  try {
    const response = await fetch(`http://localhost:3000/citas/horarios-disponibles?psicologaId=${psicologaId}&fecha=${fecha}`);
    const data = await response.json();

    horaSelect.innerHTML = '';

    if (response.ok && data.data.length) {
      data.data.forEach(hora => {
        const option = document.createElement('option');
        option.value = hora;
        option.textContent = hora;
        horaSelect.appendChild(option);
      });
      horaSelect.disabled = false;
    } else {
      horaSelect.innerHTML = '<option>No hay horarios disponibles</option>';
      horaSelect.disabled = true;
    }
  } catch (error) {
    horaSelect.innerHTML = '<option>Error al cargar horarios</option>';
    horaSelect.disabled = true;
  }
}

// Asignar eventos cuando cambien psicóloga o fecha
document.getElementById('psicologaSelect').addEventListener('change', cargarHorariosDisponibles);
document.getElementById('fecha').addEventListener('change', cargarHorariosDisponibles);


const especialidadSelect = document.getElementById('especialidadSelect');

try {
  const resEsp = await fetch('http://localhost:3000/especialidades');
  const dataEsp = await resEsp.json();

  if (resEsp.ok) {
    dataEsp.data.forEach(esp => {
      const option = document.createElement('option');
      option.value = esp.Nombre; // Asegúrate de que sea 'Nombre' o como esté en tu DB
      option.textContent = esp.Nombre;
      especialidadSelect.appendChild(option);
    });
  }
} catch (error) {
  console.error('Error al cargar especialidades:', error);
}

document.getElementById('especialidadSelect').addEventListener('change', async function () {
  const especialidad = this.value;
  const selectPsicologas = document.getElementById('psicologaSelect');
  selectPsicologas.innerHTML = ''; // Limpiar opciones anteriores

  try {
    const res = await fetch('http://localhost:3000/psicologos');
    const data = await res.json();

    if (res.ok) {
      const psicologasFiltradas = data.data.filter(psicologa =>
        psicologa.especialidades && psicologa.especialidades.includes(especialidad)
      );

      if (psicologasFiltradas.length === 0) {
        const option = document.createElement('option');
        option.value = '';
        option.textContent = 'No hay psicólogas con esa especialidad';
        selectPsicologas.appendChild(option);
        return;
      }

      psicologasFiltradas.forEach(psico => {
        const option = document.createElement('option');
        option.value = psico.id;
        option.textContent = psico.nombre;
        selectPsicologas.appendChild(option);
      });
    }
  } catch (error) {
    console.error('Error al filtrar psicólogas:', error);
  }
});

document.getElementById('cita-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const nombreUsuario = document.getElementById('nombreUsuario').value.trim();
  const emailUsuario = document.getElementById('emailUsuario').value;
  const psicologaId = document.getElementById('psicologaSelect').value;
  const fecha = document.getElementById('fecha').value;
  const hora = document.getElementById('hora').value;
  const motivo = document.getElementById('motivo').value.trim();
  const mensajeDiv = document.getElementById('mensaje-cita');
  

  try {
    const response = await fetch('http://localhost:3000/citas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombreUsuario,
        emailUsuario,
        psicologaId,
        fecha,
        hora,
        motivo
      })
    });


    e.target.reset();
    document.getElementById('psicologaSelect').innerHTML = '<option value="">Selecciona una especialidad primero</option>';
    const horaSelect = document.getElementById('hora');
    horaSelect.innerHTML = '<option value="">Selecciona una hora</option>';
    horaSelect.disabled = true;
    const data = await response.json();

    if (response.ok) {
      showToast('✅ Cita agendada correctamente.', 'success');
      e.target.reset();
    } else {
      showToast(`❌ Error: ${data.message}`, 'error');
    }
  } catch (error) {
    showToast('❌ Error al conectar con el servidor.', 'error');
  }
});

function showToast(message, type = 'info') {
  const toast = document.querySelector('.toast');
  const messageEl = document.getElementById('toast-message');
  const progress = document.querySelector('.progress');
  const close = document.querySelector('.toast .close');

  // Reset classes
  toast.className = 'toast'; // remove previous type
  toast.classList.add('active', type);
  progress.classList.remove('active');

  messageEl.textContent = message;

  // Activar barra de progreso
  setTimeout(() => progress.classList.add('active'), 100);

  // Cerrar automáticamente
  const timer = setTimeout(() => {
    toast.classList.remove('active', 'success', 'error', 'info');
    progress.classList.remove('active');
  }, 5000);

  // Manual close
  close.onclick = () => {
    clearTimeout(timer);
    toast.classList.remove('active', 'success', 'error', 'info');
    progress.classList.remove('active');
  };
}
