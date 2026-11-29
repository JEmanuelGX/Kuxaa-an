let estadoProd = obtenerEstado();
let filtroProductor = 'todos';
let loteMermaSeleccionado = null;
let sincronizandoStarlink = false;

function asegurarBitacora() {
  if (!Array.isArray(estadoProd.mermas)) {
    estadoProd.mermas = [];
  }
  if (!Array.isArray(estadoProd.colaOffline)) {
    estadoProd.colaOffline = [];
  }
  if (typeof estadoProd.modoOffline !== 'boolean') {
    estadoProd.modoOffline = false;
  }
  if (!Array.isArray(estadoProd.actividadCampo)) {
    estadoProd.actividadCampo = [
      {
        tipo: 'sync',
        texto: 'Sincronización satelital activa en El Ingenio y Álvaro Obregón.',
        fecha: 'Hoy · Starlink portátil'
      }
    ];
  }
}

function obtenerDiasRestantes(lote) {
  if (lote && lote.fechaCaducidad && /^\d{4}-\d{2}-\d{2}$/.test(lote.fechaCaducidad)) {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const cad = new Date(`${lote.fechaCaducidad}T00:00:00`);
    if (!Number.isNaN(cad.getTime())) {
      return Math.max(0, Math.round((cad - hoy) / 86400000));
    }
  }
  return typeof lote?.diasParaVencer === 'number' ? lote.diasParaVencer : 5;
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

function toggleMenuMovil() {
  document.getElementById('menu-movil')?.classList.toggle('abierto');
}

function obtenerLotesVisibles() {
  if (filtroProductor === 'todos') return estadoProd.lotes;
  return estadoProd.lotes.filter(l => l.productor === filtroProductor);
}

function generarSiguienteIdLote() {
  const numeros = estadoProd.lotes
      .map(l => parseInt((l.id || '').replace(/\D/g, ''), 10))
      .filter(n => !Number.isNaN(n));
  const maxActual = numeros.length > 0 ? Math.max(...numeros) : 0;
  return `LOTE-${String(maxActual + 1).padStart(2, '0')}`;
}

/* ================= SIMULADOR MODO SIN SEÑAL / STARLINK ================= */
function renderizarConectividadCampo() {
  const barra = document.getElementById('barra-conectividad-campo');
  const heroPill = document.getElementById('hero-pill-conexion');
  const textoRed = document.getElementById('texto-estado-red');
  const contadorCola = document.getElementById('contador-cola-local');
  const acciones = document.getElementById('acciones-conectividad-campo');
  const wrapCola = document.getElementById('cola-offline-wrap');
  const listaCola = document.getElementById('lista-cola-offline');
  if (!barra || !acciones) return;

  const pendientes = estadoProd.colaOffline.length;
  const offline = estadoProd.modoOffline;

  barra.classList.toggle('offline', offline);

  if (heroPill) {
    heroPill.innerHTML = offline
        ? '<span class="punto-vivo" style="background: #f08074;"></span> Zona sin señal celular · Guardado local en parcela'
        : '<span class="punto-vivo"></span> Enlace Starlink portátil · Sincronización en parcela activa';
  }

  if (textoRed) {
    textoRed.textContent = offline
        ? 'Sin cobertura celular · Modo parcela offline'
        : 'En línea · Starlink activo (148 Mbps)';
  }

  if (contadorCola) {
    contadorCola.textContent = `${pendientes} ${pendientes === 1 ? 'pendiente' : 'pendientes'}`;
  }

  if (offline) {
    acciones.innerHTML = `
      <button type="button" class="btn btn-demo-offline" onclick="simularCapturaRapidaOffline()">
        + Captura rápida offline
      </button>
      <button
        type="button"
        class="btn btn-starlink-sync ${pendientes > 0 ? 'con-pendientes' : ''}"
        onclick="conectarStarlinkYSincronizar()"
        ${sincronizandoStarlink ? 'disabled' : ''}
      >
        ${pendientes > 0 ? `Conectar Starlink y sincronizar (${pendientes})` : 'Conectar Starlink'}
      </button>
    `;
  } else {
    acciones.innerHTML = `
      <button type="button" class="btn btn-offline-toggle" onclick="activarModoSinSenal()">
        Simular zona sin señal
      </button>
    `;
  }

  if (wrapCola && listaCola) {
    wrapCola.classList.toggle('visible', pendientes > 0);
    listaCola.innerHTML = estadoProd.colaOffline
        .map(item => `
        <div class="item-cola-offline">
          <div>
            <strong>${item.nombre}</strong> · ${item.stock} ${item.unidad} ($${item.precio} MXN)
            <div style="font-size: 0.74rem; color: var(--texto-suave);">
              ${item.productor} · ${item.comunidad} · Capturado ${item.horaCaptura || 'en parcela'}
            </div>
          </div>
          <span class="tag-cola-pendiente">En cola local</span>
        </div>
      `)
        .join('');
  }
}

function activarModoSinSenal() {
  estadoProd.modoOffline = true;
  estadoProd.actividadCampo.unshift({
    tipo: 'offline',
    texto: 'Trabajo en parcela sin señal celular activado (respaldo local en dispositivo).',
    fecha: 'Modo offline activo'
  });
  guardarEstado(estadoProd);
  renderizarTodoProductor();
  mostrarToast('Modo sin señal activado: las nuevas cosechas se guardarán en cola local.');
}

function simularCapturaRapidaOffline() {
  const hoy = new Date();
  const cad = new Date();
  cad.setDate(hoy.getDate() + 5);
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fechaCosecha = `${hoy.getDate()} ${meses[hoy.getMonth()]} ${hoy.getFullYear()}`;
  const fechaCaducidad = cad.toISOString().split('T')[0];

  const muestras = [
    {
      nombre: 'Chile habanero recién cortado (500 g)',
      productor: 'Gelmy Sugeiry Dzib Gil',
      comunidad: 'El Ingenio',
      categoria: 'hortalizas',
      precio: 55,
      unidad: 'bolsa',
      stock: 16,
      imagen: 'img/canasta-hortalizas.jpg',
      metodoCosecha: 'Corte manual al amanecer en parcela familiar de El Ingenio sin agroquímicos.'
    },
    {
      nombre: 'Elote tierno de milpa (paquete 6 pzas)',
      productor: 'Comunidad Álvaro Obregón',
      comunidad: 'Álvaro Obregón',
      categoria: 'hortalizas',
      precio: 60,
      unidad: 'paquete',
      stock: 14,
      imagen: 'img/calabaza-local.jpg',
      metodoCosecha: 'Milpa tradicional de temporal en Álvaro Obregón, cosecha del día.'
    }
  ];

  const muestra = muestras[estadoProd.colaOffline.length % muestras.length];
  const horaCaptura = hoy.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });

  estadoProd.colaOffline.push({
    ...muestra,
    municipio: 'Othón P. Blanco, Q. Roo',
    precioReferencia: Math.round(muestra.precio * 1.28),
    fechaCosecha,
    fechaCaducidad,
    diasParaVencer: 5,
    descuentoAplicado: false,
    criterioEcologico: 'Empaque retornable con etiqueta térmica biodegradable libre de BPA.',
    horaCaptura
  });

  estadoProd.actividadCampo.unshift({
    tipo: 'offline',
    texto: `Captura sin señal guardada en memoria: ${muestra.nombre} (${muestra.comunidad}).`,
    fecha: `Cola local · ${horaCaptura}`
  });

  guardarEstado(estadoProd);
  renderizarTodoProductor();
  mostrarToast(`"${muestra.nombre}" guardado sin internet. Pulsa Conectar Starlink para publicarlo.`);
}

