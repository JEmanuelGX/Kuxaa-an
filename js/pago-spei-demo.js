const CLAVE_PAGOS_KUXAAN = 'kuxaan_pagos_spei_v2';

const DATOS_CUENTA_COLECTIVO = {
    titular: 'Colectivo Utsil Koonol · Fondo Productores',
    clabe: '646180110400269185',
    clabeFormateada: '6461 8011 0400 2691 85',
    tarjetaCorresponsal: '4152 3138 9012 4410'
};

let metodoPagoSeleccionado = 'Transferencia SPEI';

function obtenerRegistroPagos() {
    try {
        return JSON.parse(localStorage.getItem(CLAVE_PAGOS_KUXAAN) || '{}');
    } catch (_) {
        return {};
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
        const sufijo = Math.floor(100000000000 + Math.random() * 900000000000);
        registros[folio] = {
            folio,
            metodo: metodoPagoSeleccionado,
            claveRastreo: `202611${sufijo}`,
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
        mostrarToast('CLABE del Colectivo copiada (0% comisión)');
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
          Validación antes del cierre: <strong>Jueves 6:00 PM</strong>
        </div>
      `;
        }
    }
}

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
        Pago Anticipado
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
        Depósito / Efectivo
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
          <span style="font-size:0.78rem; font-weight:700; color:#166534;">✅ Pago Conciliado · 0% Comisión</span>
          <span style="font-size:0.7rem; color:#15803d; font-weight:600;">${infoPago.horaValidacion || 'Confirmado'}</span>
        </div>
        <div style="font-size:0.74rem; color:#1f2937; line-height:1.4;">
          <div>Método: <strong>${infoPago.metodo}</strong></div>
          <div>Clave rastreo CEP: <span style="font-family:monospace; font-weight:700;">${infoPago.claveRastreo}</span></div>
          <div style="margin-top:3px; color:#2d6a4f;">
            80% asegurado al productor · QR habilitado para entrega el viernes sin cobro en tienda.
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
        Clave de rastreo SPEI / Referencia de depósito:
      </label>
      <input type="text" id="input-rastreo-${infoPago.folio}" value="${infoPago.claveRastreo}"
             style="width:100%; box-sizing:border-box; padding:6px 8px; border:1px solid #d1d5db; border-radius:7px; font-family:monospace; font-size:0.78rem; margin-bottom:8px; background:#ffffff;" />

      <button type="button" onclick="simularValidacionPagoKuxaan('${infoPago.folio}', this)"
              style="width:100%; padding:8px 10px; border:none; border-radius:8px; background:#153120; color:#ffffff; font-size:0.78rem; font-weight:700; cursor:pointer;">
        🔍 Verificar pago en cuenta (Simular CEP)
      </button>
    </div>
  `;
}

function simularValidacionPagoKuxaan(folio, boton) {
    const inputRastreo = document.getElementById(`input-rastreo-${folio}`);
    const claveIngresada = (inputRastreo?.value || '').trim();

    if (!claveIngresada || claveIngresada.length < 6) {
        if (typeof mostrarToast === 'function') {
            mostrarToast('Ingresa una clave de rastreo o referencia válida');
        }
        return;
    }

    if (boton) {
        boton.disabled = true;
        boton.style.opacity = '0.8';
        boton.textContent = '⏳ Consultando transferencia SPEI / CEP...';
    }

    setTimeout(() => {
        const registros = obtenerRegistroPagos();
        const actual = asegurarRegistroPedido(folio);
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

        enriquecerPedidosAdminConPago();

        if (typeof mostrarToast === 'function') {
            mostrarToast(`Pago del folio ${folio} conciliado con éxito`);
        }
    }, 1100);
}

function enriquecerComprobanteConPago() {
    const candidatos = document.querySelectorAll(
        '[id*="recibo"], [id*="comprobante"], [id*="modal"], .modal-contenido'
    );

    candidatos.forEach(contenedor => {
        if (!contenedor || contenedor.offsetParent === null) return;
        const texto = contenedor.textContent || '';
        const matchFolio = texto.match(/PED-\d+/);
        if (!matchFolio) return;

        const folio = matchFolio[0];
        if (contenedor.querySelector(`.sello-pago-kuxaan[data-folio="${folio}"]`)) return;

        const infoPago = asegurarRegistroPedido(folio);
        const sello = document.createElement('div');
        sello.className = 'sello-pago-kuxaan';
        sello.setAttribute('data-folio', folio);
        sello.style.marginTop = '10px';
        sello.innerHTML = renderizarContenidoTarjetaPago(infoPago);

        contenedor.appendChild(sello);
    });
}

function enriquecerPedidosAdminConPago() {
    const filas = document.querySelectorAll('#lista-entregas-admin > div, #tabla-pedidos-admin tr, .pedido-item');
    filas.forEach(fila => {
        const matchFolio = (fila.textContent || '').match(/PED-\d+/);
        if (!matchFolio) return;

        const folio = matchFolio[0];
        const infoPago = asegurarRegistroPedido(folio);
        let badge = fila.querySelector(`.badge-spei-admin[data-folio="${folio}"]`);

        if (!badge) {
            badge = document.createElement('button');
            badge.type = 'button';
            badge.className = 'badge-spei-admin';
            badge.setAttribute('data-folio', folio);
            badge.style.cssText =
                'margin-top:6px; display:inline-block; font-size:0.72rem; font-weight:700; padding:3px 9px; border-radius:999px; cursor:pointer;';
            fila.appendChild(badge);
        }

        if (infoPago.validado) {
            badge.textContent = `✓ SPEI Validado (${infoPago.claveRastreo.slice(-6)})`;
            badge.style.background = '#dcfce7';
            badge.style.color = '#166534';
            badge.style.border = '1px solid #86efac';
            badge.onclick = null;
        } else {
            badge.textContent = '⏳ Validar SPEI pendiente';
            badge.style.background = '#fef3c7';
            badge.style.color = '#92400e';
            badge.style.border = '1px solid #fcd34d';
            badge.onclick = () => simularValidacionPagoKuxaan(folio, badge);
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    inyectarBloquePagoEnCanasta();
    enriquecerPedidosAdminConPago();

    const observador = new MutationObserver(() => {
        inyectarBloquePagoEnCanasta();
        enriquecerComprobanteConPago();
        enriquecerPedidosAdminConPago();
    });

    observador.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class']
    });
});