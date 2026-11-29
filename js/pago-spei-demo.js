const CLAVE_PAGOS_KUXAAN = 'kuxaan_pagos_spei_v3';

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
        validado: true,
        horaValidacion: 'Jue 14:20'
    },
    'PED-102': {
        folio: 'PED-102',
        cliente: 'Carlos Méndez',
        metodo: 'Depósito en corresponsal',
        claveRastreo: 'DEP-849201',
        validado: false,
        horaValidacion: null
    },
    'PED-103': {
        folio: 'PED-103',
        cliente: 'Ana Laura Ruiz',
        metodo: 'Transferencia SPEI',
        claveRastreo: '202611284001993412',
        validado: false,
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

function asegurarRegistroPedido(folio, clienteOpcional = '') {
    const registros = obtenerRegistroPagos();
    if (!registros[folio]) {
        const sufijo = Math.floor(100000000000 + Math.random() * 900000000000);
        const inputNombre = document.getElementById('cliente-nombre')?.value?.trim();
        registros[folio] = {
            folio,
            cliente: clienteOpcional || inputNombre || 'Consumidor Local',
            metodo: metodoPagoSeleccionado,
            claveRastreo: `20261128${sufijo}`,
            validado: false,
            horaValidacion: null
        };
        guardarTodosLosPagos(registros);
    }
    return registros[folio];
}

function copiarClabeKuxaan(boton) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(DATOS_CUENTA_COLECTIVO.clabe).catch(() => {});
    }
    if (boton) {
        const original = boton.textContent;
        boton.textContent = '✓ Copiada';
        boton.style.background = '#153120';
        boton.style.color = '#ffffff';
        setTimeout(() => {
            boton.textContent = original;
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
                  style="border:1px solid #2d6a4f; background:#ffffff; color:#153120; border-radius:6px; padding:2px 8px; font-size:0.72rem; font-weight:700; cursor:pointer;">
            Copiar CLABE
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
          Conciliación en panel antes del corte: <strong>Jueves 6:00 PM</strong>
        </div>
      `;
        }
    }
}

/* ================= 1. CANASTA Y VALIDACIÓN CEP EN TIENDA (index.html) ================= */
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
        Pago Anticipado · CEP / STP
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
         style="background:#ffffff; border:1px solid #d1fae5; border-radius:8px; padding:8px 10px;">
    </div>
  `;

    contenedorCampo.insertAdjacentElement('afterend', bloque);
    seleccionarMetodoPagoKuxaan('spei');
}

function renderizarContenidoTarjetaPago(infoPago) {
    if (infoPago.validado) {
        return `
      <div style="background:#f0fdf4; border:1px solid #86efac; border-radius:10px; padding:10px 12px; text-align:left;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:4px; margin-bottom:4px;">
          <span style="font-size:0.78rem; font-weight:700; color:#166534;">✅ Pago Validado · CEP Banxico / STP</span>
          <span style="font-size:0.7rem; color:#15803d; font-weight:600;">${infoPago.horaValidacion || 'Conciliado'}</span>
        </div>
        <div style="font-size:0.74rem; color:#1f2937; line-height:1.45;">
          <div>Método: <strong>${infoPago.metodo}</strong> (0% comisión)</div>
          <div>Clave de rastreo: <span style="font-family:monospace; font-weight:700;">${infoPago.claveRastreo}</span></div>
          <div style="margin-top:3px; color:#2d6a4f;">
            80% asegurado al productor · QR habilitado para entrega el viernes sin efectivo en tienda.
          </div>
        </div>
      </div>
    `;
    }

    return `
    <div style="background:#fffbeb; border:1px solid #fcd34d; border-radius:10px; padding:10px 12px; text-align:left;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:4px; margin-bottom:6px;">
        <span style="font-size:0.78rem; font-weight:700; color:#92400e;">⏳ Pendiente de validar transferencia</span>
        <span style="font-size:0.68rem; background:#fef3c7; color:#92400e; padding:2px 6px; border-radius:6px; font-weight:700;">Corte Jue 6 PM</span>
      </div>

      <label style="display:block; font-size:0.72rem; color:#4b5563; margin-bottom:3px;">
        Clave de rastreo SPEI (CEP Banxico / STP) o referencia:
      </label>
      <input type="text" id="input-rastreo-${infoPago.folio}" value="${infoPago.claveRastreo}"
             style="width:100%; box-sizing:border-box; padding:6px 8px; border:1px solid #d1d5db; border-radius:7px; font-family:monospace; font-size:0.78rem; margin-bottom:8px; background:#ffffff;" />

      <button type="button" onclick="simularValidacionPagoKuxaan('${infoPago.folio}', this)"
              style="width:100%; padding:8px 10px; border:none; border-radius:8px; background:#153120; color:#ffffff; font-size:0.78rem; font-weight:700; cursor:pointer;">
        🔍 Verificar Clave de Rastreo (Simular CEP)
      </button>
    </div>
  `;
}

function simularValidacionPagoKuxaan(folio, boton) {
    const inputRastreo = document.getElementById(`input-rastreo-${folio}`);
    const registros = obtenerRegistroPagos();
    const actual = asegurarRegistroPedido(folio);
    const claveIngresada = inputRastreo ? inputRastreo.value.trim() : actual.claveRastreo;

    if (!claveIngresada || claveIngresada.length < 5) {
        if (typeof mostrarToast === 'function') {
            mostrarToast('Ingresa una clave de rastreo o referencia válida');
        }
        return;
    }

    if (boton) {
        boton.disabled = true;
        boton.style.opacity = '0.8';
        boton.textContent = '⏳ Verificando CEP Banxico / STP...';
    }

    setTimeout(() => {
        actual.claveRastreo = claveIngresada;
        actual.validado = true;
        actual.horaValidacion = new Date().toLocaleTimeString('es-MX', {
            hour: '2-digit',
            minute: '2-digit'
        });
        registros[folio] = actual;
        guardarTodosLosPagos(registros);

        document.querySelectorAll(`.sello-pago-kuxaan[data-folio="${folio}"]`).forEach(caja => {
            caja.innerHTML = renderizarContenidoTarjetaPago(actual);
        });

        renderizarListaConciliacionAdmin();

        if (typeof mostrarToast === 'function') {
            mostrarToast(`Pago del folio ${folio} conciliado (CEP verificado)`);
        }
    }, 900);
}

function enriquecerComprobanteConPago() {
    if (document.getElementById('tbody-inventario-admin')) return; // Solo aplica en vista tienda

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

        // Evitar duplicar si un hijo más específico ya tiene el sello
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
        sello.innerHTML = renderizarContenidoTarjetaPago(infoPago);

        contenedor.appendChild(sello);
    });
}