function conectarStarlinkYSincronizar() {
  if (sincronizandoStarlink) return;
  sincronizandoStarlink = true;

  const box = document.getElementById('progreso-starlink-box');
  const msg = document.getElementById('progreso-starlink-msg');
  const pct = document.getElementById('progreso-starlink-pct');
  const fill = document.getElementById('progreso-starlink-fill');

  renderizarConectividadCampo();
  if (box) box.classList.add('visible');

  const pasos = [
    { t: 50, p: 28, txt: 'Encendiendo estación de energía portátil y buscando satélite Starlink...' },
    { t: 650, p: 68, txt: 'Enlace satelital establecido (148 Mbps) en Othón P. Blanco...' },
    { t: 1250, p: 100, txt: 'Publicando cosechas en tienda y generando folios QR...' }
  ];

  pasos.forEach(paso => {
    setTimeout(() => {
      if (msg) msg.textContent = paso.txt;
      if (pct) pct.textContent = `${paso.p}%`;
      if (fill) fill.style.width = `${paso.p}%`;
    }, paso.t);
  });

  setTimeout(() => {
    const cantidad = estadoProd.colaOffline.length;
    const idsCreados = [];

    estadoProd.colaOffline.forEach(item => {
      const nuevoId = generarSiguienteIdLote();
      idsCreados.push(nuevoId);
      const { horaCaptura, ...datosLote } = item;
      estadoProd.lotes.unshift({
        id: nuevoId,
        descripcionCorta: `Cosecha sincronizada desde ${item.comunidad} vía Starlink, lista para la ruta del viernes.`,
        ...datosLote
      });
    });

    estadoProd.colaOffline = [];
    estadoProd.modoOffline = false;

    estadoProd.actividadCampo.unshift({
      tipo: 'sync',
      texto:
          cantidad > 0
              ? `Starlink sincronizó ${cantidad} lote(s) nuevo(s) (${idsCreados.join(', ')}) con tienda y QR.`
              : 'Enlace Starlink reconectado y verificado en parcela (148 Mbps).',
      fecha: 'Ahora · Starlink portátil'
    });

    guardarEstado(estadoProd);
    sincronizandoStarlink = false;
    if (box) box.classList.remove('visible');
    if (fill) fill.style.width = '0%';

    poblarSelectorProductores();
    renderizarTodoProductor();
    mostrarToast(
        cantidad > 0
            ? `✓ Starlink sincronizó ${cantidad} cosecha(s) (${idsCreados.join(', ')}). Ya aparecen en Tienda y QR.`
            : '✓ Enlace Starlink restablecido en parcela.'
    );
  }, 1850);
}

