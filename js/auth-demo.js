const CLAVE_SESION_KUXAAN = 'kuxaan_sesion_demo_v1';

const USUARIOS_DEMO_KUXAAN = {
    cliente: {
        rol: 'cliente',
        etiquetaRol: 'Cliente',
        nombre: 'Sofía Martínez',
        usuario: 'cliente@kuxaan.mx',
        clave: '1234',
        destino: 'index.html'
    },
    productor: {
        rol: 'productor',
        etiquetaRol: 'Productor',
        nombre: 'Don Aurelio C.',
        usuario: 'productor@kuxaan.mx',
        clave: '1234',
        destino: 'productor.html'
    },
    admin: {
        rol: 'admin',
        etiquetaRol: 'Admin / Aliado',
        nombre: 'Utsil Koonol',
        usuario: 'admin@kuxaan.mx',
        clave: '1234',
        destino: 'admin.html'
    }
};

function obtenerSesionDemo() {
    try {
        const raw = localStorage.getItem(CLAVE_SESION_KUXAAN);
        return raw ? JSON.parse(raw) : null;
    } catch (_) {
        return null;
    }
}

function guardarSesionDemo(usuarioObj) {
    try {
        localStorage.setItem(CLAVE_SESION_KUXAAN, JSON.stringify(usuarioObj));
    } catch (_) {}
}

function cerrarSesionDemo() {
    try {
        localStorage.removeItem(CLAVE_SESION_KUXAAN);
    } catch (_) {}
    cerrarModalAuthDemo();
    actualizarBotonAuthHeader();
    if (typeof mostrarToast === 'function') {
        mostrarToast('Sesión demo cerrada. Navegación libre activa.');
    }
}

function iniciarSesionPorRol(rolKey, redirigir = true) {
    const perfil = USUARIOS_DEMO_KUXAAN[rolKey];
    if (!perfil) return;

    guardarSesionDemo(perfil);
    cerrarModalAuthDemo();
    actualizarBotonAuthHeader();

    if (redirigir) {
        const paginaActual = window.location.pathname.split('/').pop() || 'index.html';
        if (paginaActual !== perfil.destino) {
            window.location.href = perfil.destino;
            return;
        }
    }

    aplicarDatosSesionEnVista();
    if (typeof mostrarToast === 'function') {
        mostrarToast(`Sesión demo activa: ${perfil.etiquetaRol} (${perfil.nombre})`);
    }
}

function procesarLoginFormulario(event) {
    event.preventDefault();
    const userInput = (document.getElementById('auth-demo-user')?.value || '').trim().toLowerCase();
    const passInput = (document.getElementById('auth-demo-pass')?.value || '').trim();
    const errorEl = document.getElementById('auth-demo-error');

    const encontrado = Object.values(USUARIOS_DEMO_KUXAAN).find(
        u => (u.usuario.toLowerCase() === userInput || u.rol === userInput) && u.clave === passInput
    );

    if (!encontrado) {
        if (errorEl) {
            errorEl.textContent = 'Credenciales inválidas. Usa cliente@kuxaan.mx, productor@kuxaan.mx o admin@kuxaan.mx (clave: 1234).';
            errorEl.style.display = 'block';
        }
        return;
    }

    iniciarSesionPorRol(encontrado.rol, true);
}

function autocompletarCredenciales(rolKey) {
    const perfil = USUARIOS_DEMO_KUXAAN[rolKey];
    const userEl = document.getElementById('auth-demo-user');
    const passEl = document.getElementById('auth-demo-pass');
    const errorEl = document.getElementById('auth-demo-error');
    if (userEl && perfil) userEl.value = perfil.usuario;
    if (passEl && perfil) passEl.value = perfil.clave;
    if (errorEl) errorEl.style.display = 'none';
}

