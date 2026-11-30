const CLAVE_CARRITO = 'kuxaan_carrito_v1';
const CLAVE_MIS_FOLIOS = 'kuxaan_mis_folios_v1';
let wakeLockRecibo = null;

function activarWakeLockRecibo() {
  try {
    if ('wakeLock' in navigator && !wakeLockRecibo) {
      navigator.wakeLock.request('screen').then(lock => {
        wakeLockRecibo = lock;
        lock.addEventListener('release', () => {
          wakeLockRecibo = null;
        });
      }).catch(() => {});
    }
  } catch (_) {}
}

function obtenerMisFolios() {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE_MIS_FOLIOS) || '[]');
    return Array.isArray(lista) ? lista : [];
  } catch (_) {
    return [];
  }
}

function registrarMiFolio(folio) {
  try {
    const actuales = obtenerMisFolios().filter(f => f !== folio);
    actuales.unshift(folio);
    localStorage.setItem(CLAVE_MIS_FOLIOS, JSON.stringify(actuales.slice(0, 8)));
  } catch (_) {}
}

function guardarCarrito() {
  try {
    localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
  } catch (_) {}
}

function cargarCarrito() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_CARRITO) || '[]');
    if (!Array.isArray(guardado)) return [];

    // Sincroniza stock y precio actual del lote (por si se agotó o se aplicó -20%)
    return guardado
        .map(item => {
          const lote = estado.lotes.find(l => l.id === item.id);
          if (!lote || lote.stock <= 0) return null;
          return {
            id: lote.id,
            nombre: lote.nombre,
            precio: lote.precio,
            precioReferencia: lote.precioOriginal || lote.precioReferencia || lote.precio,
            imagen: lote.imagen,
            cantidad: Math.min(Math.max(1, parseInt(item.cantidad, 10) || 1), lote.stock)
          };
        })
        .filter(Boolean);
  } catch (_) {
    return [];
  }
}

let estado = obtenerEstado();
let carrito = cargarCarrito();
let filtroActual = 'todos';

/* ================= UI Y UTILIDADES ================= */
function obtenerIniciales(nombre) {
  return String(nombre || 'KX')
      .split(' ')
      .slice(0, 2)
      .map(p => p[0])
      .join('')
      .toUpperCase();
}

function mostrarToast(mensaje) {
  const toast = document.getElementById('toast-aviso');
  if (!toast) return;
  toast.textContent = mensaje;
  toast.classList.add('visible');
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => {
    toast.classList.remove('visible');
  }, 3400);
}

function toggleMenuMovil() {
  document.getElementById('menu-movil')?.classList.toggle('abierto');
}

function abrirCanasta() {
  cerrarModales();
  document.getElementById('drawer-canasta')?.classList.add('abierto');
  document.getElementById('drawer-backdrop')?.classList.add('visible');
  document.body.classList.add('sin-scroll');
}

function cerrarCanasta() {
  document.getElementById('drawer-canasta')?.classList.remove('abierto');
  document.getElementById('drawer-backdrop')?.classList.remove('visible');
  document.body.classList.remove('sin-scroll');
}

function cerrarModales() {
  document.getElementById('modal-producto')?.classList.remove('abierto');
  document.getElementById('modal-recibo')?.classList.remove('abierto');
  document.getElementById('modal-rastreo')?.classList.remove('abierto');
}

function cerrarTodo() {
  cerrarCanasta();
  cerrarModales();
}

function elegirPuntoRapido(nombrePunto) {
  const select = document.getElementById('punto-recoleccion');
  if (select) {
    select.value = nombrePunto;
    mostrarToast(`Punto seleccionado: ${nombrePunto}`);
    abrirCanasta();
  }
}

/* ================= CUENTA REGRESIVA CIERRE DE PREVENTA ================= */
function actualizarCuentaRegresiva() {
  const el = document.getElementById('contador-cierre');
  if (!el) return;

  let tiempoEl = document.getElementById('contador-cierre-tiempo');
  if (!tiempoEl) {
    el.innerHTML =
        '<span class="punto-vivo" style="display: inline-block; width: 7px; height: 7px; margin-right: 6px; vertical-align: middle;"></span>Cierre de preventa: <strong id="contador-cierre-tiempo" style="font-variant-numeric: tabular-nums;"></strong>';
    tiempoEl = document.getElementById('contador-cierre-tiempo');
  }

  const ahora = new Date();
  const cierre = new Date(ahora);
  const diasHastaJueves = (4 - ahora.getDay() + 7) % 7;
  cierre.setDate(ahora.getDate() + diasHastaJueves);
  cierre.setHours(18, 0, 0, 0);
  if (cierre <= ahora) cierre.setDate(cierre.getDate() + 7);

  const diffMs = Math.max(0, cierre - ahora);
  const dias = Math.floor(diffMs / 86400000);
  const horas = Math.floor((diffMs % 86400000) / 3600000);
  const mins = Math.floor((diffMs % 3600000) / 60000);
  const segs = Math.floor((diffMs % 60000) / 1000);

  const hh = String(horas).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const ss = String(segs).padStart(2, '0');
  const parteDias = dias > 0 ? `${dias} ${dias === 1 ? 'día' : 'días'} · ` : '';

  tiempoEl.textContent = `${parteDias}${hh}h ${mm}m ${ss}s`;
}

