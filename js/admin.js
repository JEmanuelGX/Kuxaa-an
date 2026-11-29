let estadoAdmin = obtenerEstado();
let filtroPuntoAdmin = 'todos';
let lectorQr = null;
let camaraActiva = false;
let camaraOcupada = false;
let ultimoTextoLeido = '';
let tiempoUltimoEscaneo = 0;
let audioCtxAdmin = null;
let wakeLockAdmin = null;

function asegurarEstructuraAdmin() {
  if (!Array.isArray(estadoAdmin.pedidos)) estadoAdmin.pedidos = [];
  if (!Array.isArray(estadoAdmin.mermas)) estadoAdmin.mermas = [];

  estadoAdmin.pedidos.forEach(p => {
    if (typeof p.entregado !== 'boolean') p.entregado = false;
  });
}

function mostrarToast(mensaje) {
  const toast = document.getElementById('toast-aviso');
  if (!toast) return;
  toast.textContent = mensaje;
  toast.classList.add('visible');
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => {
    toast.classList.remove('visible');
  }, 3600);
}

function mostrarBannerEscaneo(html) {
  const banner = document.getElementById('banner-ultimo-escaneo');
  if (!banner) return;
  banner.innerHTML = html;
  banner.style.display = 'block';
}

function activarWakeLockAdmin() {
  try {
    if ('wakeLock' in navigator && !wakeLockAdmin) {
      navigator.wakeLock.request('screen').then(lock => {
        wakeLockAdmin = lock;
        lock.addEventListener('release', () => {
          wakeLockAdmin = null;
        });
      }).catch(() => {});
    }
  } catch (_) {}
}

function liberarWakeLockAdmin() {
  try {
    if (wakeLockAdmin) {
      wakeLockAdmin.release().catch(() => {});
      wakeLockAdmin = null;
    }
  } catch (_) {}
}

function desbloquearAudioAdmin() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxAdmin) {
      audioCtxAdmin = new AudioCtx();
    }
    if (audioCtxAdmin.state === 'suspended') {
      audioCtxAdmin.resume();
    }
  } catch (_) {}
}

function sonarBeepExito() {
  try {
    desbloquearAudioAdmin();
    if (!audioCtxAdmin) return;
    const osc = audioCtxAdmin.createOscillator();
    const gain = audioCtxAdmin.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, audioCtxAdmin.currentTime);
    osc.frequency.setValueAtTime(1174.66, audioCtxAdmin.currentTime + 0.08);
    gain.gain.setValueAtTime(0.14, audioCtxAdmin.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtxAdmin.currentTime + 0.24);
    osc.connect(gain);
    gain.connect(audioCtxAdmin.destination);
    osc.start();
    osc.stop(audioCtxAdmin.currentTime + 0.25);
  } catch (_) {}
}

function toggleMenuMovil() {
  document.getElementById('menu-movil')?.classList.toggle('abierto');
}

/* ================= CÁMARA QR REAL (TABLETAS ALIADAS) ================= */
function liberarStreamsDeVideo() {
  const contenedor = document.getElementById('lector-qr-video');
  if (!contenedor) return;

  contenedor.querySelectorAll('video').forEach(video => {
    const stream = video.srcObject;
    if (stream && typeof stream.getTracks === 'function') {
      stream.getTracks().forEach(track => track.stop());
    }
    video.srcObject = null;
  });

  contenedor.innerHTML = '';
}

