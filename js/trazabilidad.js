let estadoTraza = obtenerEstado();
let loteActual = null;
let wakeLockTraza = null;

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
  }, 3200);
}

function toggleMenuMovil() {
  document.getElementById('menu-movil')?.classList.toggle('abierto');
}

function obtenerUrlLote(loteId) {
  const base = window.location.href.split('?')[0].split('#')[0];
  return `${base}?lote=${encodeURIComponent(loteId)}`;
}

function calcularDiasParaVencer(lote) {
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

function mantenerPantallaEncendida() {
  try {
    if ('wakeLock' in navigator && !wakeLockTraza) {
      navigator.wakeLock.request('screen').then(lock => {
        wakeLockTraza = lock;
        lock.addEventListener('release', () => {
          wakeLockTraza = null;
        });
      }).catch(() => {});
    }
  } catch (_) {}
}

function renderizarSelectorLotes() {
  const contenedor = document.getElementById('selector-lotes-chips');
  if (!contenedor) return;

  contenedor.innerHTML = estadoTraza.lotes
      .map(lote => `
      <button
        type="button"
        class="chip-lote ${loteActual && lote.id === loteActual.id ? 'activo' : ''}"
        onclick="seleccionarLote('${lote.id}')"
      >
        ${lote.id} · ${lote.comunidad}
      </button>
    `)
      .join('');
}

function renderizarQR(contenedorId, texto, tamano) {
  const el = document.getElementById(contenedorId);
  if (!el) return;
  el.innerHTML = '';

  if (typeof QRCode !== 'undefined') {
    new QRCode(el, {
      text: texto,
      width: tamano,
      height: tamano,
      colorDark: '#153120',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M
    });
  } else {
    el.innerHTML = `
      <div style="padding: 0.5rem; font-size: 0.72rem; color: var(--texto-suave); text-align: center;">
        <strong>QR ${loteActual ? loteActual.id : ''}</strong><br>
        Librería QR no disponible sin caché.
      </div>
    `;
  }
}

function renderizarFicha(lote) {
  loteActual = lote;

  try {
    const nuevaUrl = new URL(window.location.href);
    nuevaUrl.searchParams.set('lote', lote.id);
    window.history.replaceState({}, '', nuevaUrl);
  } catch (_) {}

  renderizarSelectorLotes();

  const ruta = estadoTraza.rutaActiva;
  const faltante = Math.max(0, ruta.umbralMinimo - ruta.acumuladoPreventa);
  const rutaConfirmada = faltante === 0;
  const diasRestantes = calcularDiasParaVencer(lote);

  const estadoFrescura = lote.descuentoAplicado
      ? 'Oferta de rescate (-20%) · Evita merma'
      : (diasRestantes <= 5
          ? `Vence en ${diasRestantes} ${diasRestantes === 1 ? 'día' : 'días'}`
          : 'Frescura óptima verificada');

  const resumenEtapa = rutaConfirmada
      ? 'Etapa 3 de 4 · Listo para salir el viernes'
      : `Etapa 3 de 4 · En preventa (faltan $${faltante.toFixed(0)} MXN)`;

  const textoPaso3 = rutaConfirmada
      ? `Umbral de $${ruta.umbralMinimo.toFixed(0)} MXN superado ($${ruta.acumuladoPreventa.toFixed(0)} MXN en preventas). El lote sale este viernes hacia Chetumal.`
      : `Reuniendo preventas de la semana ($${ruta.acumuladoPreventa.toFixed(0)} de $${ruta.umbralMinimo.toFixed(0)} MXN). Faltan $${faltante.toFixed(0)} MXN para confirmar la salida del viernes.`;

  const htmlPrecioDirecto = lote.descuentoAplicado && lote.precioOriginal
      ? `<span style="text-decoration: line-through; color: var(--texto-suave); font-weight: 500; font-size: 0.85em;">$${Number(lote.precioOriginal).toFixed(2)}</span> $${Number(lote.precio).toFixed(2)} MXN / ${lote.unidad}`
      : `$${Number(lote.precio).toFixed(2)} MXN / ${lote.unidad}`;

  const pasaporte = document.getElementById('pasaporte-origen');
  if (pasaporte) {
    pasaporte.innerHTML = `
      <div class="pasaporte-hero">
        <img src="${lote.imagen}" alt="${lote.nombre}" onerror="this.style.display='none'" />
        <div class="pasaporte-velo"></div>

        <div class="pasaporte-badges-top">
          <span class="sello-verificado">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            Origen Garantizado
          </span>
          <span class="badge-frescura-top" style="${lote.descuentoAplicado ? 'background:#fef3c7;color:#92400e;border-color:#fde68a;' : ''}">
            ${estadoFrescura}
          </span>
        </div>

        <div class="pasaporte-hero-texto">
          <span>Lote certificado ${lote.id} · ${lote.comunidad}</span>
          <h2>${lote.nombre}</h2>
        </div>
      </div>

      <div class="pasaporte-cuerpo">
        <div class="grid-meta-traza">
          <div class="meta-box">
            <span>Fecha de cosecha</span>
            <strong>${lote.fechaCosecha}</strong>
          </div>
          <div class="meta-box">
            <span>Caducidad estimada</span>
            <strong>${lote.fechaCaducidad}</strong>
          </div>
          <div class="meta-box">
            <span>Precio directo</span>
            <strong>${htmlPrecioDirecto}</strong>
          </div>
        </div>

        <div class="bloque-productor">
          <div class="avatar-grande">${obtenerIniciales(lote.productor)}</div>
          <div>
            <h3>${lote.productor}</h3>
            <p>Comunidad de <strong>${lote.comunidad}</strong>, ${lote.municipio}</p>
            <span class="zap-tag">Zona de Atención Prioritaria (ZAP) · 80% ingreso directo</span>
          </div>
        </div>

        <div class="grid-criterios">
          <div class="criterio-card">
            <h4>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
              Método de cosecha
            </h4>
            <p>${lote.metodoCosecha}</p>
          </div>
          <div class="criterio-card">
            <h4>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/>
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
              </svg>
              Criterio ecológico
            </h4>
            <p>${lote.criterioEcologico}</p>
          </div>
        </div>

        <div class="bloque-ruta-traza">
          <div class="ruta-traza-header">
            <h3>Recorrido verificado: ${lote.comunidad} → Chetumal</h3>
            <span class="estado-etapa-resumen">${resumenEtapa}</span>
          </div>

          <div class="mapa-kuxaan-wrap">
            <div class="mapa-controles-top">
              <div class="mapa-leyenda">
                <span><i class="leyenda-dot origen"></i> Origen: ${lote.comunidad}</span>
                <span><i class="leyenda-dot destino"></i> 3 puntos en Chetumal</span>
              </div>
              <div class="mapa-zoom-btns">
                <button type="button" class="btn-mapa-vista" onclick="enfocarMapaKuxaan('mapa-trazabilidad', 'completa')">Ruta completa</button>
                <button type="button" class="btn-mapa-vista" onclick="enfocarMapaKuxaan('mapa-trazabilidad', 'chetumal')">Ver Chetumal</button>
              </div>
            </div>
            <div id="mapa-trazabilidad" class="mapa-leaflet-caja"></div>
            <div class="grid-impacto-mapa" id="impacto-mapa-trazabilidad"></div>
          </div>

          <ol class="timeline-traza">
            <li class="timeline-item completado">
              <span class="timeline-dot" aria-hidden="true">✓</span>
              <div class="timeline-contenido">
                <div class="timeline-fila-titulo">
                  <strong>1. Registro en parcela (${lote.comunidad})</strong>
                  <span class="timeline-tag">Completado</span>
                </div>
                <p>Alta de cosecha el ${lote.fechaCosecha} con conectividad satelital Starlink y estación de energía portátil.</p>
              </div>
            </li>

            <li class="timeline-item completado">
              <span class="timeline-dot" aria-hidden="true">✓</span>
              <div class="timeline-contenido">
                <div class="timeline-fila-titulo">
                  <strong>2. Etiquetado térmico biodegradable (${lote.id})</strong>
                  <span class="timeline-tag">Completado</span>
                </div>
                <p>Impresión Bluetooth en sitio sobre papel térmico libre de bisfenoles (sin BPA), sin tintas ni plásticos.</p>
              </div>
            </li>

            <li class="timeline-item actual">
              <span class="timeline-dot" aria-hidden="true">3</span>
              <div class="timeline-contenido">
                <div class="timeline-fila-titulo">
                  <strong>3. Traslado consolidado del viernes</strong>
                  <span class="timeline-tag">Etapa actual</span>
                </div>
                <p>${textoPaso3}</p>
              </div>
            </li>

            <li class="timeline-item pendiente">
              <span class="timeline-dot" aria-hidden="true">4</span>
              <div class="timeline-contenido">
                <div class="timeline-fila-titulo">
                  <strong>4. Entrega en comercios aliados de Chetumal</strong>
                  <span class="timeline-tag">Pendiente</span>
                </div>
                <p>Recepción validada por código QR este viernes a partir de las 11:00 h en Mercado Local, Parque Principal y Calle Cedro 119C.</p>
              </div>
            </li>
          </ol>
        </div>
      </div>
    `;
  }

  if (typeof renderizarMapaKuxaan === 'function') {
    renderizarMapaKuxaan('mapa-trazabilidad', {
      modo: 'trazabilidad',
      comunidadOrigen: lote.comunidad,
      loteId: lote.id,
      producto: lote.nombre
    });

    if (typeof calcularImpactoAmbientalRuta === 'function') {
      const eco = calcularImpactoAmbientalRuta(lote.comunidad, 10);
      const ecoCont = document.getElementById('impacto-mapa-trazabilidad');
      if (ecoCont) {
        ecoCont.innerHTML = `
          <div class="impacto-pill">
            <span>Ruta consolidada (ida y vuelta)</span>
            <strong>${eco.kmConsolidado} km totales</strong>
          </div>
          <div class="impacto-pill eco">
            <span>CO₂ evitado por ruta semanal</span>
            <strong>−${eco.co2EvitadoSemana} kg CO₂</strong>
          </div>
          <div class="impacto-pill">
            <span>Combustible ahorrado en campo</span>
            <strong>~${eco.litrosAhorradosSemana} L ($${eco.ahorroGasolinaPesos.toLocaleString('es-MX')})</strong>
          </div>
        `;
      }
    }
  }

  const urlLote = obtenerUrlLote(lote.id);
  const urlEl = document.getElementById('url-lote-texto');
  if (urlEl) {
    urlEl.textContent = urlLote.startsWith('file://')
        ? `kuxaan.com/trazabilidad?lote=${lote.id} (modo local)`
        : urlLote;
  }

  renderizarQR('qr-principal', urlLote, 176);
  renderizarQR('qr-etiqueta-mini', urlLote, 80);

  const codEl = document.getElementById('etiqueta-codigo');
  const prodEl = document.getElementById('etiqueta-producto');
  const ptorEl = document.getElementById('etiqueta-productor');
  const origEl = document.getElementById('etiqueta-origen');
  const fechEl = document.getElementById('etiqueta-fechas');

  if (codEl) codEl.textContent = lote.id;
  if (prodEl) prodEl.textContent = lote.nombre;
  if (ptorEl) ptorEl.textContent = `Productor: ${lote.productor}`;
  if (origEl) origEl.textContent = `Origen: ${lote.comunidad}, O.P.B.`;
  if (fechEl) fechEl.textContent = `Cosecha: ${lote.fechaCosecha} · Cad: ${lote.fechaCaducidad}`;

  mantenerPantallaEncendida();
}

function seleccionarLote(loteId) {
  estadoTraza = obtenerEstado();
  const encontrado = estadoTraza.lotes.find(l => l.id.toUpperCase() === String(loteId).trim().toUpperCase());
  if (!encontrado) {
    mostrarToast(`No existe el código "${loteId}". Prueba con LOTE-01 a LOTE-04.`);
    return;
  }
  renderizarFicha(encontrado);
}

function buscarPorCodigo(event) {
  event.preventDefault();
  const input = document.getElementById('input-codigo-lote');
  const codigo = (input?.value || '').trim();
  if (!codigo) return;
  seleccionarLote(codigo);
  input.value = '';
}

function copiarEnlaceLote() {
  if (!loteActual) return;
  const enlace = obtenerUrlLote(loteActual.id);
  if (navigator.clipboard) {
    navigator.clipboard.writeText(enlace)
        .then(() => mostrarToast(`Enlace del ${loteActual.id} copiado al portapapeles.`))
        .catch(() => mostrarToast(`Código de lote activo: ${loteActual.id}`));
  } else {
    mostrarToast(`Código de lote activo: ${loteActual.id}`);
  }
}

function descargarQrPng() {
  if (!loteActual) return;
  const contenedor = document.getElementById('qr-principal');
  const canvas = contenedor?.querySelector('canvas');
  const img = contenedor?.querySelector('img');

  const dataUrl = canvas ? canvas.toDataURL('image/png') : img?.src;
  if (!dataUrl) {
    mostrarToast('No se pudo exportar la imagen del QR.');
    return;
  }

  const enlace = document.createElement('a');
  enlace.href = dataUrl;
  enlace.download = `Kuxaan-QR-${loteActual.id}.png`;
  enlace.click();
  mostrarToast(`QR descargado: Kuxaan-QR-${loteActual.id}.png`);
}

function imprimirEtiquetaTermica() {
  window.print();
}

document.addEventListener('DOMContentLoaded', () => {
  estadoTraza = obtenerEstado();
  const params = new URLSearchParams(window.location.search);
  const loteParam = (params.get('lote') || '').trim().toUpperCase();

  let inicial = estadoTraza.lotes[0];
  if (loteParam) {
    const encontrado = estadoTraza.lotes.find(l => l.id.toUpperCase() === loteParam);
    if (encontrado) {
      inicial = encontrado;
    } else {
      mostrarToast(`No se encontró ${loteParam}; mostrando ${inicial?.id || 'lote activo'}.`);
    }
  }

  if (inicial) {
    renderizarFicha(inicial);
  }

  // Barra superior de progreso acelerada por GPU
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
});