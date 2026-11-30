const CLAVE_PAGOS_KUXAAN = 'kuxaan_pagos_spei_v5';

/* ================= CATÁLOGO DE ICONOS SVG (SIN EMOJIS · OFFLINE-FIRST) ================= */
const ICONOS_SVG_KUXAAN = {
    validado:
        '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    procesado:
        '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    pendiente:
        '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
    check:
        '<polyline points="20 6 9 17 4 12"/>',
    copiar:
        '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    ubicacion:
        '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    ruta:
        '<rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
    cosecha:
        '<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
    qr:
        '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3z"/><path d="M17 17h4v4h-4z"/><path d="M14 20h3"/>',
    alerta:
        '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
};

function iconoKuxaan(nombre, size = 15) {
    const trazos = ICONOS_SVG_KUXAAN[nombre] || ICONOS_SVG_KUXAAN.check;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0; display:inline-block; vertical-align:middle;">${trazos}</svg>`;
}

window.iconoKuxaan = iconoKuxaan;

const DATOS_CUENTA_COLECTIVO = {
    titular: 'Colectivo Utsil Koonol · Fondo Productores',
    clabe: '646180110400269185',
    clabeFormateada: '6461 8011 0400 2691 85',
    tarjetaCorresponsal: '4152 3138 9012 4410'
};

const FOLIOS_INICIALES_SPEI = {
    'PED-101': {
        folio: 'PED-101',
        cliente: 'Sofía Martínez',
        metodo: 'Transferencia SPEI',
        claveRastreo: '202611284001482910',
        estado: 'validado',
        horaCaptura: 'Jue 13:45',
        horaValidacion: 'Jue 14:20'
    },
    'PED-102': {
        folio: 'PED-102',
        cliente: 'Carlos Méndez',
        metodo: 'Depósito en corresponsal',
        claveRastreo: 'DEP-849201',
        estado: 'procesado',
        horaCaptura: 'Jue 15:10',
        horaValidacion: null
    },
    'PED-103': {
        folio: 'PED-103',
        cliente: 'Ana Laura Ruiz',
        metodo: 'Transferencia SPEI',
        claveRastreo: '',
        estado: 'pendiente_referencia',
        horaCaptura: null,
        horaValidacion: null
    }
};

let metodoPagoSeleccionado = 'Transferencia SPEI';

function obtenerRegistroPagos() {
    try {
        const raw = localStorage.getItem(CLAVE_PAGOS_KUXAAN);
        if (!raw) {
            localStorage.setItem(CLAVE_PAGOS_KUXAAN, JSON.stringify(FOLIOS_INICIALES_SPEI));
            return { ...FOLIOS_INICIALES_SPEI };
        }
        return JSON.parse(raw);
    } catch (_) {
        return { ...FOLIOS_INICIALES_SPEI };
    }
}

function guardarTodosLosPagos(registros) {
    try {
        localStorage.setItem(CLAVE_PAGOS_KUXAAN, JSON.stringify(registros));
    } catch (_) {}
}

function asegurarRegistroPedido(folio) {
    const registros = obtenerRegistroPagos();
    if (!registros[folio]) {
        const inputNombre = document.getElementById('cliente-nombre')?.value?.trim();
        const inputRefCanasta = document.getElementById('input-referencia-canasta')?.value?.trim();

        registros[folio] = {
            folio,
            cliente: inputNombre || 'Consumidor Local',
            metodo: metodoPagoSeleccionado,
            claveRastreo: inputRefCanasta || '',
            estado: inputRefCanasta ? 'procesado' : 'pendiente_referencia',
            horaCaptura: inputRefCanasta
                ? new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
                : null,
            horaValidacion: null
        };

        if (inputRefCanasta) {
            const campo = document.getElementById('input-referencia-canasta');
            if (campo) campo.value = '';
        }

        guardarTodosLosPagos(registros);
    }
    return registros[folio];
}

function copiarClabeKuxaan(boton) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(DATOS_CUENTA_COLECTIVO.clabe).catch(() => {});
    }
    if (boton) {
        const htmlOriginal = boton.innerHTML;
        boton.innerHTML = `${iconoKuxaan('check', 13)} <span>Copiada</span>`;
        boton.style.background = '#153120';
        boton.style.color = '#ffffff';
        setTimeout(() => {
            boton.innerHTML = htmlOriginal;
            boton.style.background = '#ffffff';
            boton.style.color = '#153120';
        }, 1600);
    }
    if (typeof mostrarToast === 'function') {
        mostrarToast('CLABE del Colectivo copiada (0% comisión bancaria)');
    }
}