async function toggleCamaraQr() {
  if (camaraOcupada) return;
  desbloquearAudioAdmin();

  const visor = document.getElementById('visor-camara-qr');
  const btn = document.getElementById('btn-toggle-camara');
  const estadoEl = document.getElementById('estado-camara-qr');
  if (!visor || !btn) return;

  if (camaraActiva || lectorQr) {
    await detenerCamaraQr();
    return;
  }

  if (typeof Html5Qrcode === 'undefined') {
    mostrarToast('Librería de escáner QR no disponible sin caché.');
    return;
  }

  camaraOcupada = true;
  btn.disabled = true;
  btn.textContent = 'Iniciando cámara...';
  visor.style.display = 'block';
  if (estadoEl) estadoEl.textContent = 'Solicitando acceso a la cámara trasera...';

  const onScanSuccess = textoDecodificado => {
    const ahora = Date.now();
    if (textoDecodificado === ultimoTextoLeido && ahora - tiempoUltimoEscaneo < 2500) {
      return;
    }
    ultimoTextoLeido = textoDecodificado;
    tiempoUltimoEscaneo = ahora;
    procesarCodigoQrEscaneado(textoDecodificado);
  };

  const configEscaneo = { fps: 10, qrbox: { width: 210, height: 210 } };

  try {
    liberarStreamsDeVideo();
    lectorQr = new Html5Qrcode('lector-qr-video');

    try {
      await lectorQr.start({ facingMode: 'environment' }, configEscaneo, onScanSuccess, () => {});
    } catch (_) {
      const camaras = await Html5Qrcode.getCameras();
      if (!camaras || camaras.length === 0) {
        throw new Error('No se detectó cámara en el dispositivo.');
      }
      const trasera = camaras.find(c => /back|rear|trasera|environment/i.test(c.label));
      const camaraId = trasera ? trasera.id : camaras[0].id;
      await lectorQr.start(camaraId, configEscaneo, onScanSuccess, () => {});
    }

    camaraActiva = true;
    activarWakeLockAdmin();
    btn.textContent = '✕ Detener cámara';
    btn.classList.add('activa');
    if (estadoEl) {
      estadoEl.textContent = 'Cámara activa (pantalla bloqueada contra suspensión) · Acerca un QR de preventa o lote.';
    }
  } catch (err) {
    camaraOcupada = false;
    await detenerCamaraQr();
    mostrarToast('No se pudo abrir la cámara. Permite el acceso o ábrelo desde localhost / GitHub Pages (HTTPS).');
  } finally {
    camaraOcupada = false;
    btn.disabled = false;
  }
}

async function detenerCamaraQr() {
  if (camaraOcupada) return;
  camaraOcupada = true;

  const visor = document.getElementById('visor-camara-qr');
  const btn = document.getElementById('btn-toggle-camara');
  if (btn) btn.disabled = true;

  try {
    if (lectorQr) {
      try {
        if (lectorQr.isScanning) {
          await lectorQr.stop();
        }
      } catch (_) {}
      try {
        lectorQr.clear();
      } catch (_) {}
    }
  } finally {
    liberarStreamsDeVideo();
    liberarWakeLockAdmin();
    lectorQr = null;
    camaraActiva = false;
    camaraOcupada = false;

    if (visor) visor.style.display = 'none';
    if (btn) {
      btn.textContent = 'Abrir cámara QR';
      btn.classList.remove('activa');
      btn.disabled = false;
    }
  }
}

window.addEventListener('pagehide', () => {
  liberarStreamsDeVideo();
  liberarWakeLockAdmin();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && camaraActiva) {
    activarWakeLockAdmin();
  }
});