function asegurarModalAuthDemo() {
    if (document.getElementById('modal-auth-demo')) return;

    document.body.insertAdjacentHTML('beforeend', `
    <div id="modal-auth-demo" role="dialog" aria-modal="true" aria-label="Acceso demo Kuxa'an"
         onclick="if(event.target===this) cerrarModalAuthDemo();"
         style="display:none; position:fixed; inset:0; background:rgba(15,29,20,0.68); z-index:10000; align-items:center; justify-content:center; padding:16px;">
      <div style="background:#ffffff; border-radius:18px; max-width:460px; width:100%; padding:24px; box-shadow:0 24px 48px rgba(0,0,0,0.28); border:1px solid #d1fae5; position:relative;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:14px;">
          <div>
            <span style="font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:#2d6a4f;">Acceso Opcional · Solo Demostración</span>
            <h3 style="margin:2px 0 0; font-size:1.3rem; color:#153120;">Iniciar sesión en Kuxa'an</h3>
          </div>
         <button type="button" onclick="cerrarModalAuthDemo()" aria-label="Cerrar"
        style="display:inline-flex; align-items:center; justify-content:center; border:none; background:#f3f4f6; border-radius:8px; padding:6px 8px; cursor:pointer; color:#111827;">
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
</button>
        </div>

        <p style="font-size:0.84rem; color:#4b5563; margin:0 0 12px;">
          El flujo es libre; usa este panel únicamente si deseas simular el inicio de sesión de un perfil:
        </p>

        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; margin-bottom:14px;">
          <button type="button" onclick="iniciarSesionPorRol('cliente')"
                  style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:10px; padding:9px 6px; cursor:pointer; text-align:center;">
            <strong style="display:block; font-size:0.82rem; color:#153120;">Cliente</strong>
            <span style="font-size:0.7rem; color:#2d6a4f;">Tienda</span>
          </button>
          <button type="button" onclick="iniciarSesionPorRol('productor')"
                  style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:10px; padding:9px 6px; cursor:pointer; text-align:center;">
            <strong style="display:block; font-size:0.82rem; color:#153120;">Productor</strong>
            <span style="font-size:0.7rem; color:#2d6a4f;">Parcela</span>
          </button>
          <button type="button" onclick="iniciarSesionPorRol('admin')"
                  style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:10px; padding:9px 6px; cursor:pointer; text-align:center;">
            <strong style="display:block; font-size:0.82rem; color:#153120;">Admin</strong>
            <span style="font-size:0.7rem; color:#2d6a4f;">Ruta y QR</span>
          </button>
        </div>

        <form onsubmit="procesarLoginFormulario(event)" style="display:grid; gap:10px;">
          <div>
            <label for="auth-demo-user" style="display:block; font-size:0.78rem; font-weight:600; color:#1f2937; margin-bottom:3px;">Usuario o correo</label>
            <input id="auth-demo-user" type="text" value="cliente@kuxaan.mx" required
                   style="width:100%; box-sizing:border-box; padding:9px 11px; border:1px solid #d1d5db; border-radius:9px; font-size:0.88rem;" />
          </div>
          <div>
            <label for="auth-demo-pass" style="display:block; font-size:0.78rem; font-weight:600; color:#1f2937; margin-bottom:3px;">PIN / Contraseña</label>
            <input id="auth-demo-pass" type="password" value="1234" required
                   style="width:100%; box-sizing:border-box; padding:9px 11px; border:1px solid #d1d5db; border-radius:9px; font-size:0.88rem;" />
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; font-size:0.72rem; color:#4b5563;">
            <div>
              <span>Rellenar: </span>
              <button type="button" onclick="autocompletarCredenciales('cliente')" style="border:none; background:none; color:#2d6a4f; text-decoration:underline; cursor:pointer; padding:0;">Cliente</button> ·
              <button type="button" onclick="autocompletarCredenciales('productor')" style="border:none; background:none; color:#2d6a4f; text-decoration:underline; cursor:pointer; padding:0;">Productor</button> ·
              <button type="button" onclick="autocompletarCredenciales('admin')" style="border:none; background:none; color:#2d6a4f; text-decoration:underline; cursor:pointer; padding:0;">Admin</button>
            </div>
            <button type="button" onclick="cerrarSesionDemo()" style="border:none; background:none; color:#991b1b; text-decoration:underline; cursor:pointer; padding:0;">Cerrar sesión</button>
          </div>

          <p id="auth-demo-error" style="display:none; margin:0; font-size:0.78rem; color:#b91c1c; background:#fef2f2; padding:7px 10px; border-radius:8px;"></p>

          <button type="submit" class="btn btn-primario" style="width:100%; padding:10px; margin-top:2px;">
            Validar e ingresar
          </button>
        </form>
      </div>
    </div>
  `);
}