/* ================= CAMPAÑA DE RUTA ================= */
function renderizarRuta() {
  const ruta = estado.rutaActiva;
  const porcentaje = Math.min(100, Math.round((ruta.acumuladoPreventa / ruta.umbralMinimo) * 100));
  const faltante = Math.max(0, ruta.umbralMinimo - ruta.acumuladoPreventa);
  const confirmada = faltante === 0;

  const infoRuta = document.getElementById('info-ruta');
  if (infoRuta) {
    infoRuta.innerHTML = `
      <div class="ruta-encabezado">
        <span class="ruta-etiqueta">Campaña de Ruta Activa</span>
        <span class="estado-pill ${confirmada ? 'confirmada' : ''}">
          ${confirmada ? `${iconoKuxaan('check', 14)} Salida confirmada` : `${porcentaje}% del mínimo`}
        </span>
      </div>
      <div class="ruta-titulo">${ruta.nombre}</div>
      <div class="barra-progreso">
        <div class="barra-relleno" style="width: ${porcentaje}%"></div>
      </div>
      <div class="ruta-cifras">
        <span>Preventas: <strong>$${ruta.acumuladoPreventa.toFixed(2)} MXN</strong></span>
        <span>Mínimo: <strong>$${ruta.umbralMinimo.toFixed(2)}</strong></span>
      </div>
      <div class="ruta-metricas">
        <div class="mini-metrica">
          <span>Familias y cocinas</span>
          <strong>${estado.pedidos.length} pedidos activos</strong>
        </div>
        <div class="mini-metrica">
          <span>Meta semanal</span>
          <strong>$${ruta.metaSemanal.toLocaleString('es-MX')} MXN</strong>
        </div>
      </div>
      <p class="ruta-nota">
        ${confirmada
        ? 'Viaje costeable confirmado desde El Ingenio y Álvaro Obregón. Aún puedes sumar tu canasta para este viernes.'
        : `Faltan <strong>$${faltante.toFixed(2)} MXN</strong> en preventas para asegurar el viaje sin riesgo para los productores.`}
      </p>
    `;
  }

  const avisoCanasta = document.getElementById('aviso-canasta-ruta');
  if (avisoCanasta) {
    avisoCanasta.innerHTML = confirmada
        ? `${iconoKuxaan('check', 14)} Ruta del viernes confirmada · Tu pedido sale garantizado.`
        : `Faltan $${faltante.toFixed(2)} MXN para confirmar la salida de este viernes.`;
  }
}

/* ================= CATÁLOGO, FILTROS Y BÚSQUEDA ================= */
function aplicarFiltro(valor, boton) {
  filtroActual = valor;
  document.querySelectorAll('.btn-filtro').forEach(b => b.classList.remove('activo'));
  if (boton) boton.classList.add('activo');
  renderizarCatalogo();
}