function procesarCodigoQrEscaneado(textoCrudo) {
  const texto = (textoCrudo || '').trim();
  const hora = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });

  if (texto.startsWith('KUXAAN|')) {
    const [, folio, cliente, punto, totalStr] = texto.split('|');
    const totalNum = parseFloat(totalStr) || 0;
    let pedido = estadoAdmin.pedidos.find(p => p.folio.toUpperCase() === (folio || '').toUpperCase());

    if (pedido && pedido.entregado) {
      mostrarBannerEscaneo(
          `ℹ️ <strong>Pedido ya validado previamente:</strong> ${pedido.folio} · ${pedido.cliente} fue entregado en <em>${pedido.punto}</em>${pedido.horaEntrega ? ` a las ${pedido.horaEntrega}` : ''}.`
      );
      mostrarToast(`El folio ${pedido.folio} ya estaba marcado como entregado.`);
      return;
    }

    if (pedido) {
      pedido.entregado = true;
      pedido.horaEntrega = hora;
    } else {
      pedido = {
        folio: folio || `PED-${100 + estadoAdmin.pedidos.length + 1}`,
        cliente: cliente || 'Cliente Chetumal',
        punto: punto || estadoAdmin.puntosRecoleccion[0],
        total: totalNum,
        fecha: new Date().toISOString().split('T')[0],
        entregado: true,
        horaEntrega: hora
      };
      estadoAdmin.pedidos.unshift(pedido);
      estadoAdmin.rutaActiva.acumuladoPreventa += totalNum;
    }

    guardarEstado(estadoAdmin);
    renderizarTodoAdmin();
    sonarBeepExito();
    mostrarBannerEscaneo(
        `✓ <strong>Entrega validada en vivo:</strong> ${pedido.folio} · ${pedido.cliente} ($${pedido.total.toFixed(2)} MXN) en <em>${pedido.punto}</em> a las ${hora}.`
    );
    mostrarToast(`✓ ${pedido.folio} validado por cámara QR.`);
    return;
  }

  const matchLote = texto.match(/LOTE-\d+/i);
  if (matchLote) {
    const idLote = matchLote[0].toUpperCase();
    const lote = estadoAdmin.lotes.find(l => l.id.toUpperCase() === idLote);
    sonarBeepExito();
    if (lote) {
      mostrarBannerEscaneo(
          `✓ <strong>Lote verificado en recepción:</strong> ${lote.id} — ${lote.nombre} · Productor: <em>${lote.productor}</em> (${lote.comunidad}) · Stock: ${lote.stock} ${lote.unidad}.`
      );
      mostrarToast(`Lote ${lote.id} verificado correctamente.`);
    } else {
      mostrarBannerEscaneo(`✓ Código de lote detectado: <strong>${idLote}</strong>.`);
    }
    return;
  }

  let folioBuscado = texto.toUpperCase();
  if (/^\d+$/.test(folioBuscado)) {
    folioBuscado = `PED-${folioBuscado}`;
  }

  const pedidoDirecto = estadoAdmin.pedidos.find(p => p.folio.toUpperCase() === folioBuscado);
  if (pedidoDirecto) {
    if (pedidoDirecto.entregado) {
      mostrarBannerEscaneo(
          `ℹ️ <strong>Pedido ya validado previamente:</strong> ${pedidoDirecto.folio} (${pedidoDirecto.cliente})${pedidoDirecto.horaEntrega ? ` a las ${pedidoDirecto.horaEntrega}` : ''}.`
      );
      mostrarToast(`El folio ${pedidoDirecto.folio} ya fue entregado.`);
      return;
    }
    pedidoDirecto.entregado = true;
    pedidoDirecto.horaEntrega = hora;
    guardarEstado(estadoAdmin);
    renderizarTodoAdmin();
    sonarBeepExito();
    mostrarBannerEscaneo(`✓ <strong>Folio validado:</strong> ${pedidoDirecto.folio} (${pedidoDirecto.cliente}) a las ${hora}.`);
    mostrarToast(`✓ ${pedidoDirecto.folio} entregado.`);
    return;
  }

  mostrarToast(`QR leído sin coincidencia en Kuxa'an: "${texto.slice(0, 35)}"`);
}

