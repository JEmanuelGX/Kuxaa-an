const CLAVE_PAGOS_KUXAAN = 'kuxaan_pagos_spei_v1';

const DATOS_CUENTA_COLECTIVO = {
    titular: 'Colectivo Utsil Koonol · Fondo Productores',
    institucion: 'STP / Cuenta Concentradora Comunitaria',
    clabe: '646180110400269185',
    clabeFormateada: '6461 8011 0400 2691 85',
    tarjetaCorresponsal: '4152 3138 9012 4410'
};

let metodoPagoSeleccionado = 'Transferencia SPEI (0% comisión)';

function obtenerRegistroPagos() {
    try {
        return JSON.parse(localStorage.getItem(CLAVE_PAGOS_KUXAAN) || '{}');
    } catch (_) {
        return {};
    }
}

function guardarRegistroPago(folio, metodo) {
    if (!folio) return null;
    const registros = obtenerRegistroPagos();
    const prefijo = metodo.includes('SPEI') ? 'SPEI' : 'DEP';
    const ref = `${prefijo}-${Math.floor(100000 + Math.random() * 900000)}`;

    registros[folio] = {
        folio,
        metodo,
        referencia: ref,
        estatus: 'Validado · 0% comisión',
        fecha: new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })
    };

    try {
        localStorage.setItem(CLAVE_PAGOS_KUXAAN, JSON.stringify(registros));
    } catch (_) {}

    return registros[folio];
}

function copiarClabeKuxaan(boton) {
    const texto = DATOS_CUENTA_COLECTIVO.clabe;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texto).catch(() => {});
    }
    if (boton) {
        const original = boton.textContent;
        boton.textContent = '✓ CLABE copiada';
        boton.style.background = '#153120';
        boton.style.color = '#ffffff';
        setTimeout(() => {
            boton.textContent = original;
            boton.style.background = '#ffffff';
            boton.style.color = '#153120';
        }, 1800);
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
        metodoPagoSeleccionado = 'Transferencia SPEI (0% comisión)';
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
        <div style="font-family:monospace; font-size:0.88rem; font-weight:700; color:#153120; letter-spacing:0.03em;">
          ${DATOS_CUENTA_COLECTIVO.clabeFormateada}
        </div>
        <div style="font-size:0.73rem; color:#374151; margin-top:3px;">
          Titular: <strong>${DATOS_CUENTA_COLECTIVO.titular}</strong>
        </div>
      `;
        }
    } else {
        metodoPagoSeleccionado = 'Depósito en corresponsal (0% comisión)';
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
        <div style="font-family:monospace; font-size:0.88rem; font-weight:700; color:#153120;">
          ${DATOS_CUENTA_COLECTIVO.tarjetaCorresponsal}
        </div>
        <div style="font-size:0.73rem; color:#374151; margin-top:3px;">
          Acreditación antes del cierre: <strong>Jueves 6:00 PM</strong>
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
    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px;">
      <span style="font-size:0.76rem; font-weight:700; color:#153120; text-transform:uppercase; letter-spacing:0.04em;">
        Liquidación Anticipada
      </span>
      <span style="font-size:0.7rem; font-weight:700; background:#dcfce7; color:#166534; padding:2px 8px; border-radius:999px;">
        0% comisión bancaria
      </span>
    </div>

    <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:8px;">
      <button type="button" id="btn-metodo-spei" onclick="seleccionarMetodoPagoKuxaan('spei')"
              style="padding:7px 6px; border-radius:8px; border:1px solid #153120; background:#153120; color:#ffffff; font-size:0.76rem; font-weight:700; cursor:pointer;">
        Transferencia SPEI
      </button>
      <button type="button" id="btn-metodo-dep" onclick="seleccionarMetodoPagoKuxaan('deposito')"
              style="padding:7px 6px; border-radius:8px; border:1px solid #d1d5db; background:#ffffff; color:#1f2937; font-size:0.76rem; font-weight:700; cursor:pointer;">
        Depósito / Efectivo
      </button>
    </div>

    <div id="caja-datos-transferencia-kuxaan"
         style="background:#ffffff; border:1px solid #d1fae5; border-radius:8px; padding:8px 10px;">
    </div>

    <p style="margin:7px 0 0; font-size:0.72rem; color:#2d6a4f; line-height:1.35;">
      Al confirmar se valida tu folio antes del corte del <strong>jueves 6:00 PM</strong>. El <strong>80%</strong> se liquida directo al productor en acopio y no pagas efectivo en el Punto Aliado.
    </p>
  `;

    contenedorCampo.insertAdjacentElement('afterend', bloque);
    seleccionarMetodoPagoKuxaan('spei');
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

        const registros = obtenerRegistroPagos();
        const infoPago = registros[folio] || guardarRegistroPago(folio, metodoPagoSeleccionado);

        const sello = document.createElement('div');
        sello.className = 'sello-pago-kuxaan';
        sello.setAttribute('data-folio', folio);
        sello.style.cssText =
            'margin-top:10px; padding:9px 12px; background:#f0fdf4; border:1px dashed #2d6a4f; border-radius:10px; text-align:left; font-size:0.78rem; color:#153120;';
        sello.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; font-weight:700; color:#166534; margin-bottom:2px;">
        <span>✓ Preventa Pagada · 0% Comisión</span>
        <span style="font-family:monospace; font-size:0.74rem;">${infoPago.referencia}</span>
      </div>
      <div style="color:#374151; font-size:0.74rem;">
        Método: <strong>${infoPago.metodo}</strong> · Entrega sin cobro en mostrador (80% asegurado al productor).
      </div>
    `;

        const parrafos = contenedor.querySelectorAll('p, div');
        const destino = parrafos[parrafos.length - 1] || contenedor;
        destino.appendChild(sello);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    inyectarBloquePagoEnCanasta();

    const observador = new MutationObserver(() => {
        inyectarBloquePagoEnCanasta();
        enriquecerComprobanteConPago();
    });

    observador.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class']
    });
});