/* ================= SELECTOR DE PRODUCTOR ================= */
function poblarSelectorProductores() {
  const select = document.getElementById('filtro-productor');
  if (!select) return;

  const productoresUnicos = [...new Set(estadoProd.lotes.map(l => l.productor))];
  select.innerHTML = `
    <option value="todos">Todos los productores del colectivo</option>
    ${productoresUnicos.map(p => `<option value="${p}">${p}</option>`).join('')}
  `;
  select.value = filtroProductor;
}

function cambiarProductor(valor) {
  filtroProductor = valor;
  const saludo = document.getElementById('saludo-productor');
  if (saludo) {
    saludo.textContent = valor === 'todos'
        ? 'Panel de Productores Rurales'
        : `¡Hola, ${valor.split(' ')[0]}!`;
  }
  renderizarTodoProductor();
}

/* ================= KPIS ================= */
function renderizarKpis() {
  const lotes = obtenerLotesVisibles();
  const totalUnidades = lotes.reduce((acc, l) => acc + l.stock, 0);
  const enAlerta = lotes.filter(l => obtenerDiasRestantes(l) <= 10 && l.stock > 0).length;
  const valorInventario = lotes.reduce((acc, l) => acc + l.stock * l.precio, 0);
  const ingresoDirectoRuta = estadoProd.rutaActiva.acumuladoPreventa * 0.8;

  document.getElementById('kpi-unidades').textContent = totalUnidades;
  document.getElementById('kpi-lotes-sub').textContent = `${lotes.length} lotes activos registrados`;
  document.getElementById('kpi-alertas').textContent = enAlerta;
  document.getElementById('kpi-valor').textContent = `$${valorInventario.toLocaleString('es-MX')}`;
  document.getElementById('kpi-ingreso').textContent = `$${ingresoDirectoRuta.toFixed(0)}`;
}