/* ================= MANIFIESTO DE CARGA Y RUTA COMUNITARIA ================= */
function abrirManifiestoRuta() {
  estadoAdmin = obtenerEstado();
  asegurarEstructuraAdmin();

  const pedidos = estadoAdmin.pedidos || [];
  const lotes = estadoAdmin.lotes || [];
  const ruta = estadoAdmin.rutaActiva || { nombre: 'Ruta Viernes', acumuladoPreventa: 0, umbralMinimo: 1000 };

  const acopioPorComunidad = {};
  const pedidosSinDetalle = [];
  const descargaPorAliado = {};

  pedidos.forEach(pedido => {
    const punto = pedido.punto || pedido.puntoEntrega || 'Punto Aliado Chetumal';
    if (!descargaPorAliado[punto]) {
      descargaPorAliado[punto] = { pedidos: 0, monto: 0, folios: [] };
    }
    descargaPorAliado[punto].pedidos += 1;
    descargaPorAliado[punto].monto += Number(pedido.total || 0);
    descargaPorAliado[punto].folios.push(
        `${pedido.folio} — ${pedido.cliente} ($${Number(pedido.total || 0).toFixed(0)}) ${pedido.entregado ? '✓' : ''}`
    );

    const items = Array.isArray(pedido.items) ? pedido.items : [];
    if (items.length === 0) {
      pedidosSinDetalle.push(`${pedido.folio} (${pedido.cliente} · $${Number(pedido.total || 0).toFixed(0)} MXN)`);
    } else {
      items.forEach(item => {
        const lote = lotes.find(l => l.id === (item.loteId || item.id)) || {};
        const comunidad = lote.comunidad || 'El Ingenio / Álvaro Obregón';
        const nombreProd = item.nombre || lote.nombre || 'Canasta agroecológica';
        const clave = `${comunidad} · ${nombreProd}`;
        acopioPorComunidad[clave] = (acopioPorComunidad[clave] || 0) + (Number(item.cantidad) || 1);
      });
    }
  });

  const filasAcopio = Object.entries(acopioPorComunidad)
      .map(([desc, cant]) => `<li style="margin-bottom: 6px;"><strong>${cant} unid.</strong> — ${desc}</li>`);

  if (pedidosSinDetalle.length > 0) {
    filasAcopio.push(
        `<li style="margin-bottom: 6px;"><strong>${pedidosSinDetalle.length} canasta(s) base</strong> (El Ingenio / Álvaro Obregón) — Folios: ${pedidosSinDetalle.join(', ')}</li>`
    );
  }

  const htmlAcopio = filasAcopio.length > 0
      ? filasAcopio.join('')
      : '<li>No hay productos comprometidos aún en esta ruta.</li>';

  const htmlDescarga = Object.entries(descargaPorAliado)
      .map(([punto, info]) => `
      <li style="margin-bottom: 10px;">
        <strong>${punto}</strong> — ${info.pedidos} pedido(s) · Total: $${info.monto.toFixed(2)} MXN
        <div style="font-size: 0.82rem; color: #4b5563; margin-top: 2px;">Folios: ${info.folios.join(' | ')}</div>
      </li>
    `)
      .join('') || '<li>Sin entregas asignadas a Puntos Aliados.</li>';

  const existente = document.getElementById('modal-manifiesto-kuxaan');
  if (existente) existente.remove();

  const totalPreventa = Number(ruta.acumuladoPreventa || 0);
  const pagoProductores = totalPreventa * 0.8;

  document.body.insertAdjacentHTML('beforeend', `
    <div id="modal-manifiesto-kuxaan" role="dialog" aria-modal="true" aria-label="Manifiesto de Carga y Ruta"
         style="position: fixed; inset: 0; background: rgba(15, 29, 20, 0.62); display: flex; align-items: center; justify-content: center; z-index: 9999; padding: 16px;">
      <div style="background: #ffffff; border-radius: 16px; max-width: 640px; width: 100%; padding: 24px; box-shadow: 0 24px 48px rgba(0, 0, 0, 0.25); max-height: 90vh; overflow-y: auto; border: 1px solid #d1fae5;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; border-bottom: 2px solid #1b4332; padding-bottom: 12px; margin-bottom: 16px;">
          <div>
            <span style="font-size: 0.74rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #2d6a4f;">Colectivo Utsil Koonol · Hoja Operativa</span>
            <h3 style="margin: 2px 0 0 0; color: #1b4332; font-size: 1.2rem;">Manifiesto de Carga y Recolección</h3>
            <span style="font-size: 0.82rem; color: #4b5563;">Corredor El Ingenio → Álvaro Obregón → Chetumal (Viernes)</span>
          </div>
          <button type="button" onclick="document.getElementById('modal-manifiesto-kuxaan').remove()"
                  style="border: none; background: #f3f4f6; border-radius: 8px; padding: 6px 11px; cursor: pointer; font-weight: 700; color: #111827;">✕</button>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 12px; margin-bottom: 16px; font-size: 0.84rem;">
          <div>
            <span style="color: #4b5563; display: block;">Preventa consolidada</span>
            <strong style="color: #14532d; font-size: 1rem;">$${totalPreventa.toFixed(2)} MXN</strong>
          </div>
          <div>
            <span style="color: #4b5563; display: block;">Liquidación campo (80%)</span>
            <strong style="color: #14532d; font-size: 1rem;">$${pagoProductores.toFixed(2)} MXN</strong>
          </div>
          <div>
            <span style="color: #4b5563; display: block;">Pedidos en ruta</span>
            <strong style="color: #14532d; font-size: 1rem;">${pedidos.length} entregas</strong>
          </div>
        </div>

        <h4 style="margin: 0 0 8px 0; color: #14532d; font-size: 0.96rem;">1. Acopio en Comunidades (Subida a unidad · Viernes 6:30 – 8:30 AM)</h4>
        <ul style="padding-left: 20px; margin: 0 0 18px 0; color: #1f2937; font-size: 0.9rem; line-height: 1.45;">${htmlAcopio}</ul>

        <h4 style="margin: 0 0 8px 0; color: #14532d; font-size: 0.96rem;">2. Descarga en Puntos Aliados de Chetumal (Viernes 11:00 AM – 2:00 PM)</h4>
        <ul style="padding-left: 20px; margin: 0 0 20px 0; color: #1f2937; font-size: 0.9rem; line-height: 1.45;">${htmlDescarga}</ul>

        <div style="display: flex; gap: 10px; justify-content: flex-end; border-top: 1px solid #e5e7eb; padding-top: 14px;">
          <button type="button" onclick="window.print()"
                  style="background: #2d6a4f; color: #ffffff; border: none; padding: 9px 16px; border-radius: 8px; cursor: pointer; font-weight: 600;">
            Imprimir Manifiesto
          </button>
          <button type="button" onclick="document.getElementById('modal-manifiesto-kuxaan').remove()"
                  style="background: #e5e7eb; color: #111827; border: none; padding: 9px 16px; border-radius: 8px; cursor: pointer; font-weight: 600;">
            Cerrar
          </button>
        </div>
      </div>
    </div>
  `);
}