function seleccionarMetodoPagoKuxaan(tipo) {
    const btnSpei = document.getElementById('btn-metodo-spei');
    const btnDep = document.getElementById('btn-metodo-dep');
    const cajaDatos = document.getElementById('caja-datos-transferencia-kuxaan');

    if (tipo === 'spei') {
        metodoPagoSeleccionado = 'Transferencia SPEI';
        if (btnSpei) {
            btnSpei.style.background = '#153120';
            btnSpei.style.color = '#ffffff';
            btnSpei.style.borderColor = '#153120';
        }
        if (btnDep) {
            btnDep.style.background = '#ffffff';
            btnDep.style.color = '#1f2937';
            btnDep.style.borderColor = '#d1d5db';
        }
        if (cajaDatos) {
            cajaDatos.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px;">
          <span style="font-size:0.74rem; color:#4b5563;">CLABE Interbancaria (STP):</span>
          <button type="button" onclick="copiarClabeKuxaan(this)"
                  style="display:inline-flex; align-items:center; gap:4px; border:1px solid #2d6a4f; background:#ffffff; color:#153120; border-radius:6px; padding:2px 8px; font-size:0.72rem; font-weight:700; cursor:pointer;">
            ${iconoKuxaan('copiar', 12)} <span>Copiar CLABE</span>
          </button>
        </div>
        <div style="font-family:monospace; font-size:0.86rem; font-weight:700; color:#153120; word-break:break-all;">
          ${DATOS_CUENTA_COLECTIVO.clabeFormateada}
        </div>
        <div style="font-size:0.72rem; color:#374151; margin-top:3px;">
          Titular: <strong>${DATOS_CUENTA_COLECTIVO.titular}</strong>
        </div>
      `;
        }
    } else {
        metodoPagoSeleccionado = 'Depósito en corresponsal';
        if (btnDep) {
            btnDep.style.background = '#153120';
            btnDep.style.color = '#ffffff';
            btnDep.style.borderColor = '#153120';
        }
        if (btnSpei) {
            btnSpei.style.background = '#ffffff';
            btnSpei.style.color = '#1f2937';
            btnSpei.style.borderColor = '#d1d5db';
        }
        if (cajaDatos) {
            cajaDatos.innerHTML = `
        <div style="font-size:0.74rem; color:#4b5563; margin-bottom:2px;">
          Tarjeta para depósito en ventanilla / corresponsal:
        </div>
        <div style="font-family:monospace; font-size:0.86rem; font-weight:700; color:#153120;">
          ${DATOS_CUENTA_COLECTIVO.tarjetaCorresponsal}
        </div>
        <div style="font-size:0.72rem; color:#374151; margin-top:3px;">
          Registra tu referencia; pasará a estado <strong>Procesado</strong> hasta validación de Admin.
        </div>
      `;
        }
    }
}

/* ================= 1. CANASTA Y CAPTURA DE REFERENCIA (CLIENTE) ================= */
function inyectarBloquePagoEnCanasta() {
    const inputNombre = document.getElementById('cliente-nombre');
    if (!inputNombre || document.getElementById('bloque-pago-spei-kuxaan')) return;

    const contenedorCampo = inputNombre.closest('div') || inputNombre.parentElement;
    if (!contenedorCampo) return;

    const bloque = document.createElement('div');
    bloque.id = 'bloque-pago-spei-kuxaan';
    bloque.style.cssText =
        'margin:12px 0; padding:12px; background:#f0fdf4; border:1px solid #bbf7d0; border-radius:12px;';

    bloque.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
      <span style="font-size:0.75rem; font-weight:700; color:#153120; text-transform:uppercase; letter-spacing:0.04em;">
        Pago Anticipado · Sin Pasarela
      </span>
      <span style="font-size:0.7rem; font-weight:700; background:#dcfce7; color:#166534; padding:2px 8px; border-radius:999px;">
        0% comisión bancaria
      </span>
    </div>

    <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:8px;">
      <button type="button" id="btn-metodo-spei" onclick="seleccionarMetodoPagoKuxaan('spei')"
              style="padding:7px 6px; border-radius:8px; border:1px solid #153120; background:#153120; color:#ffffff; font-size:0.75rem; font-weight:700; cursor:pointer;">
        Transferencia SPEI
      </button>
      <button type="button" id="btn-metodo-dep" onclick="seleccionarMetodoPagoKuxaan('deposito')"
              style="padding:7px 6px; border-radius:8px; border:1px solid #d1d5db; background:#ffffff; color:#1f2937; font-size:0.75rem; font-weight:700; cursor:pointer;">
        Ventanilla / Depósito
      </button>
    </div>

    <div id="caja-datos-transferencia-kuxaan"
         style="background:#ffffff; border:1px solid #d1fae5; border-radius:8px; padding:8px 10px; margin-bottom:8px;">
    </div>

    <div>
      <label for="input-referencia-canasta" style="display:block; font-size:0.73rem; font-weight:700; color:#153120; margin-bottom:3px;">
        Referencia / Clave de rastreo de tu pago:
      </label>
      <input type="text" id="input-referencia-canasta" placeholder="Ej. 202611284001482910"
             style="width:100%; box-sizing:border-box; padding:7px 9px; border:1px solid #86efac; border-radius:8px; font-family:monospace; font-size:0.78rem; background:#ffffff;" />
      <span style="display:block; font-size:0.69rem; color:#4b5563; margin-top:3px;">
        Al registrar tu referencia, el pedido queda en estado <strong>Procesado</strong> hasta que Administración lo valide.
      </span>
    </div>
  `;

    contenedorCampo.insertAdjacentElement('afterend', bloque);
    seleccionarMetodoPagoKuxaan('spei');
}

function renderizarContenidoTarjetaCliente(infoPago, forzarEdicion = false) {
    if (infoPago.estado === 'validado' && !forzarEdicion) {
        return `
      <div style="background:#f0fdf4; border:1px solid #86efac; border-radius:10px; padding:10px 12px; text-align:left;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:4px; margin-bottom:4px;">
          <span style="display:inline-flex; align-items:center; gap:5px; font-size:0.78rem; font-weight:700; color:#166534;">
            ${iconoKuxaan('validado', 15)} <span>Validado por Administración</span>
          </span>
          <span style="font-size:0.7rem; color:#15803d; font-weight:600;">${infoPago.horaValidacion || 'Confirmado'}</span>
        </div>
        <div style="font-size:0.74rem; color:#1f2937; line-height:1.45;">
          <div>Método: <strong>${infoPago.metodo}</strong> (0% comisión)</div>
          <div>Referencia verificada: <span style="font-family:monospace; font-weight:700; word-break:break-all;">${infoPago.claveRastreo}</span></div>
          <div style="margin-top:3px; color:#2d6a4f;">
            80% asegurado al productor · QR habilitado para entrega el viernes sin cobro en tienda.
          </div>
        </div>
      </div>
    `;
    }

    if (infoPago.estado === 'procesado' && !forzarEdicion) {
        return `
      <div style="background:#eff6ff; border:1px solid #93c5fd; border-radius:10px; padding:10px 12px; text-align:left;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:4px; margin-bottom:4px;">
          <span style="display:inline-flex; align-items:center; gap:5px; font-size:0.78rem; font-weight:700; color:#1e40af;">
            ${iconoKuxaan('procesado', 15)} <span>Estado: Procesado · Pendiente de validación</span>
          </span>
          <span style="font-size:0.68rem; background:#dbeafe; color:#1e40af; padding:2px 6px; border-radius:6px; font-weight:700;">
            ${infoPago.horaCaptura || 'Registrado'}
          </span>
        </div>
        <div style="font-size:0.74rem; color:#1f2937; line-height:1.45;">
          <div>Referencia capturada: <span style="font-family:monospace; font-weight:700; color:#153120; word-break:break-all;">${infoPago.claveRastreo}</span></div>
          <div style="color:#4b5563; margin-top:2px;">
            Tu pago está <strong>Procesado</strong>. Administración lo validará en cuenta antes del cierre del jueves 6:00 PM.
          </div>
          <button type="button" onclick="habilitarEdicionReferenciaCliente('${infoPago.folio}')"
                  style="margin-top:6px; border:none; background:none; color:#1d4ed8; text-decoration:underline; font-size:0.72rem; font-weight:600; cursor:pointer; padding:0;">
            Editar referencia
          </button>
        </div>
      </div>
    `;
    }

    return `
    <div style="background:#fffbeb; border:1px solid #fcd34d; border-radius:10px; padding:10px 12px; text-align:left;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:4px; margin-bottom:6px;">
        <span style="display:inline-flex; align-items:center; gap:5px; font-size:0.78rem; font-weight:700; color:#92400e;">
          ${iconoKuxaan('pendiente', 15)} <span>Registra tu referencia de pago</span>
        </span>
        <span style="font-size:0.68rem; background:#fef3c7; color:#92400e; padding:2px 6px; border-radius:6px; font-weight:700;">Corte Jue 6 PM</span>
      </div>

      <label for="input-rastreo-${infoPago.folio}" style="display:block; font-size:0.72rem; color:#4b5563; margin-bottom:3px;">
        Captura la clave de rastreo SPEI o folio de depósito para pasar a <strong>Procesado</strong>:
      </label>
      <input type="text" id="input-rastreo-${infoPago.folio}" value="${infoPago.claveRastreo || ''}"
             placeholder="Ej. 202611284001993412"
             style="width:100%; box-sizing:border-box; padding:7px 9px; border:1px solid #d1d5db; border-radius:7px; font-family:monospace; font-size:0.78rem; margin-bottom:8px; background:#ffffff;" />

      <button type="button" onclick="capturarReferenciaClienteKuxaan('${infoPago.folio}')"
              style="width:100%; padding:8px 10px; border:none; border-radius:8px; background:#153120; color:#ffffff; font-size:0.78rem; font-weight:700; cursor:pointer;">
        Registrar referencia (Marcar como Procesado)
      </button>
    </div>
  `;
}

function habilitarEdicionReferenciaCliente(folio) {
    const infoPago = asegurarRegistroPedido(folio);
    document.querySelectorAll(`.sello-pago-kuxaan[data-folio="${folio}"]`).forEach(caja => {
        caja.innerHTML = renderizarContenidoTarjetaCliente(infoPago, true);
    });
}

function capturarReferenciaClienteKuxaan(folio) {
    const inputRastreo = document.getElementById(`input-rastreo-${folio}`);
    const claveIngresada = (inputRastreo?.value || '').trim();

    if (!claveIngresada || claveIngresada.length < 5) {
        if (typeof mostrarToast === 'function') {
            mostrarToast('Ingresa una referencia válida de al menos 5 caracteres');
        }
        return;
    }

    const registros = obtenerRegistroPagos();
    const actual = asegurarRegistroPedido(folio);
    actual.claveRastreo = claveIngresada;
    actual.estado = 'procesado';
    actual.horaCaptura = new Date().toLocaleTimeString('es-MX', {
        hour: '2-digit',
        minute: '2-digit'
    });

    registros[folio] = actual;
    guardarTodosLosPagos(registros);

    document.querySelectorAll(`.sello-pago-kuxaan[data-folio="${folio}"]`).forEach(caja => {
        caja.innerHTML = renderizarContenidoTarjetaCliente(actual, false);
    });

    renderizarListaConciliacionAdmin();

    if (typeof mostrarToast === 'function') {
        mostrarToast(`Folio ${folio} en estado Procesado · Listo para validación de Admin`);
    }
}

/* ================= 2. VALIDACIÓN EXCLUSIVA DEL ADMINISTRADOR ================= */
function validarPagoDesdeAdmin(folio, boton) {
    const registros = obtenerRegistroPagos();
    const actual = asegurarRegistroPedido(folio);

    if (!actual.claveRastreo) {
        const manual = window.prompt(
            `El cliente aún no registró referencia para ${folio}. Ingresa la referencia verificada:`,
            `SPEI-${Math.floor(100000 + Math.random() * 900000)}`
        );
        if (!manual || !manual.trim()) return;
        actual.claveRastreo = manual.trim();
    }

    if (boton) {
        boton.disabled = true;
        boton.textContent = 'Validando...';
    }

    actual.estado = 'validado';
    actual.horaValidacion = new Date().toLocaleTimeString('es-MX', {
        hour: '2-digit',
        minute: '2-digit'
    });

    registros[folio] = actual;
    guardarTodosLosPagos(registros);

    renderizarListaConciliacionAdmin();

    document.querySelectorAll(`.sello-pago-kuxaan[data-folio="${folio}"]`).forEach(caja => {
        caja.innerHTML = renderizarContenidoTarjetaCliente(actual, false);
    });

    if (typeof mostrarToast === 'function') {
        mostrarToast(`Folio ${folio} validado por Administración`);
    }
}

function enriquecerComprobanteConPago() {
    if (document.getElementById('tbody-inventario-admin')) return;

    const posiblesCajas = document.querySelectorAll('div, section, article');
    posiblesCajas.forEach(contenedor => {
        if (!contenedor || contenedor.offsetParent === null) return;
        if (contenedor.id === 'panel-conciliacion-spei-admin') return;
        if (contenedor.closest('#panel-conciliacion-spei-admin')) return;
        if (contenedor.querySelector('.sello-pago-kuxaan')) return;

        const texto = contenedor.textContent || '';
        if (texto.length > 950) return;

        const matchFolio = texto.match(/PED-\d+/);
        if (!matchFolio) return;

        const tieneContextoRecibo =
            /comprobante|recibo|recolecci[oó]n|total|punto|estado|qr/i.test(texto) ||
            contenedor.querySelector('canvas, img[src*="qr"], img[alt*="QR"]');

        if (!tieneContextoRecibo) return;

        const hijosConFolio = Array.from(contenedor.querySelectorAll('div, section')).some(
            hijo => hijo !== contenedor && /PED-\d+/.test(hijo.textContent || '') && hijo.textContent.length < 700
        );
        if (hijosConFolio) return;

        const folio = matchFolio[0];
        const infoPago = asegurarRegistroPedido(folio);

        const sello = document.createElement('div');
        sello.className = 'sello-pago-kuxaan';
        sello.setAttribute('data-folio', folio);
        sello.style.marginTop = '10px';
        sello.innerHTML = renderizarContenidoTarjetaCliente(infoPago, false);

        contenedor.appendChild(sello);
    });
}

function sincronizarFoliosDesdePedidosGuardados() {
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (!key || !key.toLowerCase().includes('kuxaan')) continue;
            const val = localStorage.getItem(key) || '';
            const matches = val.match(/PED-\d+/g);
            if (matches) {
                matches.forEach(folio => asegurarRegistroPedido(folio));
            }
        }
    } catch (_) {}
}