function renderizarCatalogo() {
  const contenedor = document.getElementById('lista-productos');
  const contador = document.getElementById('contador-resultados');
  if (!contenedor) return;

  const termino = (document.getElementById('buscador')?.value || '').trim().toLowerCase();
  const orden = document.getElementById('orden-productos')?.value || 'defecto';

  let lista = estado.lotes.filter(lote => {
    const pasaCategoria =
        filtroActual === 'todos' ||
        lote.categoria === filtroActual ||
        lote.comunidad === filtroActual;

    const textoBuscable = `${lote.nombre} ${lote.productor} ${lote.comunidad} ${lote.id}`.toLowerCase();
    const pasaBusqueda = !termino || textoBuscable.includes(termino);

    return pasaCategoria && pasaBusqueda;
  });

  if (orden === 'precio-asc') lista.sort((a, b) => a.precio - b.precio);
  if (orden === 'precio-desc') lista.sort((a, b) => b.precio - a.precio);
  if (orden === 'caducidad') lista.sort((a, b) => a.diasParaVencer - b.diasParaVencer);

  if (contador) {
    contador.textContent = `${lista.length} ${lista.length === 1 ? 'lote disponible' : 'lotes disponibles'}`;
  }

  if (lista.length === 0) {
    contenedor.innerHTML = `
      <div class="estado-vacio-catalogo">
        <p><strong>No encontramos cosechas con ese filtro.</strong></p>
        <p style="font-size: 0.85rem; margin-top: 0.3rem;">Prueba otra palabra o muestra todos los lotes de esta semana.</p>
      </div>
    `;
    return;
  }

  contenedor.innerHTML = lista.map((lote, index) => {
    const enRescate = Boolean(lote.descuentoAplicado);
    const precioAnterior = enRescate ? (lote.precioOriginal || lote.precioReferencia) : lote.precioReferencia;
    const ahorro = precioAnterior ? Math.max(0, precioAnterior - lote.precio) : 0;
    const pagoProductor = (lote.precio * 0.8).toFixed(0);
    const delayMs = Math.min(index, 6) * 45;

    const badgeSuperiorDerecha = enRescate
        ? `<span class="badge-ahorro" style="background:#fef3c7;color:#92400e;border:1px solid #fde68a;">Rescate -20% · Evita merma</span>`
        : (ahorro > 0 ? `<span class="badge-ahorro">Ahorras ~$${ahorro}</span>` : '');

    const textoPrecioTachado = enRescate && lote.precioOriginal
        ? `<span class="precio-tachado">Antes $${Number(lote.precioOriginal).toFixed(2)}</span>`
        : (lote.precioReferencia ? `<span class="precio-tachado">Prom. ciudad $${lote.precioReferencia}.00</span>` : '');

    return `
      <article class="tarjeta-producto" style="animation-delay: ${delayMs}ms;">
        <div class="foto-contenedor" onclick="abrirDetalleProducto('${lote.id}')">
          <img src="${lote.imagen}" alt="${lote.nombre}" loading="lazy" decoding="async" onerror="this.style.display='none'" />
          <span class="badge-origen">${lote.comunidad}</span>
          ${badgeSuperiorDerecha}
          <button type="button" class="btn-vista-rapida" onclick="event.stopPropagation(); abrirDetalleProducto('${lote.id}')">
            Ver origen
          </button>
        </div>

        <div class="tarjeta-cuerpo">
          <div>
            <div class="meta-lote">
              <span>${lote.id} · Origen QR</span>
              <span>Cosecha: ${lote.fechaCosecha}</span>
            </div>
            <h4>${lote.nombre}</h4>
            <p class="descripcion-corta">${lote.descripcionCorta || ''}</p>
            <div class="productor-chip">
              <span class="avatar-iniciales">${obtenerIniciales(lote.productor)}</span>
              <span>${lote.productor}</span>
            </div>
          </div>

          <div class="tarjeta-pie">
            <div class="precio-bloque">
              <div>
                ${textoPrecioTachado}
                <span class="precio-valor" style="${enRescate ? 'color:#b45309;' : ''}">$${lote.precio.toFixed(2)}</span>
                <span class="precio-unidad">MXN / ${lote.unidad}</span>
              </div>
              <span class="stock-pill">${lote.stock} disp.</span>
            </div>

            <div class="nota-pago-directo">
            ${iconoKuxaan('check', 14)} $${pagoProductor} MXN van directo al productor
            </div>

            <div class="acciones-producto">
              <button
                type="button"
                class="btn btn-primario"
                style="flex: 1;"
                onclick="agregarAlCarrito('${lote.id}', this)"
                ${lote.stock <= 0 ? 'disabled' : ''}
              >
                ${lote.stock > 0 ? '+ Agregar' : 'Agotado'}
              </button>
              <a class="btn btn-qr" href="trazabilidad.html?lote=${encodeURIComponent(lote.id)}" title="Ver etiqueta y trazabilidad">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                  <rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zm4 4h3v3h-3zm-4 3h2"/>
                </svg>
                Trazabilidad
              </a>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

/* ================= MODAL VISTA RÁPIDA (2 COLUMNAS LIMPIAS) ================= */
function abrirDetalleProducto(loteId) {
  const lote = estado.lotes.find(l => l.id === loteId);
  const modal = document.getElementById('modal-producto');
  const contenido = document.getElementById('modal-producto-contenido');
  if (!lote || !modal || !contenido) return;

  const enRescate = Boolean(lote.descuentoAplicado);
  const ahorro = lote.precioReferencia ? Math.max(0, lote.precioReferencia - lote.precio) : 0;

  const badgeModal = enRescate
      ? `<span class="badge-ahorro" style="top: auto; bottom: 1rem; left: 1rem; right: auto; background:#fef3c7; color:#92400e; border:1px solid #fde68a;">Rescate -20% · Evita merma</span>`
      : (ahorro > 0 ? `<span class="badge-ahorro" style="top: auto; bottom: 1rem; left: 1rem; right: auto;">Directo del campo · Ahorras ~$${ahorro}</span>` : '');

  const precioTachadoModal = enRescate && lote.precioOriginal
      ? `<span class="precio-tachado">Antes $${Number(lote.precioOriginal).toFixed(2)}</span>`
      : (lote.precioReferencia ? `<span class="precio-tachado">Prom. ciudad $${lote.precioReferencia}.00</span>` : '');

  contenido.innerHTML = `
    <div class="modal-split">
      <div class="modal-media">
        <img src="${lote.imagen}" alt="${lote.nombre}" class="modal-foto-split" />
        <span class="badge-origen" style="top: 1rem; left: 1rem;">${lote.comunidad}, ${lote.municipio}</span>
        ${badgeModal}
      </div>

      <div class="modal-cuerpo">
        <div>
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.75rem; margin-bottom: 0.4rem;">
            <span class="seccion-eyebrow" style="margin: 0;">Lote ${lote.id} · Cosecha ${lote.fechaCosecha}</span>
            <button type="button" class="btn-cerrar" onclick="cerrarTodo()" aria-label="Cerrar">✕</button>
          </div>

          <h3 style="font-size: 1.45rem; color: var(--selva); line-height: 1.2; margin-bottom: 0.45rem;">${lote.nombre}</h3>
          <p style="font-size: 0.86rem; color: var(--texto-suave);">Producido por <strong>${lote.productor}</strong></p>

          <div class="ficha-datos">
            <div><strong>Método de cosecha:</strong> ${lote.metodoCosecha}</div>
            <div><strong>Criterio ecológico:</strong> ${lote.criterioEcologico}</div>
            <div><strong>Frescura y lote:</strong> ${lote.stock} ${lote.unidad}(s) disponibles · Caducidad ${lote.fechaCaducidad}</div>
          </div>
        </div>

        <div>
          <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.9rem;">
            <div>
              ${precioTachadoModal}
              <span class="precio-valor" style="${enRescate ? 'color:#b45309;' : ''}">$${lote.precio.toFixed(2)}</span>
              <span class="precio-unidad">MXN / ${lote.unidad}</span>
            </div>
            <span style="font-size: 0.76rem; color: var(--hoja); font-weight: 700;">80% directo al productor</span>
          </div>

          <div style="display: flex; gap: 0.55rem;">
            <a href="trazabilidad.html?lote=${encodeURIComponent(lote.id)}" class="btn btn-qr">Ver etiqueta y trazabilidad</a>
            <button type="button" class="btn btn-primario" style="flex: 1;" onclick="agregarAlCarrito('${lote.id}'); cerrarTodo(); abrirCanasta();" ${lote.stock <= 0 ? 'disabled' : ''}>
              + Agregar a canasta
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  modal.classList.add('abierto');
  document.getElementById('drawer-backdrop')?.classList.add('visible');
  document.body.classList.add('sin-scroll');
}

/* ================= CARRITO ================= */
function animarBadge() {
  const badge = document.getElementById('badge-canasta');
  if (!badge) return;
  badge.classList.remove('rebote');
  void badge.offsetWidth;
  badge.classList.add('rebote');
}

function agregarAlCarrito(loteId, boton) {
  const lote = estado.lotes.find(l => l.id === loteId);
  if (!lote || lote.stock <= 0) return;

  const existente = carrito.find(item => item.id === loteId);
  if (existente) {
    if (existente.cantidad < lote.stock) {
      existente.cantidad += 1;
      existente.precio = lote.precio;
      mostrarToast(`+1 ${lote.nombre} en tu canasta.`);
    } else {
      mostrarToast('Ya agregaste todo el stock disponible de este lote.');
      return;
    }
  } else {
    carrito.push({
      id: lote.id,
      nombre: lote.nombre,
      precio: lote.precio,
      precioReferencia: lote.precioOriginal || lote.precioReferencia || lote.precio,
      imagen: lote.imagen,
      cantidad: 1
    });
    mostrarToast(`Agregado: ${lote.nombre}`);
  }

  if (boton) {
    const textoOriginal = boton.textContent;
    boton.innerHTML = `${iconoKuxaan('check', 14)} Agregado`;
    boton.classList.add('confirmado');
    setTimeout(() => {
      boton.textContent = textoOriginal;
      boton.classList.remove('confirmado');
    }, 900);
  }

  animarBadge();
  renderizarCarrito();
}

function cambiarCantidad(loteId, delta) {
  const item = carrito.find(i => i.id === loteId);
  const lote = estado.lotes.find(l => l.id === loteId);
  if (!item || !lote) return;

  item.cantidad += delta;
  if (item.cantidad <= 0) {
    carrito = carrito.filter(i => i.id !== loteId);
  } else if (item.cantidad > lote.stock) {
    item.cantidad = lote.stock;
  }
  renderizarCarrito();
}

function renderizarCarrito() {
  guardarCarrito();
  const lista = document.getElementById('items-carrito');
  const totalEl = document.getElementById('total-carrito');
  const productorEl = document.getElementById('pago-productor');
  const colectivoEl = document.getElementById('aporte-colectivo');
  const filaAhorro = document.getElementById('fila-ahorro');
  const ahorroEl = document.getElementById('ahorro-canasta');
  const contadorEl = document.getElementById('contador-items');
  const badgeHeader = document.getElementById('badge-canasta');
  const totalHeader = document.getElementById('total-header-canasta');
  const barraMovil = document.getElementById('barra-canasta-movil');
  const movilQty = document.getElementById('movil-qty');
  const movilTotal = document.getElementById('movil-total');

  const totalPiezas = carrito.reduce((acc, i) => acc + i.cantidad, 0);
  const total = carrito.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
  const ahorroTotal = carrito.reduce((acc, i) => acc + Math.max(0, (i.precioReferencia - i.precio) * i.cantidad), 0);

  if (contadorEl) contadorEl.textContent = `${totalPiezas} ${totalPiezas === 1 ? 'producto' : 'productos'}`;
  if (badgeHeader) badgeHeader.textContent = totalPiezas;
  if (totalHeader) totalHeader.textContent = `$${total.toFixed(2)}`;

  if (barraMovil) {
    barraMovil.classList.toggle('visible', totalPiezas > 0);
    if (movilQty) movilQty.textContent = `${totalPiezas} ${totalPiezas === 1 ? 'producto' : 'productos'} en canasta`;
    if (movilTotal) movilTotal.textContent = `$${total.toFixed(2)} MXN →`;
  }

  if (!lista || !totalEl) return;

  if (carrito.length === 0) {
    lista.innerHTML = '<div class="canasta-vacia">Tu canasta está vacía. Agrega cosechas de El Ingenio o Álvaro Obregón para apartar en la ruta del viernes.</div>';
    totalEl.textContent = '$0.00 MXN';
    if (productorEl) productorEl.textContent = '$0.00 MXN';
    if (colectivoEl) colectivoEl.textContent = '$0.00 MXN';
    if (filaAhorro) filaAhorro.style.display = 'none';
    return;
  }

  lista.innerHTML = carrito.map(item => `
    <div class="item-canasta">
      <img src="${item.imagen}" alt="${item.nombre}" class="item-thumb" onerror="this.style.display='none'" />
      <div class="item-info">
        <strong>${item.nombre}</strong>
        <span>$${(item.precio * item.cantidad).toFixed(2)} MXN</span>
      </div>
      <div class="controles-qty">
        <button type="button" class="btn-qty" onclick="cambiarCantidad('${item.id}', -1)">−</button>
        <span style="min-width: 18px; text-align: center; font-size: 0.85rem; font-weight: 700;">${item.cantidad}</span>
        <button type="button" class="btn-qty" onclick="cambiarCantidad('${item.id}', 1)">+</button>
      </div>
    </div>
  `).join('');

  totalEl.textContent = `$${total.toFixed(2)} MXN`;
  if (productorEl) productorEl.textContent = `$${(total * 0.8).toFixed(2)} MXN`;
  if (colectivoEl) colectivoEl.textContent = `$${(total * 0.2).toFixed(2)} MXN`;

  if (filaAhorro && ahorroEl) {
    filaAhorro.style.display = ahorroTotal > 0 ? 'flex' : 'none';
    ahorroEl.textContent = `$${ahorroTotal.toFixed(2)} MXN`;
  }
}

/* ================= CONFIRMACIÓN Y COMPROBANTE ================= */
function confirmarPedido(event) {
  event.preventDefault();
  if (carrito.length === 0) {
    mostrarToast('Agrega al menos un producto antes de confirmar.');
    return;
  }

  const cliente = document.getElementById('cliente-nombre').value.trim() || 'Cliente Chetumal';
  const punto = document.getElementById('punto-recoleccion').value;
  let totalPedido = 0;

  carrito.forEach(item => {
    totalPedido += item.precio * item.cantidad;
    const lote = estado.lotes.find(l => l.id === item.id);
    if (lote) {
      lote.stock = Math.max(0, lote.stock - item.cantidad);
    }
  });

  const hoy = new Date();
  const fechaLocal = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;

  const itemsPedido = carrito.map(i => ({
    id: i.id,
    loteId: i.id,
    nombre: i.nombre,
    cantidad: i.cantidad
  }));

  const folio = `PED-${100 + estado.pedidos.length + 1}`;
  estado.rutaActiva.acumuladoPreventa += totalPedido;
  estado.pedidos.unshift({
    folio,
    cliente,
    punto,
    total: totalPedido,
    fecha: fechaLocal,
    entregado: false,
    items: itemsPedido
  });

  guardarEstado(estado);
  registrarMiFolio(folio);
  carrito = [];
  document.getElementById('cliente-nombre').value = '';

  renderizarRuta();
  renderizarCatalogo();
  renderizarCarrito();
  renderizarMisPedidos();
  cerrarCanasta();
  mostrarComprobante({ folio, cliente, punto, total: totalPedido });
}

function limpiarTextoQr(texto, maxLen = 40) {
  return String(texto || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\|/g, ' ')
      .replace(/[^\x20-\x7E]/g, '')
      .trim()
      .slice(0, maxLen);
}

function mostrarComprobante(pedido) {
  const modal = document.getElementById('modal-recibo');
  const contenido = document.getElementById('modal-recibo-contenido');
  if (!modal || !contenido) return;

  activarWakeLockRecibo();

  const clienteLimpio = limpiarTextoQr(pedido.cliente, 32);
  const puntoLimpio = limpiarTextoQr(pedido.punto, 48);
  const payloadQr = `KUXAAN|${pedido.folio}|${clienteLimpio}|${puntoLimpio}|${pedido.total.toFixed(2)}`;

  const textoWhatsapp = encodeURIComponent(
      `Hola Kuxa'an Confirmo mi preventa para la ruta del viernes:\n` +
      `• Folio: ${pedido.folio}\n` +
      `• Nombre: ${pedido.cliente}\n` +
      `• Punto en Chetumal: ${pedido.punto}\n` +
      `• Total apartado: $${pedido.total.toFixed(2)} MXN (80% directo al productor)`
  );

  contenido.innerHTML = `
    <div class="modal-cuerpo" style="text-align: center;">
      <div class="check-animado">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
      </div>
      <span class="seccion-eyebrow">Preventa confirmada</span>
      <h3 style="font-size: 1.45rem; color: var(--selva); margin-bottom: 0.25rem;">¡Gracias, ${pedido.cliente}!</h3>
      <p style="font-size: 0.84rem; color: var(--texto-suave);">Muestra este código QR en tu punto aliado de Chetumal al recoger tu canasta.</p>

      <div style="display: inline-flex; flex-direction: column; align-items: center; background: #fff; border: 2px solid var(--selva); border-radius: 16px; padding: 0.75rem; margin: 0.9rem auto 0.5rem;">
        <div id="qr-comprobante" style="width: 142px; height: 142px; display: grid; place-items: center;"></div>
        <span style="margin-top: 0.45rem; font-family: ui-monospace, monospace; font-size: 0.76rem; font-weight: 700; color: var(--selva);">${pedido.folio}</span>
      </div>

      <div class="ficha-datos" style="text-align: left; margin: 0.75rem 0 1rem;">
        <div><strong>Punto en Chetumal:</strong> ${pedido.punto}</div>
        <div><strong>Total apartado:</strong> $${pedido.total.toFixed(2)} MXN</div>
        <div><strong>Impacto directo:</strong> $${(pedido.total * 0.8).toFixed(2)} MXN van íntegros al productor rural (80%).</div>
      </div>

      <div style="display: grid; gap: 0.55rem;">
        <a
          href="https://wa.me/?text=${textoWhatsapp}"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-whatsapp-kuxaan"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
          </svg>
          Compartir comprobante por WhatsApp
        </a>
        <button type="button" class="btn btn-qr" style="width: 100%; padding: 0.72rem;" onclick="abrirRastreoPedido('${pedido.folio}')">
          Seguir estado de mi pedido
        </button>
        <button type="button" class="btn btn-primario" style="width: 100%; padding: 0.78rem;" onclick="cerrarTodo()">
          Listo, seguir explorando
        </button>
      </div>
    </div>
  `;

  modal.classList.add('abierto');
  document.getElementById('drawer-backdrop')?.classList.add('visible');
  document.body.classList.add('sin-scroll');

  const qrContenedor = document.getElementById('qr-comprobante');
  if (qrContenedor && typeof QRCode !== 'undefined') {
    const dibujarQr = texto => {
      qrContenedor.innerHTML = '';
      new QRCode(qrContenedor, {
        text: texto,
        width: 142,
        height: 142,
        colorDark: '#153120',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.L
      });
    };

    try {
      dibujarQr(payloadQr);
    } catch (_) {
      dibujarQr(`KUXAAN|${pedido.folio}`);
    }

    requestAnimationFrame(() => {
      const canvas = qrContenedor.querySelector('canvas');
      const img = qrContenedor.querySelector('img');
      if (canvas && (!img || !img.getAttribute('src'))) {
        canvas.style.display = 'block';
        if (img) img.style.display = 'none';
      }
    });
  } else if (qrContenedor) {
    qrContenedor.innerHTML =
        '<small style="color: var(--texto-suave); font-size: 0.72rem; text-align: center;">Librería QR no cargada. Usa el folio manual.</small>';
  }
}

function asegurarModalRastreo() {
  let modal = document.getElementById('modal-rastreo');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-rastreo';
    modal.className = 'modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Seguimiento de mi pedido');
    modal.innerHTML = '<div class="modal-caja modal-chico" id="modal-rastreo-contenido"></div>';
    document.body.appendChild(modal);
  }
  return {
    modal,
    contenido: document.getElementById('modal-rastreo-contenido')
  };
}