/* ================= KPIS SUPERIORES ================= */
function renderizarKpisAdmin() {
  const ruta = estadoAdmin.rutaActiva;
  const pctUmbral = Math.min(100, Math.round((ruta.acumuladoPreventa / ruta.umbralMinimo) * 100));
  const totalUnidades = estadoAdmin.lotes.reduce((acc, l) => acc + l.stock, 0);
  const lotesAlerta = estadoAdmin.lotes.filter(l => l.diasParaVencer <= 10 && l.stock > 0).length;
  const entregados = estadoAdmin.pedidos.filter(p => p.entregado).length;
  const totalPedidos = estadoAdmin.pedidos.length;

  document.getElementById('kpi-preventa').textContent = `$${ruta.acumuladoPreventa.toLocaleString('es-MX')}`;
  document.getElementById('kpi-preventa-sub').textContent =
      ruta.acumuladoPreventa >= ruta.umbralMinimo
          ? `Umbral de $1,000 cubierto (${pctUmbral}%) · Ruta confirmada`
          : `${pctUmbral}% del mínimo ($1,000) · Faltan $${(ruta.umbralMinimo - ruta.acumuladoPreventa).toFixed(0)}`;

  document.getElementById('kpi-inventario-total').textContent = totalUnidades;
  document.getElementById('kpi-inventario-sub').textContent = `${estadoAdmin.lotes.length} lotes trazables en catálogo`;

  document.getElementById('kpi-mermas-alerta').textContent = lotesAlerta;
  document.getElementById('kpi-mermas-sub').textContent = `${estadoAdmin.mermas.length} bajas de merma en bitácora`;

  document.getElementById('kpi-entregas').textContent = `${entregados} / ${totalPedidos}`;
  document.getElementById('kpi-entregas-sub').textContent =
      entregados === totalPedidos && totalPedidos > 0
          ? 'Todas las entregas validadas en Chetumal'
          : 'Validación mediante tabletas QR aliadas';
}

/* ================= PEDIDOS Y VALIDACIÓN MANUAL ================= */
function filtrarPedidosPorPunto(punto, boton) {
  filtroPuntoAdmin = punto;
  document.querySelectorAll('#filtros-puntos-admin .btn-filtro').forEach(b => b.classList.remove('activo'));
  if (boton) boton.classList.add('activo');
  renderizarPedidosAdmin();
}

