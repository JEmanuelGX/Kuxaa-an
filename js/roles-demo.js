(function () {
  const CLAVE_ROL = 'kuxaan_rol_demo';
  const ROLES_VALIDOS = ['consumidor', 'productor', 'aliado', 'admin'];

  function leerRolGuardado() {
    try {
      const guardado = sessionStorage.getItem(CLAVE_ROL);
      return ROLES_VALIDOS.includes(guardado) ? guardado : null;
    } catch (_) {
      return null;
    }
  }

  function guardarRol(rol) {
    try {
      sessionStorage.setItem(CLAVE_ROL, rol);
    } catch (_) {}
  }

  function obtenerContextoRol() {
    const archivo = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const params = new URLSearchParams(window.location.search);
    const rolParam = (params.get('rol') || '').toLowerCase();

    let rol = leerRolGuardado();

    if (ROLES_VALIDOS.includes(rolParam)) {
      rol = rolParam;
      guardarRol(rol);
    } else if (!rol) {
      if (archivo === 'admin.html') rol = 'admin';
      else if (archivo === 'productor.html') rol = 'productor';
      else rol = 'consumidor';
      guardarRol(rol);
    } else if (archivo === 'admin.html' && rol !== 'aliado' && rol !== 'admin') {
      rol = 'admin';
      guardarRol(rol);
    } else if (archivo === 'productor.html' && rol === 'consumidor') {
      rol = 'productor';
      guardarRol(rol);
    }

    return { archivo, rol };
  }

  function construirMenuPorRol(archivo, rol) {
    const navDesktop = document.querySelector('.nav-principal');
    const navMovil = document.getElementById('menu-movil');

    const esTienda = archivo === 'index.html' || archivo === '';
    const esProd = archivo === 'productor.html';
    const esTraza = archivo === 'trazabilidad.html';
    const esAdmin = archivo === 'admin.html';

    let enlaces = [];
    let etiquetaBoton = 'Acceso interno';
    let claseBoton = 'btn-acceso-rol';

    if (rol === 'consumidor') {
      enlaces = [
        { texto: 'Tienda Preventa', href: 'index.html', activo: esTienda }
      ];
    } else if (rol === 'productor') {
      enlaces = [
        { texto: 'Tienda Preventa', href: 'index.html', activo: esTienda },
        { texto: 'Panel Productor', href: 'productor.html', activo: esProd },
        { texto: 'Etiquetas QR', href: 'trazabilidad.html?lote=LOTE-01', activo: esTraza }
      ];
      etiquetaBoton = 'Rol: Productor ▾';
      claseBoton = 'btn-acceso-rol activo-rol';
    } else if (rol === 'aliado') {
      enlaces = [
        { texto: 'Tienda Preventa', href: 'index.html', activo: esTienda },
        { texto: 'Entregas QR (Aliado)', href: 'admin.html?rol=aliado', activo: esAdmin }
      ];
      etiquetaBoton = 'Rol: Punto Aliado ▾';
      claseBoton = 'btn-acceso-rol activo-rol';
    } else {
      enlaces = [
        { texto: 'Tienda Preventa', href: 'index.html', activo: esTienda },
        { texto: 'Panel Productor', href: 'productor.html', activo: esProd },
        { texto: 'Etiquetas QR', href: 'trazabilidad.html?lote=LOTE-01', activo: esTraza },
        { texto: 'Administración', href: 'admin.html?rol=admin', activo: esAdmin }
      ];
      etiquetaBoton = 'Rol: Admin ▾';
      claseBoton = 'btn-acceso-rol activo-rol';
    }

    const htmlLinks = enlaces
      .map(e => `<a href="${e.href}" class="${e.activo ? 'activo' : ''}">${e.texto}</a>`)
      .join('');

    if (navDesktop) {
      navDesktop.innerHTML = `${htmlLinks}<button type="button" class="${claseBoton}" onclick="abrirModalRoles()">${etiquetaBoton}</button>`;
    }

    if (navMovil) {
      navMovil.innerHTML = `${htmlLinks}<button type="button" class="btn-acceso-rol-movil" onclick="abrirModalRoles()">${rol === 'consumidor' ? 'Acceso equipo / aliados (Demo)' : `${etiquetaBoton} (Cambiar)`}</button>`;
    }
  }

  function aplicarVistaRestringidaAliado() {
    document.body.classList.add('rol-aliado');
    document.title = "Kuxa'an | Tableta de Comercio Aliado (QR)";

    const barraAviso = document.querySelector('.barra-aviso span');
    if (barraAviso) {
      barraAviso.innerHTML =
        'Modo Tableta Aliada · <strong>Validación exclusiva de entregas por código QR en Chetumal</strong>';
    }

    const pill = document.querySelector('.hero-admin .status-infra-pill');
    if (pill) {
      pill.innerHTML =
        '<span class="punto-vivo"></span> Sesión Comercio Aliado · Acceso restringido solo a mostrador QR';
    }

    const titulo = document.querySelector('.hero-admin h2');
    if (titulo) {
      titulo.textContent = 'Validación de Entregas · Comercio Aliado';
    }

    const desc = document.querySelector('.hero-admin p');
    if (desc) {
      desc.textContent =
        'Escanea el código QR del comprobante de preventa del cliente para confirmar su entrega. Las finanzas internas, inventario global y rutas permanecen privados para el colectivo.';
    }
  }

  function aplicarVistaTrazabilidadPublica() {
    document.body.classList.add('trazabilidad-solo-lectura');

    const barraAviso = document.querySelector('.barra-aviso span');
    if (barraAviso) {
      barraAviso.innerHTML =
        'Pasaporte de origen verificado · <strong>Trazabilidad garantizada desde la parcela hasta Chetumal</strong>';
    }

    // Fuerza a Leaflet a reajustar el ancho del mapa al pasar de 2 columnas a 1 centrada
    setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 150);
  }

  function inyectarModalRoles(rolActual) {
    if (document.getElementById('modal-roles-kuxaan')) return;

    const roles = [
      {
        id: 'consumidor',
        titulo: 'Consumidor Final',
        sub: 'Acceso público en Chetumal',
        desc: 'Solo catálogo de preventa, seguimiento de sus pedidos y ficha limpia de origen de sus productos.',
        href: 'index.html',
        badge: 'Vista pública'
      },
      {
        id: 'productor',
        titulo: 'Productor Rural (ZAP)',
        sub: 'El Ingenio y Álvaro Obregón',
        desc: 'Alta de cosechas, modo parcela sin señal / Starlink, alertas de caducidad y generación de etiquetas QR.',
        href: 'productor.html',
        badge: 'Con clave'
      },
      {
        id: 'aliado',
        titulo: 'Punto Aliado (Tableta QR)',
        sub: 'Vista restringida de mostrador',
        desc: 'Únicamente escáner de cámara y validación de entregas. Oculta finanzas, inventario y rutas.',
        href: 'admin.html?rol=aliado',
        badge: 'Tableta QR'
      },
      {
        id: 'admin',
        titulo: 'Administración Colectivo',
        sub: 'Centro operativo Calle Cedro 119C',
        desc: 'Control total: inventario global, etiquetas QR, mapa de rutas, reparto 80/20 y simulador.',
        href: 'admin.html?rol=admin',
        badge: 'Admin'
      }
    ];

    const backdrop = document.createElement('div');
    backdrop.id = 'modal-roles-backdrop';
    backdrop.className = 'roles-backdrop';
    backdrop.onclick = cerrarModalRoles;

    const modal = document.createElement('div');
    modal.id = 'modal-roles-kuxaan';
    modal.className = 'roles-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Selector de perfiles de demostración');

    modal.innerHTML = `
      <div class="roles-modal-caja">
        <div class="roles-modal-header">
          <div>
            <span class="roles-eyebrow">Arquitectura por perfiles (RBAC)</span>
            <h3>Cambiar vista de usuario</h3>
          </div>
          <button type="button" class="btn-cerrar" onclick="cerrarModalRoles()" aria-label="Cerrar">✕</button>
        </div>

        <div class="roles-aviso-demo">
          <strong>Prototipo demostrativo sujeto a ajustes:</strong> tu sesión elegida se mantiene activa mientras navegas. Para volver a la vista pública de cliente, selecciona <strong>Consumidor Final</strong>.
        </div>

        <div class="roles-grid">
          ${roles
            .map(
              r => `
              <a
                href="${r.href}"
                class="rol-card ${rolActual === r.id ? 'actual' : ''}"
                onclick="seleccionarRolDemo('${r.id}', '${r.href}'); return false;"
              >
                <div class="rol-card-top">
                  <strong>${r.titulo}</strong>
                  <span class="rol-pill ${rolActual === r.id ? 'activo' : ''}">
                    ${rolActual === r.id ? 'Sesión activa' : r.badge}
                  </span>
                </div>
                <span class="rol-sub">${r.sub}</span>
                <p>${r.desc}</p>
              </a>
            `
            )
            .join('')}
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(modal);
  }

  window.seleccionarRolDemo = function (rolId, href) {
    guardarRol(rolId);
    window.location.href = href;
  };

  window.abrirModalRoles = function () {
    document.getElementById('menu-movil')?.classList.remove('abierto');
    document.getElementById('modal-roles-backdrop')?.classList.add('visible');
    document.getElementById('modal-roles-kuxaan')?.classList.add('abierto');
    document.body.classList.add('sin-scroll');
  };

  window.cerrarModalRoles = function () {
    document.getElementById('modal-roles-backdrop')?.classList.remove('visible');
    document.getElementById('modal-roles-kuxaan')?.classList.remove('abierto');
    document.body.classList.remove('sin-scroll');
  };

  document.addEventListener('DOMContentLoaded', () => {
    const { archivo, rol } = obtenerContextoRol();
    document.body.classList.add(`rol-${rol}`);
    construirMenuPorRol(archivo, rol);
    inyectarModalRoles(rol);

    if (archivo === 'admin.html' && rol === 'aliado') {
      aplicarVistaRestringidaAliado();
    }

    if (archivo === 'trazabilidad.html' && (rol === 'consumidor' || rol === 'aliado')) {
      aplicarVistaTrazabilidadPublica();
    }

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') cerrarModalRoles();
    });
  });
})();