function abrirModalAuthDemo(rolSugerido) {
    asegurarModalAuthDemo();
    if (rolSugerido) autocompletarCredenciales(rolSugerido);
    const modal = document.getElementById('modal-auth-demo');
    if (modal) modal.style.display = 'flex';
}

function cerrarModalAuthDemo() {
    const modal = document.getElementById('modal-auth-demo');
    if (modal) modal.style.display = 'none';
}

function actualizarBotonAuthHeader() {
    const sesion = obtenerSesionDemo();
    const textoBtn = sesion ? `${sesion.etiquetaRol}: ${sesion.nombre.split(' ')[0]}` : 'Iniciar sesión';

    const iconoLlave = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;"><circle cx="16.5" cy="7.5" r="4.2"/><line x1="13.5" y1="10.5" x2="4.5" y2="19.5"/><line x1="8.8" y1="15.2" x2="11.5" y2="17.9"/><line x1="6.0" y1="18.0" x2="8.7" y2="20.7"/></svg>`;
    const iconoUsuario = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;

    const contenidoBoton = sesion
        ? `${iconoUsuario} <span>${textoBtn}</span>`
        : `${iconoLlave} <span>Iniciar sesión</span>`;

    let btnHeader = document.getElementById('btn-auth-demo-header');
    if (!btnHeader) {
        const header = document.getElementById('encabezado-principal');
        const contenedorDestino =
            header?.querySelector('.nav-acciones') ||
            header?.querySelector('.header-acciones') ||
            header?.querySelector('.contenedor');

        if (contenedorDestino) {
            btnHeader = document.createElement('button');
            btnHeader.id = 'btn-auth-demo-header';
            btnHeader.type = 'button';
            btnHeader.className = 'btn btn-qr';
            btnHeader.style.cssText = 'display:inline-flex; align-items:center; justify-content:center; gap:6px; font-size:0.8rem; padding:0.45rem 0.8rem; white-space:nowrap;';
            contenedorDestino.appendChild(btnHeader);
        }
    }

    if (btnHeader) {
        btnHeader.innerHTML = contenidoBoton;
        btnHeader.onclick = () => abrirModalAuthDemo(sesion?.rol || 'cliente');
    }

    const menuMovil = document.getElementById('menu-movil');
    let btnMovil = document.getElementById('btn-auth-demo-movil');
    if (menuMovil && !btnMovil) {
        btnMovil = document.createElement('button');
        btnMovil.id = 'btn-auth-demo-movil';
        btnMovil.type = 'button';
        btnMovil.className = 'btn btn-qr';
        btnMovil.style.cssText = 'display:inline-flex; align-items:center; justify-content:center; gap:6px; width:100%; margin-top:8px;';
        menuMovil.appendChild(btnMovil);
    }

    if (btnMovil) {
        btnMovil.innerHTML = contenidoBoton;
        btnMovil.onclick = () => abrirModalAuthDemo(sesion?.rol || 'cliente');
    }
}

function aplicarDatosSesionEnVista() {
    const sesion = obtenerSesionDemo();
    if (sesion?.rol === 'cliente') {
        const inputCliente = document.getElementById('cliente-nombre');
        if (inputCliente && !inputCliente.value.trim()) {
            inputCliente.value = sesion.nombre;
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    actualizarBotonAuthHeader();
    aplicarDatosSesionEnVista();
});