function renderizarListaConciliacionAdmin() {
    const contenedorLista = document.getElementById('lista-conciliacion-spei-admin');
    const contadorEl = document.getElementById('contador-conciliacion-spei');
    if (!contenedorLista) return;

    sincronizarFoliosDesdePedidosGuardados();
    const registros = obtenerRegistroPagos();
    const lista = Object.values(registros);

    const validados = lista.filter(p => p.estado === 'validado').length;
    if (contadorEl) {
        contadorEl.textContent = `${validados} de ${lista.length} validados`;
    }

    contenedorLista.innerHTML = lista
        .map(item => {
            if (item.estado === 'validado') {
                return `
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding:12px; background:#f0fdf4; border:1px solid #bbf7d0; border-radius:12px;">
            <div style="min-width:200px; flex:1;">
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <strong style="font-size:0.92rem; color:#153120;">${item.folio}</strong>
                <span style="font-size:0.82rem; color:#374151;">· ${item.cliente}</span>
                <span style="font-size:0.7rem; font-weight:700; padding:2px 8px; border-radius:999px; background:#ffffff; border:1px solid #d1d5db; color:#1f2937;">
                  ${item.metodo}
                </span>
              </div>
              <div style="font-size:0.76rem; color:#4b5563; margin-top:4px;">
                Referencia verificada: <span style="font-family:monospace; font-weight:700; color:#153120; word-break:break-all;">${item.claveRastreo}</span>
                ${item.horaValidacion ? ` · Validado ${item.horaValidacion}` : ''}
              </div>
            </div>
            <span style="display:inline-flex; align-items:center; gap:5px; padding:6px 12px; border-radius:999px; background:#dcfce7; color:#166534; font-size:0.78rem; font-weight:700; border:1px solid #86efac;">
              ${iconoKuxaan('validado', 14)} <span>Validado · 0% comisión</span>
            </span>
          </div>
        `;
            }

            if (item.estado === 'procesado') {
                return `
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding:12px; background:#eff6ff; border:1px solid #93c5fd; border-radius:12px;">
            <div style="min-width:200px; flex:1;">
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <strong style="font-size:0.92rem; color:#153120;">${item.folio}</strong>
                <span style="font-size:0.82rem; color:#374151;">· ${item.cliente}</span>
                <span style="display:inline-flex; align-items:center; gap:4px; font-size:0.7rem; font-weight:700; padding:2px 8px; border-radius:999px; background:#dbeafe; color:#1e40af;">
                  ${iconoKuxaan('procesado', 12)} <span>Procesado · Por validar</span>
                </span>
              </div>
              <div style="font-size:0.76rem; color:#1f2937; margin-top:4px;">
                Referencia enviada por cliente: <span style="font-family:monospace; font-weight:700; color:#153120; word-break:break-all;">${item.claveRastreo}</span>
                ${item.horaCaptura ? ` · Registrado ${item.horaCaptura}` : ''}
              </div>
            </div>
            <button type="button" onclick="validarPagoDesdeAdmin('${item.folio}', this)"
                    style="display:inline-flex; align-items:center; gap:5px; padding:8px 14px; border-radius:999px; border:none; background:#153120; color:#ffffff; font-size:0.78rem; font-weight:700; cursor:pointer;">
              ${iconoKuxaan('check', 14)} <span>Validar pago</span>
            </button>
          </div>
        `;
            }

            return `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding:12px; background:#fffbeb; border:1px solid #fde68a; border-radius:12px;">
          <div style="min-width:200px; flex:1;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <strong style="font-size:0.92rem; color:#153120;">${item.folio}</strong>
              <span style="font-size:0.82rem; color:#374151;">· ${item.cliente}</span>
              <span style="display:inline-flex; align-items:center; gap:4px; font-size:0.7rem; font-weight:700; padding:2px 8px; border-radius:999px; background:#fef3c7; color:#92400e;">
                ${iconoKuxaan('pendiente', 12)} <span>Sin referencia aún</span>
              </span>
            </div>
            <div style="font-size:0.75rem; color:#4b5563; margin-top:4px;">
              En espera de que el cliente capture su referencia para pasar a estado Procesado.
            </div>
          </div>
          <button type="button" onclick="validarPagoDesdeAdmin('${item.folio}', this)"
                  style="padding:7px 13px; border-radius:999px; border:1px solid #92400e; background:#ffffff; color:#92400e; font-size:0.76rem; font-weight:700; cursor:pointer;">
            Registrar manual
          </button>
        </div>
      `;
        })
        .join('');
}