/* ================= ALERTAS DE CADUCIDAD Y MERMAS ================= */
function renderizarAlertas() {
  const contenedor = document.getElementById('lista-alertas-merma');
  const badge = document.getElementById('badge-total-alertas');
  if (!contenedor) return;

  const alertas = obtenerLotesVisibles()
      .filter(l => obtenerDiasRestantes(l) <= 10 && l.stock > 0)
      .sort((a, b) => obtenerDiasRestantes(a) - obtenerDiasRestantes(b));

  if (badge) {
    badge.textContent = `${alertas.length} ${alertas.length === 1 ? 'alerta activa' : 'alertas activas'}`;
    badge.className = `contador-pill ${alertas.length > 0 ? 'urgente' : ''}`;
  }

  if (alertas.length === 0) {
    contenedor.innerHTML = `
      <div class="sin-alertas">
        ✓ Todos los lotes visibles tienen margen de frescura óptimo. Sin riesgo inmediato de merma.
      </div>
    `;
    return;
  }

  contenedor.innerHTML = alertas.map(lote => {
    const dias = obtenerDiasRestantes(lote);
    const esCritica = dias <= 5;
    const precioConDescuento = Math.round((lote.precioOriginal || lote.precio) * 0.8);

    return `
      <article class="alerta-merma-card ${esCritica ? 'critica' : ''}">
        <div class="alerta-info">
          <div class="alerta-titulo-fila">
            <strong>${lote.nombre} (${lote.id})</strong>
            <span class="tag-dias">Vence en ${dias} ${dias === 1 ? 'día' : 'días'}</span>
            ${lote.descuentoAplicado ? '<span class="tag-rescatado">✓ Descuento -20% activo en Tienda</span>' : ''}
          </div>
          <p>
            ${lote.comunidad} · Existencia: <strong>${lote.stock} ${lote.unidad}(s)</strong> ·
            Caducidad: ${lote.fechaCaducidad} ·
            ${lote.descuentoAplicado
        ? `Precio actual de rescate: <strong>$${lote.precio}.00 MXN</strong> (antes $${lote.precioOriginal}.00)`
        : `Sugerencia: bajar a <strong>$${precioConDescuento}.00 MXN (-20%)</strong> para desplazar antes del viernes.`}
          </p>
        </div>

        <div class="alerta-acciones">
          ${lote.descuentoAplicado
        ? `<button type="button" class="btn btn-revertir" onclick="alternarDescuento('${lote.id}')">Restaurar precio</button>`
        : `<button type="button" class="btn btn-descuento" onclick="alternarDescuento('${lote.id}')">Aplicar -20% rescate</button>`}
          <a href="trazabilidad.html?lote=${encodeURIComponent(lote.id)}" class="btn btn-qr btn-mini">Ver etiqueta</a>
          <button type="button" class="btn btn-merma" onclick="abrirModalMerma('${lote.id}')">Reportar merma</button>
        </div>
      </article>
    `;
  }).join('');
}

function alternarDescuento(loteId) {
  const lote = estadoProd.lotes.find(l => l.id === loteId);
  if (!lote) return;

  if (!lote.descuentoAplicado) {
    lote.precioOriginal = lote.precioOriginal || lote.precio;
    lote.precioReferencia = Math.max(lote.precioReferencia || 0, lote.precioOriginal);
    lote.precio = Math.max(1, Math.round(lote.precioOriginal * 0.8));
    lote.descuentoAplicado = true;

    estadoProd.actividadCampo.unshift({
      tipo: 'rescate',
      texto: `Descuento -20% activado en ${lote.id} (${lote.nombre}) → $${lote.precio} MXN.`,
      fecha: 'Hace un momento · Tienda actualizada'
    });
    mostrarToast(`Descuento -20% aplicado a ${lote.id}. Ya se refleja en la tienda y trazabilidad.`);
  } else {
    lote.precio = lote.precioOriginal || lote.precio;
    lote.descuentoAplicado = false;
    mostrarToast(`Precio original restaurado para ${lote.id}.`);
  }

  guardarEstado(estadoProd);
  renderizarTodoProductor();
}