function renderizarFiltrosPuntos() {
  const cont = document.getElementById('filtros-puntos-admin');
  if (!cont) return;

  const botones = [
    { etiqueta: 'Todos los puntos', valor: 'todos' },
    ...estadoAdmin.puntosRecoleccion.map(p => ({
      etiqueta: p.replace(' (Chetumal)', '').replace('Punto de entrega consolidado ', 'Consolidado '),
      valor: p
    }))
  ];

  cont.innerHTML = botones
      .map(b => `
      <button
        type="button"
        class="btn-filtro ${filtroPuntoAdmin === b.valor ? 'activo' : ''}"
        onclick="filtrarPedidosPorPunto('${b.valor}', this)"
      >
        ${b.etiqueta}
      </button>
    `)
      .join('');
}

function renderizarPedidosAdmin() {
  const contenedor = document.getElementById('lista-pedidos-admin');
  if (!contenedor) return;

  const filtrados = estadoAdmin.pedidos.filter(p =>
      filtroPuntoAdmin === 'todos' ? true : p.punto === filtroPuntoAdmin
  );

  if (filtrados.length === 0) {
    contenedor.innerHTML = `
      <div class="canasta-vacia">
        No hay pedidos registrados en este punto de recolección todavía.
      </div>
    `;
    return;
  }

  contenedor.innerHTML = filtrados.map(p => `
    <article class="pedido-row ${p.entregado ? 'entregado' : ''}">
      <div class="pedido-info">
        <div class="pedido-top-line">
          <span class="folio-badge">${p.folio}</span>
          <strong>${p.cliente}</strong>
          <span class="estado-entrega-badge">${p.entregado ? '✓ Entregado QR' : 'En espera en punto'}</span>
        </div>
        <div class="pedido-meta">
          Punto: <strong>${p.punto}</strong> · Fecha: ${p.fecha}
          ${p.horaEntrega ? ` · Validado ${p.horaEntrega}` : ''}
        </div>
      </div>

      <div class="pedido-derecha">
        <div class="pedido-monto">
          <strong>$${p.total.toFixed(2)} MXN</strong>
          <span>80% prod: $${(p.total * 0.8).toFixed(0)}</span>
        </div>
        <button
          type="button"
          class="btn ${p.entregado ? 'btn-validado' : 'btn-validar'}"
          onclick="alternarEntregaPedido('${p.folio}')"
        >
          ${p.entregado ? '✓ Validado' : 'Validar QR'}
        </button>
      </div>
    </article>
  `).join('');
}

function alternarEntregaPedido(folio) {
  desbloquearAudioAdmin();
  const pedido = estadoAdmin.pedidos.find(p => p.folio.toUpperCase() === folio.toUpperCase());
  if (!pedido) return;

  pedido.entregado = !pedido.entregado;
  if (pedido.entregado) {
    const ahora = new Date();
    pedido.horaEntrega = ahora.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    sonarBeepExito();
    mostrarToast(`Entrega ${pedido.folio} validada con tableta QR en ${pedido.punto}.`);
  } else {
    delete pedido.horaEntrega;
    mostrarToast(`Pedido ${pedido.folio} marcado nuevamente como pendiente.`);
  }

  guardarEstado(estadoAdmin);
  renderizarTodoAdmin();
}

function escanearFolioEntrega(event) {
  event.preventDefault();
  desbloquearAudioAdmin();
  const input = document.getElementById('input-folio-qr');
  const codigo = (input?.value || '').trim();
  if (!codigo) return;
  procesarCodigoQrEscaneado(codigo);
  input.value = '';
}