function normalizarTextoBusqueda(texto) {
  return String(texto || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
}

function coincideTitularPedido(nombreGuardado, nombreIngresado) {
  const limpioGuardado = normalizarTextoBusqueda(nombreGuardado);
  const limpioIngresado = normalizarTextoBusqueda(nombreIngresado);
  if (limpioIngresado.length < 3) return false;

  const palabrasGuardadas = limpioGuardado.split(' ').filter(Boolean);
  const palabrasIngresadas = limpioIngresado.split(' ').filter(Boolean);

  return palabrasIngresadas.every(p =>
      palabrasGuardadas.some(pg => pg === p || (p.length >= 4 && pg.startsWith(p)))
  );
}

function renderizarMisPedidos() {
  const bloque = document.getElementById('mis-pedidos-bloque');
  if (!bloque) return;

  const misFolios = obtenerMisFolios();
  const misPedidos = misFolios
      .map(folio => (estado.pedidos || []).find(p => p.folio.toUpperCase() === String(folio).toUpperCase()))
      .filter(Boolean);

  bloque.style.display = 'block';
  bloque.innerHTML = `
    <div class="drawer-seccion-titulo">Seguimiento de mi compra</div>

    <div class="rastreo-buscador-form">
      <input
        type="text"
        id="input-rastreo-folio"
        placeholder="Folio (ej. 104)"
        aria-label="Folio de pedido a rastrear"
        onkeydown="if(event.key==='Enter'){event.preventDefault();buscarPedidoPorFolio();}"
      />
      <input
        type="text"
        id="input-rastreo-nombre"
        placeholder="Nombre o apellido del titular"
        aria-label="Nombre del titular del pedido"
        onkeydown="if(event.key==='Enter'){event.preventDefault();buscarPedidoPorFolio();}"
      />
      <button type="button" class="btn btn-primario" onclick="buscarPedidoPorFolio()">
        Verificar y rastrear pedido
      </button>
    </div>

    ${
      misPedidos.length > 0
          ? `
          <div class="mis-pedidos-lista">
            ${misPedidos
              .map(
                  p => `
                <div class="item-mi-pedido">
                  <div>
                    <div>
                      <strong>${p.folio}</strong>
                      <span class="estado-mi-pedido ${p.entregado ? 'entregado' : ''}">
                       ${p.entregado ? `${iconoKuxaan('check', 14)} Entregado` : 'En proceso'}
                      </span>
                    </div>
                    <div style="color: var(--texto-suave); margin-top: 2px;">
                      ${p.punto} · $${Number(p.total).toFixed(2)} MXN
                    </div>
                  </div>
                  <div class="acciones-mi-pedido">
                    <button type="button" class="btn-rastrear-mini" onclick="abrirRastreoPedido('${p.folio}')">
                      ¿Dónde está?
                    </button>
                    <button type="button" class="btn-ver-qr-mini" onclick="reabrirQrPedido('${p.folio}')">
                      Ver QR
                    </button>
                  </div>
                </div>
              `
              )
              .join('')}
          </div>
        `
          : `<p style="font-size: 0.76rem; color: var(--texto-suave); margin: 0;">Para proteger tu QR, consulta cualquier pedido ingresando su folio y el nombre o apellido con el que se registró.</p>`
  }
  `;
}

function buscarPedidoPorFolio(event) {
  if (event) event.preventDefault();
  const inputFolio = document.getElementById('input-rastreo-folio');
  const inputNombre = document.getElementById('input-rastreo-nombre');

  let folio = (inputFolio?.value || '').trim().toUpperCase();
  const nombre = (inputNombre?.value || '').trim();

  if (!folio || !nombre) {
    mostrarToast('Ingresa tanto el folio como el nombre del titular para consultar el pedido.');
    return;
  }

  if (normalizarTextoBusqueda(nombre).length < 3) {
    mostrarToast('Escribe al menos 3 letras del nombre o apellido registrado.');
    return;
  }

  if (/^\d+$/.test(folio)) {
    folio = `PED-${folio}`;
  }

  estado = obtenerEstado();
  const pedido = (estado.pedidos || []).find(
      p => p.folio.toUpperCase() === folio && coincideTitularPedido(p.cliente, nombre)
  );

  if (!pedido) {
    mostrarToast('No encontramos un pedido que coincida con ese folio y nombre.');
    return;
  }

  registrarMiFolio(pedido.folio);
  if (inputFolio) inputFolio.value = '';
  if (inputNombre) inputNombre.value = '';
  renderizarMisPedidos();
  abrirRastreoPedido(pedido.folio);
}

function abrirRastreoPedido(folio) {
  estado = obtenerEstado();
  const pedido = (estado.pedidos || []).find(p => p.folio.toUpperCase() === String(folio).toUpperCase());
  if (!pedido) {
    mostrarToast(`No encontramos el folio ${folio}.`);
    return;
  }

  const { modal, contenido } = asegurarModalRastreo();
  if (!modal || !contenido) return;

  const rutaConfirmada = estado.rutaActiva.acumuladoPreventa >= estado.rutaActiva.umbralMinimo;
  const entregado = Boolean(pedido.entregado);
  const horaEntrega = pedido.horaEntrega || pedido.horaValidacion || '';

  let tituloEstado = 'Preventa recibida · Esperando umbral de ruta';
  let descEstado = 'Tu apartado ya está registrado. Al completarse $1,000 MXN confirmamos la salida del viernes.';
  let porcentaje = 28;
  let pasoActual = 2;

  if (entregado) {
    tituloEstado = 'Entregado y validado con QR';
    descEstado = `Recogido en ${pedido.punto}${horaEntrega ? ` · ${horaEntrega}` : ''}.`;
    porcentaje = 100;
    pasoActual = 5;
  } else if (rutaConfirmada) {
    tituloEstado = 'Cosecha programada · Salida confirmada el viernes';
    descEstado = `Tu pedido saldrá de parcela en la ruta consolidada hacia ${pedido.punto}.`;
    porcentaje = 62;
    pasoActual = 3;
  }

  const pasos = [
    {
      titulo: 'Preventa confirmada',
      detalle: `Folio ${pedido.folio} registrado (${pedido.fecha || 'Hoy'}) · 80% asegurado al productor.`
    },
    {
      titulo: 'Cosecha y acopio en parcela',
      detalle: 'Corte fresco en El Ingenio / Álvaro Obregón con etiquetado QR.'
    },
    {
      titulo: 'En ruta consolidada hacia Chetumal',
      detalle: rutaConfirmada
          ? 'Viaje del viernes confirmado. Transporte colectivo sin costo extra.'
          : 'Se activa automáticamente al reunir el umbral mínimo semanal.'
    },
    {
      titulo: 'Listo para recoger en tu punto aliado',
      detalle: `${pedido.punto} · Viernes a partir de las 11:00 h.`
    },
    {
      titulo: 'Entregado y validado con QR',
      detalle: entregado
          ? `Entrega confirmada en mostrador${horaEntrega ? ` (${horaEntrega})` : ''}.`
          : 'Presenta tu código QR al recoger tu canasta.'
    }
  ];

  const htmlPasos = pasos
      .map((paso, idx) => {
        const num = idx + 1;
        let clase = 'pendiente';
        let icono = '';
        if (entregado || num < pasoActual) {
          clase = 'completado';
          icono = iconoKuxaan('check', 15);
        } else if (num === pasoActual) {
          clase = 'actual';
          icono = '•';
        }
        return `
        <li class="timeline-paso ${clase}">
          <span class="timeline-punto">${icono}</span>
          <strong>${paso.titulo}</strong>
          <span>${paso.detalle}</span>
        </li>
      `;
      })
      .join('');

  const htmlItems =
      Array.isArray(pedido.items) && pedido.items.length > 0
          ? `<ul>${pedido.items.map(it => `<li>${it.cantidad}× ${it.nombre}</li>`).join('')}</ul>`
          : `<div style="color: var(--texto-suave); margin-top: 0.25rem;">Canasta de preventa · Total $${Number(pedido.total).toFixed(2)} MXN</div>`;

  cerrarCanasta();
  cerrarModales();

  contenido.innerHTML = `
    <div class="modal-cuerpo">
      <div>
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.75rem;">
          <div>
            <span class="seccion-eyebrow" style="margin: 0;">Seguimiento privado · ${pedido.folio}</span>
            <h3 style="font-size: 1.35rem; color: var(--selva); line-height: 1.2;">¿Dónde está mi pedido?</h3>
          </div>
          <button type="button" class="btn-cerrar" onclick="cerrarTodo()" aria-label="Cerrar">✕</button>
        </div>

        <div class="rastreo-resumen-top">
          <span class="rastreo-estado-pill">${entregado ? `${iconoKuxaan('check', 14)} Completado` : 'En curso · Ruta viernes'}</span>
          <h4>${tituloEstado}</h4>
          <p>${descEstado}</p>
          <div class="rastreo-barra-pista">
            <div class="rastreo-barra-progreso" style="width: ${porcentaje}%;"></div>
          </div>
        </div>

        <ol class="timeline-pedido">
          ${htmlPasos}
        </ol>

        <div class="rastreo-productos-box">
          <strong>Detalle del pedido (${pedido.cliente}):</strong>
          ${htmlItems}
        </div>
      </div>

      <div style="display: flex; gap: 0.55rem;">
        <button type="button" class="btn btn-qr" style="flex: 1;" onclick="reabrirQrPedido('${pedido.folio}')">
          Mostrar QR de entrega
        </button>
        <button type="button" class="btn btn-primario" onclick="cerrarTodo()">
          Cerrar
        </button>
      </div>
    </div>
  `;

  modal.classList.add('abierto');
  document.getElementById('drawer-backdrop')?.classList.add('visible');
  document.body.classList.add('sin-scroll');
}

function reabrirQrPedido(folio) {
  estado = obtenerEstado();
  const pedido = estado.pedidos.find(p => p.folio.toUpperCase() === String(folio).toUpperCase());
  if (!pedido) return;
  cerrarCanasta();
  cerrarModales();
  mostrarComprobante(pedido);
}

/* ================= CONTADORES ANIMADOS ================= */
function animarContador(el) {
  const objetivo = parseInt(el.dataset.contador, 10);
  const sufijo = el.dataset.sufijo || '';
  if (isNaN(objetivo)) return;

  const duracion = 900;
  const inicio = performance.now();

  function paso(ahora) {
    const progreso = Math.min(1, (ahora - inicio) / duracion);
    const suavizado = 1 - Math.pow(1 - progreso, 3);
    const actual = Math.round(objetivo * suavizado);
    el.textContent = `${actual}${sufijo}`;
    if (progreso < 1) requestAnimationFrame(paso);
  }
  requestAnimationFrame(paso);
}

/* ================= INICIALIZACIÓN ================= */
document.addEventListener('DOMContentLoaded', () => {
  const selectPunto = document.getElementById('punto-recoleccion');
  if (selectPunto) {
    selectPunto.innerHTML = estado.puntosRecoleccion
        .map(p => `<option value="${p}">${p}</option>`)
        .join('');
  }

  renderizarRuta();
  renderizarCatalogo();
  renderizarCarrito();
  renderizarMisPedidos();
  actualizarCuentaRegresiva();
  // En js/app.js y js/productor.js (dentro de la inicialización del reloj)
  if (window.timerKuxaanActivo) {
    clearInterval(window.timerKuxaanActivo);
  }

// Ejecuta una vez al instante para no esperar 1 segundo en blanco
  if (typeof actualizarContadorPreventa === 'function') {
    actualizarContadorPreventa();
    window.timerKuxaanActivo = setInterval(actualizarContadorPreventa, 1000);
  }

  // Sincronización en tiempo real entre pestañas (descuento -20% desde Admin o cosechas nuevas)
  window.addEventListener('storage', e => {
    if (!e.key || e.key.includes('kuxaan')) {
      estado = obtenerEstado();
      carrito = cargarCarrito();
      renderizarRuta();
      renderizarCatalogo();
      renderizarCarrito();
      renderizarMisPedidos();
    }
  });

  // Reactiva Wake Lock si el comprobante QR sigue abierto al volver a la pestaña
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && document.getElementById('modal-recibo')?.classList.contains('abierto')) {
      activarWakeLockRecibo();
    }
  });

  // Sombra en header + línea dorada de progreso acelerada por GPU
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

  // Cerrar con Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') cerrarTodo();
  });

  // Revelado al hacer scroll + contadores
  const observador = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('en-vista');
            entry.target.querySelectorAll('[data-contador]').forEach(animarContador);
            observador.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
  );

  document.querySelectorAll('.revelar').forEach(el => observador.observe(el));
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}