/* ================= INVENTARIO EN TIEMPO REAL ================= */
function renderizarInventario() {
  const contenedor = document.getElementById('lista-inventario');
  const badge = document.getElementById('badge-total-lotes');
  if (!contenedor) return;

  const lotes = obtenerLotesVisibles();
  if (badge) {
    badge.textContent = `${lotes.length} ${lotes.length === 1 ? 'lote' : 'lotes'}`;
  }

  contenedor.innerHTML = lotes.map(lote => `
    <article class="item-inventario">
      <img src="${lote.imagen}" alt="${lote.nombre}" class="inv-foto" onerror="this.style.display='none'" />

      <div class="inv-detalle">
        <h4>${lote.nombre}</h4>
        <div class="inv-meta">
          <span><strong>${lote.id}</strong></span>
          <span>${lote.productor}</span>
          <span>${lote.comunidad}</span>
          <span>Cad: ${lote.fechaCaducidad}</span>
        </div>
        <div class="inv-precio-linea">
          <strong>$${lote.precio.toFixed(2)} MXN / ${lote.unidad}</strong>
          ${lote.descuentoAplicado
      ? `<span class="tag-rescatado">Rescate -20% (antes $${lote.precioOriginal})</span>`
      : `<span style="font-size: 0.76rem; color: var(--hoja);">80% productor: $${(lote.precio * 0.8).toFixed(0)} MXN</span>`}
        </div>
      </div>

      <div class="inv-controles">
        <div class="stepper-stock" aria-label="Ajustar stock de ${lote.nombre}">
          <button type="button" class="btn-qty" onclick="ajustarStock('${lote.id}', -1)">−</button>
          <span>${lote.stock} ${lote.unidad}</span>
          <button type="button" class="btn-qty" onclick="ajustarStock('${lote.id}', 1)">+</button>
        </div>

        <div class="inv-links">
          <a href="trazabilidad.html?lote=${encodeURIComponent(lote.id)}" class="btn btn-qr btn-mini">
            Ver etiqueta y trazabilidad
          </a>
        </div>
      </div>
    </article>
  `).join('');
}

function ajustarStock(loteId, delta) {
  const lote = estadoProd.lotes.find(l => l.id === loteId);
  if (!lote) return;

  lote.stock = Math.max(0, lote.stock + delta);
  guardarEstado(estadoProd);
  renderizarTodoProductor();
}

/* ================= SIDEBAR: RUTA Y BITÁCORA ================= */
function renderizarRutaProductor() {
  const el = document.getElementById('ruta-sidebar-productor');
  if (!el) return;

  const ruta = estadoProd.rutaActiva;
  const porcentaje = Math.min(100, Math.round((ruta.acumuladoPreventa / ruta.umbralMinimo) * 100));
  const faltante = Math.max(0, ruta.umbralMinimo - ruta.acumuladoPreventa);
  const confirmada = faltante === 0;
  const ingresoProductores = ruta.acumuladoPreventa * 0.8;

  el.innerHTML = `
    <div class="ruta-encabezado">
      <span class="ruta-etiqueta">Logística Semanal</span>
      <span class="estado-pill ${confirmada ? 'confirmada' : ''}">
        ${confirmada ? '✓ Viaje confirmado' : `${porcentaje}% del umbral`}
      </span>
    </div>
    <div class="ruta-titulo">${ruta.nombre}</div>
    <div class="barra-progreso">
      <div class="barra-relleno" style="width: ${porcentaje}%"></div>
    </div>
    <div class="ruta-cifras">
      <span>Preventa: <strong>$${ruta.acumuladoPreventa.toFixed(2)}</strong></span>
      <span>Mínimo: <strong>$${ruta.umbralMinimo.toFixed(0)}</strong></span>
    </div>
    <div class="ruta-metricas">
      <div class="mini-metrica">
        <span>Pago a productores (80%)</span>
        <strong>$${ingresoProductores.toFixed(2)} MXN</strong>
      </div>
      <div class="mini-metrica">
        <span>Pedidos asegurados</span>
        <strong>${estadoProd.pedidos.length} entregas</strong>
      </div>
    </div>
    <p class="ruta-nota">
      ${confirmada
      ? '¡Umbral cubierto! Los productores viajan con venta asegurada y cero pérdidas de flete.'
      : `Faltan <strong>$${faltante.toFixed(2)} MXN</strong> en preventas antes del jueves a las 18:00 h para activar el viaje.`}
    </p>
  `;
}

