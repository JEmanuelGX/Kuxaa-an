let estadoAdmin = obtenerEstado();
let filtroPuntoAdmin = 'todos';
let lectorQr = null;
let camaraActiva = false;
let camaraOcupada = false;
let ultimoTextoLeido = '';
let tiempoUltimoEscaneo = 0;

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

function sonarBeepExito() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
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

  const visor = document.getElementById('visor-camara-qr');
  const btn = document.getElementById('btn-toggle-camara');
  const estadoEl = document.getElementById('estado-camara-qr');
  if (!visor || !btn) return;

  if (camaraActiva || lectorQr) {
    await detenerCamaraQr();
    return;
  }

  if (typeof Html5Qrcode === 'undefined') {
    mostrarToast('Necesitas conexión a internet para cargar el módulo de cámara QR.');
    return;
  }

  camaraOcupada = true;
  btn.disabled = true;
  btn.textContent = 'Iniciando cámara...';
  visor.style.display = 'block';
  if (estadoEl) estadoEl.textContent = 'Solicitando acceso a la cámara...';

  try {
    liberarStreamsDeVideo();

    const camaras = await Html5Qrcode.getCameras();
    if (!camaras || camaras.length === 0) {
      throw new Error('No se detectó cámara en el dispositivo.');
    }

    const trasera = camaras.find(c => /back|rear|trasera|environment/i.test(c.label));
    const camaraId = trasera ? trasera.id : camaras[0].id;

    lectorQr = new Html5Qrcode('lector-qr-video');
    await lectorQr.start(
      camaraId,
      { fps: 10, qrbox: { width: 210, height: 210 } },
      textoDecodificado => {
        const ahora = Date.now();
        if (textoDecodificado === ultimoTextoLeido && ahora - tiempoUltimoEscaneo < 3000) {
          return;
        }
        ultimoTextoLeido = textoDecodificado;
        tiempoUltimoEscaneo = ahora;
        procesarCodigoQrEscaneado(textoDecodificado);
      },
      () => {}
    );

    camaraActiva = true;
    btn.textContent = '✕ Detener cámara';
    btn.classList.add('activa');
    if (estadoEl) {
      estadoEl.textContent = 'Cámara activa · Acerca un comprobante QR de preventa o una etiqueta de lote.';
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
});

function procesarCodigoQrEscaneado(textoCrudo) {
  const texto = (textoCrudo || '').trim();
  const hora = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });

  if (texto.startsWith('KUXAAN|')) {
    const [, folio, cliente, punto, totalStr] = texto.split('|');
    const totalNum = parseFloat(totalStr) || 0;
    let pedido = estadoAdmin.pedidos.find(p => p.folio.toUpperCase() === (folio || '').toUpperCase());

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

  const pedidoDirecto = estadoAdmin.pedidos.find(p => p.folio.toUpperCase() === texto.toUpperCase());
  if (pedidoDirecto) {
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
            <a href="trazabilidad.html?lote=${lote.id}" class="btn btn-qr btn-tabla">QR</a>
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

  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    document.getElementById('encabezado-principal')?.classList.toggle('scrolled', scrollY > 12);
    const docAltura = document.documentElement.scrollHeight - window.innerHeight;
    const progreso = docAltura > 0 ? Math.min(100, (scrollY / docAltura) * 100) : 0;
    const linea = document.getElementById('linea-scroll');
    if (linea) linea.style.width = `${progreso}%`;
  });
});