/* ================= TABLA DE INVENTARIO Y CADUCIDADES ================= */
function renderizarTablaInventario() {
  const tbody = document.getElementById('tbody-inventario-admin');
  if (!tbody) return;

  tbody.innerHTML = estadoAdmin.lotes.map(lote => {
    let claseEstado = 'badge-optimo';
    let textoEstado = 'Óptimo';

    if (lote.descuentoAplicado) {
      claseEstado = 'badge-alerta';
      textoEstado = 'Rescate -20%';
    } else if (lote.diasParaVencer <= 5) {
      claseEstado = 'badge-critico';
      textoEstado = `Vence en ${lote.diasParaVencer} d`;
    } else if (lote.diasParaVencer <= 10) {
      claseEstado = 'badge-alerta';
      textoEstado = `Alerta (${lote.diasParaVencer} d)`;
    }

    return `
      <tr>
        <td>
          <div class="prod-celda">
            <img src="${lote.imagen}" alt="${lote.nombre}" class="prod-mini-img" onerror="this.style.display='none'" />
            <div>
              <strong>${lote.nombre}</strong>
              <small>${lote.id} · $${lote.precio.toFixed(2)} MXN / ${lote.unidad}</small>
            </div>
          </div>
        </td>
        <td>
          <strong>${lote.productor}</strong><br />
          <small style="color: var(--texto-suave);">${lote.comunidad}</small>
        </td>
        <td><strong>${lote.stock}</strong> ${lote.unidad}</td>
        <td>${lote.fechaCaducidad}</td>
        <td><span class="badge-estado ${claseEstado}">${textoEstado}</span></td>
        <td>
          <div class="acciones-celda">
            ${lote.diasParaVencer <= 10 || lote.descuentoAplicado
        ? `<button type="button" class="btn btn-tabla ${lote.descuentoAplicado ? 'btn-qr' : 'btn-tabla-alerta'}" onclick="toggleDescuentoAdmin('${lote.id}')">
                   ${lote.descuentoAplicado ? 'Restaurar' : 'Aplicar -20%'}
                 </button>`
        : ''}
            <a href="trazabilidad.html?lote=${encodeURIComponent(lote.id)}" class="btn btn-qr btn-tabla">QR</a>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function toggleDescuentoAdmin(loteId) {
  const lote = estadoAdmin.lotes.find(l => l.id === loteId);
  if (!lote) return;

  if (!lote.descuentoAplicado) {
    lote.precioOriginal = lote.precioOriginal || lote.precio;
    lote.precioReferencia = Math.max(lote.precioReferencia || 0, lote.precioOriginal);
    lote.precio = Math.max(1, Math.round(lote.precioOriginal * 0.8));
    lote.descuentoAplicado = true;
    mostrarToast(`Descuento -20% aplicado a ${lote.id} ($${lote.precio} MXN).`);
  } else {
    lote.precio = lote.precioOriginal || lote.precio;
    lote.descuentoAplicado = false;
    mostrarToast(`Precio restaurado para ${lote.id}.`);
  }

  guardarEstado(estadoAdmin);
  renderizarTodoAdmin();
}

/* ================= FINANZAS 80 / 20 Y DISTRIBUCIÓN POR PUNTOS ================= */
function renderizarFinanzas() {
  const ruta = estadoAdmin.rutaActiva;
  const totalRuta = ruta.acumuladoPreventa;
  const pagoProductores = totalRuta * 0.8;
  const ingresoColectivo = totalRuta * 0.2;
  const pctMetaSemanal = Math.min(100, Math.round((totalRuta / ruta.metaSemanal) * 100));

  document.getElementById('fin-total-ruta').textContent = `$${totalRuta.toFixed(2)} MXN`;
  document.getElementById('fin-productores').textContent = `$${pagoProductores.toFixed(2)} MXN`;
  document.getElementById('fin-colectivo').textContent = `$${ingresoColectivo.toFixed(2)} MXN`;
  document.getElementById('fin-avance-meta').textContent = `${pctMetaSemanal}% de la meta semanal ($${ruta.metaSemanal.toLocaleString('es-MX')})`;
}

function renderizarDistribucionPuntos() {
  const cont = document.getElementById('stats-puntos-chetumal');
  if (!cont) return;

  const totalMonto = estadoAdmin.pedidos.reduce((acc, p) => acc + p.total, 0) || 1;

  cont.innerHTML = estadoAdmin.puntosRecoleccion.map(punto => {
    const pedidosPunto = estadoAdmin.pedidos.filter(p => p.punto === punto);
    const montoPunto = pedidosPunto.reduce((acc, p) => acc + p.total, 0);
    const pct = Math.round((montoPunto / totalMonto) * 100);

    return `
      <div class="punto-stat-item">
        <div class="punto-stat-top">
          <span>${punto}</span>
          <strong>${pedidosPunto.length} ped · $${montoPunto.toFixed(0)}</strong>
        </div>
        <div class="barra-mini">
          <div class="barra-mini-fill" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');
}

/* ================= MAPA LOGÍSTICO REAL ================= */
function renderizarMapaAdmin() {
  if (typeof renderizarMapaKuxaan !== 'function') return;

  renderizarMapaKuxaan('mapa-logistico-admin', {
    modo: 'admin',
    pedidos: estadoAdmin.pedidos
  });

  if (typeof calcularImpactoAmbientalRuta === 'function') {
    const eco = calcularImpactoAmbientalRuta('completa', 10);
    const cont = document.getElementById('impacto-mapa-admin');
    if (cont) {
      cont.innerHTML = `
        <div class="impacto-pill">
          <span>Km evitados vs. 10 viajes sueltos</span>
          <strong>${eco.kmEvitadosSemana} km / semana</strong>
        </div>
        <div class="impacto-pill eco">
          <span>Impacto ambiental anual (40 rutas)</span>
          <strong>−${(eco.co2EvitadoAnual / 1000).toFixed(1)} ton CO₂</strong>
        </div>
        <div class="impacto-pill">
          <span>Ahorro colectivo en gasolina</span>
          <strong>$${eco.ahorroGasolinaPesos.toLocaleString('es-MX')} MXN / sem</strong>
        </div>
      `;
    }
  }
}

/* ================= EXPORTACIÓN CSV ================= */
function exportarPedidosCSV() {
  const encabezados = ['Folio', 'Cliente', 'Punto de Recoleccion', 'Fecha', 'Total MXN', 'Pago Productor 80%', 'Ingreso Colectivo 20%', 'Estado'];
  const filas = estadoAdmin.pedidos.map(p => [
    p.folio,
    `"${p.cliente.replace(/"/g, '""')}"`,
    `"${p.punto.replace(/"/g, '""')}"`,
    p.fecha,
    p.total.toFixed(2),
    (p.total * 0.8).toFixed(2),
    (p.total * 0.2).toFixed(2),
    p.entregado ? 'Entregado QR' : 'Pendiente'
  ]);

  const contenido = '\uFEFF' + [encabezados.join(','), ...filas.map(f => f.join(','))].join('\n');
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Kuxaan-Corte-Ruta-${estadoAdmin.rutaActiva.id}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  mostrarToast('Corte de pedidos exportado en formato CSV.');
}

function renderizarTodoAdmin() {
  renderizarKpisAdmin();
  renderizarPedidosAdmin();
  renderizarTablaInventario();
  renderizarFinanzas();
  renderizarDistribucionPuntos();
  renderizarMapaAdmin();
}

document.addEventListener('DOMContentLoaded', () => {
  estadoAdmin = obtenerEstado();
  asegurarEstructuraAdmin();
  renderizarFiltrosPuntos();
  renderizarTodoAdmin();

  const headerPrincipal = document.getElementById('encabezado-principal');
  const lineaScroll = document.getElementById('linea-scroll');
  if (lineaScroll) {
    lineaScroll.style.width = '100%';
    lineaScroll.style.transformOrigin = 'left center';
    lineaScroll.style.transform = 'scaleX(0)';
  }

  let scrollPendiente = false;
  window.addEventListener(
      'scroll',
      () => {
        if (scrollPendiente) return;
        scrollPendiente = true;
        requestAnimationFrame(() => {
          const scrollY = window.scrollY;
          headerPrincipal?.classList.toggle('scrolled', scrollY > 12);
          if (lineaScroll) {
            const docAltura = document.documentElement.scrollHeight - window.innerHeight;
            const progreso = docAltura > 0 ? Math.min(1, Math.max(0, scrollY / docAltura)) : 0;
            lineaScroll.style.transform = `scaleX(${progreso})`;
          }
          scrollPendiente = false;
        });
      },
      { passive: true }
  );

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      document.getElementById('modal-manifiesto-kuxaan')?.remove();
    }
  });
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}