function renderizarBitacora() {
  const ul = document.getElementById('lista-bitacora');
  if (!ul) return;

  const items = estadoProd.actividadCampo.slice(0, 6);
  ul.innerHTML = items.map(item => `
    <li class="bitacora-item ${item.tipo === 'merma' ? 'merma' : (item.tipo === 'offline' ? 'offline' : '')}">
      ${item.texto}
      <small>${item.fecha}</small>
    </li>
  `).join('');
}

/* ================= MODAL NUEVA COSECHA ================= */
function abrirModalCosecha() {
  cerrarModalesProd();
  const inputCad = document.getElementById('nueva-caducidad');
  if (inputCad && !inputCad.value) {
    const sugerida = new Date();
    sugerida.setDate(sugerida.getDate() + 4);
    inputCad.value = sugerida.toISOString().split('T')[0];
  }

  const avisoOffline = document.getElementById('aviso-modal-offline');
  const btnSubmit = document.getElementById('btn-submit-cosecha');
  if (avisoOffline) avisoOffline.style.display = estadoProd.modoOffline ? 'block' : 'none';
  if (btnSubmit) {
    btnSubmit.textContent = estadoProd.modoOffline
        ? 'Guardar en cola local (sin señal)'
        : 'Publicar cosecha y generar código QR';
  }

  document.getElementById('modal-cosecha')?.classList.add('abierto');
  document.getElementById('drawer-backdrop')?.classList.add('visible');
  document.body.classList.add('sin-scroll');
}

function guardarNuevaCosecha(event) {
  event.preventDefault();

  const nombre = document.getElementById('nueva-nombre').value.trim();
  const productor = document.getElementById('nueva-productor').value.trim();
  const comunidad = document.getElementById('nueva-comunidad').value;
  const categoria = document.getElementById('nueva-categoria').value;
  const precio = parseFloat(document.getElementById('nueva-precio').value) || 50;
  const unidad = document.getElementById('nueva-unidad').value.trim() || 'pieza';
  const stock = parseInt(document.getElementById('nueva-stock').value, 10) || 10;
  const fechaCaducidad = document.getElementById('nueva-caducidad').value;
  const imagen = document.getElementById('nueva-imagen').value;
  const metodo = document.getElementById('nueva-metodo').value.trim();

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const cad = new Date(`${fechaCaducidad}T00:00:00`);
  const diffDias = Math.max(1, Math.round((cad - hoy) / 86400000));

  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fechaCosecha = `${hoy.getDate()} ${meses[hoy.getMonth()]} ${hoy.getFullYear()}`;

  const datosBase = {
    nombre,
    descripcionCorta: `Cosecha recién registrada en ${comunidad}, lista para la ruta consolidada del viernes.`,
    categoria,
    productor,
    comunidad,
    municipio: 'Othón P. Blanco, Q. Roo',
    precio,
    precioReferencia: Math.round(precio * 1.28),
    unidad,
    stock,
    imagen,
    fechaCosecha,
    fechaCaducidad,
    diasParaVencer: diffDias,
    descuentoAplicado: false,
    metodoCosecha: metodo || 'Cultivo artesanal y tradicional sin intermediarios en Othón P. Blanco.',
    criterioEcologico: 'Empaque retornable con etiqueta térmica biodegradable libre de BPA.'
  };

  if (estadoProd.modoOffline) {
    const horaCaptura = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    estadoProd.colaOffline.push({ ...datosBase, horaCaptura });
    estadoProd.actividadCampo.unshift({
      tipo: 'offline',
      texto: `Cosecha en cola local sin señal: ${nombre} (${stock} ${unidad}) en ${comunidad}.`,
      fecha: `Guardado en dispositivo · ${horaCaptura}`
    });

    guardarEstado(estadoProd);
    document.getElementById('form-nueva-cosecha').reset();
    cerrarModalesProd();
    renderizarTodoProductor();
    mostrarToast(`Sin señal: "${nombre}" guardado en cola local. Conecta Starlink para subirlo.`);
    return;
  }

  const nuevoId = generarSiguienteIdLote();
  estadoProd.lotes.unshift({ id: nuevoId, ...datosBase });
  estadoProd.actividadCampo.unshift({
    tipo: 'alta',
    texto: `Nuevo lote ${nuevoId}: ${nombre} (${stock} ${unidad}) en ${comunidad}.`,
    fecha: 'Registrado en campo · QR generado'
  });

  guardarEstado(estadoProd);
  document.getElementById('form-nueva-cosecha').reset();
  cerrarModalesProd();
  poblarSelectorProductores();
  renderizarTodoProductor();
  mostrarToast(`¡${nuevoId} publicado en tienda y listo para imprimir etiqueta QR!`);
}