/* ================= 2. PANEL DE CONCILIACIÓN EN ADMIN (admin.html) ================= */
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

    const validados = lista.filter(p => p.validado).length;
    if (contadorEl) {
        contadorEl.textContent = `${validados} de ${lista.length} conciliados`;
    }

    contenedorLista.innerHTML = lista
        .map(item => {
            const esValido = item.validado;
            return `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding:12px; background:${esValido ? '#f0fdf4' : '#fffbeb'}; border:1px solid ${esValido ? '#bbf7d0' : '#fde68a'}; border-radius:12px;">
          <div style="min-width:200px; flex:1;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <strong style="font-size:0.92rem; color:#153120;">${item.folio}</strong>
              <span style="font-size:0.82rem; color:#374151;">· ${item.cliente}</span>
              <span style="font-size:0.7rem; font-weight:700; padding:2px 8px; border-radius:999px; background:#ffffff; border:1px solid #d1d5db; color:#1f2937;">
                ${item.metodo}
              </span>
            </div>
            <div style="font-size:0.76rem; color:#4b5563; margin-top:4px;">
              Rastreo CEP / Ref: <span style="font-family:monospace; font-weight:700; color:#153120;">${item.claveRastreo}</span>
              ${esValido && item.horaValidacion ? ` · Verificado ${item.horaValidacion}` : ''}
            </div>
          </div>

          <div>
            ${
                esValido
                    ? `<span style="display:inline-block; padding:6px 12px; border-radius:999px; background:#dcfce7; color:#166534; font-size:0.78rem; font-weight:700; border:1px solid #86efac;">
                    ✅ Conciliado · 0% comisión
                   </span>`
                    : `<button type="button" onclick="simularValidacionPagoKuxaan('${item.folio}', this)"
                           style="padding:7px 14px; border-radius:999px; border:none; background:#153120; color:#ffffff; font-size:0.78rem; font-weight:700; cursor:pointer;">
                    ✓ Conciliar pago en 1 clic
                   </button>`
            }
          </div>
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
          Verifica la clave de rastreo CEP Banxico / STP o aprueba depósitos en ventanilla antes de emitir el Manifiesto de Ruta.
        </p>
      </div>
      <span id="contador-conciliacion-spei"
            style="background:#f0fdf4; color:#153120; border:1px solid #bbf7d0; padding:6px 12px; border-radius:999px; font-size:0.78rem; font-weight:700;">
        1 de 3 conciliados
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

    const observador = new MutationObserver(() => {
        inyectarBloquePagoEnCanasta();
        enriquecerComprobanteConPago();
        inyectarPanelConciliacionAdmin();
    });

    observador.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class']
    });
});

window.addEventListener('storage', event => {
    if (event.key === CLAVE_PAGOS_KUXAAN) {
        renderizarListaConciliacionAdmin();
    }
});