function inyectarPanelConciliacionAdmin() {
    const tablaInv = document.getElementById('tbody-inventario-admin');
    if (!tablaInv || document.getElementById('panel-conciliacion-spei-admin')) return;

    const seccionInventario = tablaInv.closest('section, article, .tarjeta, .card') || tablaInv.parentElement;
    if (!seccionInventario || !seccionInventario.parentElement) return;

    const panel = document.createElement('section');
    panel.id = 'panel-conciliacion-spei-admin';
    panel.style.cssText =
        'background:#ffffff; border:1px solid #e5e7eb; border-radius:20px; padding:20px; margin:20px auto; max-width:1120px; box-shadow:0 8px 24px rgba(21,49,32,0.06);';

    panel.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
      <div>
        <span style="font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:#92400e;">
          CERO COMISIONES BANCARIAS · CORTE JUEVES 6:00 PM
        </span>
        <h2 style="margin:3px 0 4px; font-size:1.35rem; color:#153120;">
          Conciliación de Pagos SPEI y Corresponsal
        </h2>
        <p style="margin:0; font-size:0.84rem; color:#4b5563;">
          Revisa los pedidos en estado <strong>Procesado</strong> y valida sus referencias de pago antes de generar el Manifiesto de Carga.
        </p>
      </div>
      <span id="contador-conciliacion-spei"
            style="background:#f0fdf4; color:#153120; border:1px solid #bbf7d0; padding:6px 12px; border-radius:999px; font-size:0.78rem; font-weight:700;">
        1 de 3 validados
      </span>
    </div>

    <div id="lista-conciliacion-spei-admin" style="display:grid; gap:10px;"></div>
  `;

    seccionInventario.parentElement.insertBefore(panel, seccionInventario);
    renderizarListaConciliacionAdmin();
}

document.addEventListener('DOMContentLoaded', () => {
    inyectarBloquePagoEnCanasta();
    inyectarPanelConciliacionAdmin();

    let debounceObs = null;
    const observador = new MutationObserver(() => {
        clearTimeout(debounceObs);
        debounceObs = setTimeout(() => {
            inyectarBloquePagoEnCanasta();
            enriquecerComprobanteConPago();
            inyectarPanelConciliacionAdmin();
        }, 150);
    });

    observador.observe(document.body, {
        childList: true,
        subtree: true
    });
});

window.addEventListener('storage', event => {
    if (event.key === CLAVE_PAGOS_KUXAAN) {
        renderizarListaConciliacionAdmin();
        const registros = obtenerRegistroPagos();
        Object.values(registros).forEach(info => {
            document.querySelectorAll(`.sello-pago-kuxaan[data-folio="${info.folio}"]`).forEach(caja => {
                caja.innerHTML = renderizarContenidoTarjetaCliente(info, false);
            });
        });
    }
});