/* ================= MODAL REPORTAR MERMA ================= */
function abrirModalMerma(loteId) {
  const lote = estadoProd.lotes.find(l => l.id === loteId);
  if (!lote) return;

  loteMermaSeleccionado = lote;
  document.getElementById('merma-lote-titulo').textContent = `${lote.nombre} (${lote.id})`;
  document.getElementById('merma-stock-actual').textContent = `Existencia actual: ${lote.stock} ${lote.unidad}(s)`;
  const inputCant = document.getElementById('merma-cantidad');
  inputCant.max = lote.stock;
  inputCant.value = Math.min(2, lote.stock);

  document.getElementById('modal-merma')?.classList.add('abierto');
  document.getElementById('drawer-backdrop')?.classList.add('visible');
  document.body.classList.add('sin-scroll');
}

function confirmarMerma(event) {
  event.preventDefault();
  if (!loteMermaSeleccionado) return;

  const cantidad = Math.min(
      loteMermaSeleccionado.stock,
      Math.max(1, parseInt(document.getElementById('merma-cantidad').value, 10) || 1)
  );
  const motivo = document.getElementById('merma-motivo').value;

  loteMermaSeleccionado.stock = Math.max(0, loteMermaSeleccionado.stock - cantidad);
  estadoProd.mermas.unshift({
    loteId: loteMermaSeleccionado.id,
    producto: loteMermaSeleccionado.nombre,
    comunidad: loteMermaSeleccionado.comunidad,
    cantidad,
    unidad: loteMermaSeleccionado.unidad,
    motivo,
    fecha: new Date().toLocaleDateString('es-MX')
  });

  estadoProd.actividadCampo.unshift({
    tipo: 'merma',
    texto: `Merma reportada en ${loteMermaSeleccionado.id}: −${cantidad} ${loteMermaSeleccionado.unidad} (${motivo}).`,
    fecha: 'Registrado en bitácora de calidad'
  });

  guardarEstado(estadoProd);
  cerrarModalesProd();
  renderizarTodoProductor();
  mostrarToast(`Merma descontada de ${loteMermaSeleccionado.id}. Inventario actualizado.`);
}

function cerrarModalesProd() {
  document.getElementById('modal-cosecha')?.classList.remove('abierto');
  document.getElementById('modal-merma')?.classList.remove('abierto');
  document.getElementById('drawer-backdrop')?.classList.remove('visible');
  document.body.classList.remove('sin-scroll');
}

function renderizarTodoProductor() {
  renderizarConectividadCampo();
  renderizarKpis();
  renderizarAlertas();
  renderizarInventario();
  renderizarRutaProductor();
  renderizarBitacora();
}

document.addEventListener('DOMContentLoaded', () => {
  estadoProd = obtenerEstado();
  asegurarBitacora();
  poblarSelectorProductores();
  renderizarTodoProductor();

  // Barra de scroll acelerada por GPU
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
    if (e.key === 'Escape') cerrarModalesProd();
  });
});