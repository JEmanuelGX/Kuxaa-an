const COORDS_KUXAAN = {
  comunidades: {
    'El Ingenio': {
      coords: [18.2738, -88.6256],
      detalle: 'Comunidad productora ZAP · Ribera del Río Hondo',
      kmIda: 56,
      ladoEtiqueta: 'izquierda'
    },
    'Álvaro Obregón': {
      coords: [18.3005, -88.5878],
      detalle: 'Comunidad productora ZAP · Ribera del Río Hondo',
      kmIda: 49,
      ladoEtiqueta: 'derecha'
    }
  },
  corredorRespaldo: [
    [18.2738, -88.6256],
    [18.3005, -88.5878],
    [18.4540, -88.5240],
    [18.5046, -88.5162],
    [18.5194, -88.4265],
    [18.5112, -88.3025]
  ],
  puntosChetumal: [
    {
      nombre: 'Punto de entrega consolidado (Calle Cedro 119C)',
      corto: 'Sede Calle Cedro 119C',
      coords: [18.5112, -88.3025],
      horario: 'Viernes · 11:00 a 18:00 h',
      direccion: 'Calle Cedro 119C, entre Calz. Veracruz y Fco. J. Mújica, C.P. 77019',
      esResumen: true,
      ladoEtiqueta: 'derecha'
    },
    {
      nombre: 'Mercado Local (Chetumal)',
      corto: 'Mercado Local',
      coords: [18.5045, -88.3018],
      horario: 'Viernes · 11:00 a 16:00 h',
      direccion: 'Comercio aliado · Zona Mercado Local, Chetumal',
      esResumen: false,
      ladoEtiqueta: 'izquierda'
    },
    {
      nombre: 'Parque Principal (Chetumal)',
      corto: 'Parque Principal',
      coords: [18.5002, -88.2961],
      horario: 'Viernes · 11:00 a 17:00 h',
      direccion: 'Comercio aliado · Zona Centro / Parque Principal, Chetumal',
      esResumen: false,
      ladoEtiqueta: 'derecha'
    }
  ]
};

const CLAVE_CACHE_OSRM = 'kuxaan_osrm_rutas_v1';
const mapasKuxaanInstancias = {};

function leerCacheOsrm(claveRuta) {
  try {
    const raw = localStorage.getItem(CLAVE_CACHE_OSRM);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return Array.isArray(obj[claveRuta]) ? obj[claveRuta] : null;
  } catch (_) {
    return null;
  }
}

function guardarCacheOsrm(claveRuta, coordsLatLng) {
  try {
    const raw = localStorage.getItem(CLAVE_CACHE_OSRM);
    const obj = raw ? JSON.parse(raw) : {};
    obj[claveRuta] = coordsLatLng;
    localStorage.setItem(CLAVE_CACHE_OSRM, JSON.stringify(obj));
  } catch (_) {}
}

function pintarPolilineaRuta(mapa, coordsLatLng, capaGrupo) {
  capaGrupo.clearLayers();

  L.polyline(coordsLatLng, {
    color: '#ffffff',
    weight: 7,
    opacity: 0.85,
    lineCap: 'round',
    lineJoin: 'round'
  }).addTo(capaGrupo);

  const lineaReal = L.polyline(coordsLatLng, {
    color: '#1f6f43',
    weight: 4,
    opacity: 0.98,
    lineCap: 'round',
    lineJoin: 'round'
  }).addTo(capaGrupo);

  mapa.fitBounds(lineaReal.getBounds(), { padding: [46, 46] });
}

function calcularImpactoAmbientalRuta(comunidadOrigen = 'completa', numProductores = 10) {
  const kmConsolidado = comunidadOrigen === 'Álvaro Obregón' ? 98 : 114;
  const productoresActivos = Math.max(2, numProductores);
  const kmIndividuales = Math.round(kmConsolidado * 0.92 * productoresActivos);
  const kmEvitadosSemana = Math.max(0, kmIndividuales - kmConsolidado);

  const litrosAhorradosSemana = Math.round(kmEvitadosSemana / 10);
  const co2EvitadoSemana = Math.round(litrosAhorradosSemana * 2.31);
  const co2EvitadoAnual = Math.round(co2EvitadoSemana * 40);
  const ahorroGasolinaPesos = Math.round(litrosAhorradosSemana * 24.5);

  return {
    kmConsolidado,
    kmEvitadosSemana,
    litrosAhorradosSemana,
    co2EvitadoSemana,
    co2EvitadoAnual,
    ahorroGasolinaPesos,
    productoresActivos
  };
}

function crearIconoPin(tipo, etiquetaCorta, opciones = {}) {
  const lado = opciones.lado === 'izquierda' ? 'lado-izq' : 'lado-der';
  const etiquetaResumen = opciones.esResumen
      ? '<span class="pin-etiqueta pin-etiqueta-resumen">Chetumal (3 puntos)</span>'
      : '';

  return L.divIcon({
    className: 'pin-kuxaan-wrapper',
    html: `
      <div class="pin-kuxaan pin-${tipo} ${lado}">
        <span class="pin-punto"></span>
        <span class="pin-etiqueta pin-etiqueta-detalle">${etiquetaCorta}</span>
        ${etiquetaResumen}
      </div>
    `,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -12]
  });
}

async function trazarRutaCarreteraReal(mapa, puntosParada, capaGrupo) {
  const coordsStr = puntosParada.map(p => `${p[1]},${p[0]}`).join(';');

  // 1. Si ya se descargó antes, pintamos desde caché local (funciona en Modo Avión)
  const rutaEnCache = leerCacheOsrm(coordsStr);
  if (rutaEnCache && rutaEnCache.length > 1) {
    pintarPolilineaRuta(mapa, rutaEnCache, capaGrupo);
    return;
  }

  // 2. Consulta OSRM con corte rápido de 3.5s para no bloquear en zonas con poca señal
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);
  const url = `https://router.project-osrm.org/route/v1/driving/${coordsStr}?overview=full&geometries=geojson`;

  try {
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!resp.ok) throw new Error('OSRM no disponible');
    const data = await resp.json();

    if (data.routes && data.routes[0] && data.routes[0].geometry) {
      const coordsLatLng = data.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
      guardarCacheOsrm(coordsStr, coordsLatLng);
      pintarPolilineaRuta(mapa, coordsLatLng, capaGrupo);
    }
  } catch (_) {
    clearTimeout(timeoutId);
  }
}

function renderizarMapaKuxaan(contenedorId, opciones = {}) {
  const contenedor = document.getElementById(contenedorId);
  if (!contenedor) return null;

  if (mapasKuxaanInstancias[contenedorId]) {
    mapasKuxaanInstancias[contenedorId].remove();
    delete mapasKuxaanInstancias[contenedorId];
  }

  if (typeof L === 'undefined') {
    contenedor.innerHTML = `
      <div class="mapa-fallback">
        <strong>Corredor Logístico Verificado · Othón P. Blanco (Modo sin conexión)</strong>
        <p style="margin-top: 6px;">
          Acopio rural: <strong>El Ingenio</strong> (56 km) y <strong>Álvaro Obregón</strong> (49 km)
          → Entrega en <strong>Chetumal</strong> (Mercado Local, Parque Principal y Calle Cedro 119C).
        </p>
      </div>
    `;
    return null;
  }

  const modo = opciones.modo || 'trazabilidad';
  const comunidadOrigen = opciones.comunidadOrigen || 'El Ingenio';
  const pedidos = Array.isArray(opciones.pedidos) ? opciones.pedidos : [];

  const capaMapa = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Mapa &copy; Esri &mdash; OpenStreetMap',
        maxZoom: 18
      }
  );

  const capaSatelite = L.layerGroup([
    L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Satélite &copy; Esri',
          maxZoom: 18
        }
    ),
    L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 18
        }
    )
  ]);

  const mapa = L.map(contenedorId, {
    scrollWheelZoom: false,
    zoomControl: true,
    layers: [capaMapa]
  });

  L.control.layers(
      { 'Mapa detallado': capaMapa, 'Vista satélite': capaSatelite },
      null,
      { position: 'topright' }
  ).addTo(mapa);

  const grupoRuta = L.layerGroup().addTo(mapa);
  const infoOrigen = COORDS_KUXAAN.comunidades[comunidadOrigen] || COORDS_KUXAAN.comunidades['El Ingenio'];
  const coordChetumal = COORDS_KUXAAN.puntosChetumal[0].coords;

  const respaldo =
      modo === 'trazabilidad'
          ? [infoOrigen.coords, coordChetumal]
          : COORDS_KUXAAN.corredorRespaldo;

  const lineaBase = L.polyline(respaldo, {
    color: '#1f6f43',
    weight: 3.5,
    opacity: 0.7,
    dashArray: '6, 6'
  }).addTo(grupoRuta);

  const paradasCarretera =
      modo === 'trazabilidad'
          ? [infoOrigen.coords, coordChetumal]
          : [
            COORDS_KUXAAN.comunidades['El Ingenio'].coords,
            COORDS_KUXAAN.comunidades['Álvaro Obregón'].coords,
            coordChetumal
          ];

  trazarRutaCarreteraReal(mapa, paradasCarretera, grupoRuta);

  const comunidadesAMostrar =
      modo === 'admin' ? ['El Ingenio', 'Álvaro Obregón'] : [comunidadOrigen];

  comunidadesAMostrar.forEach(nombreCom => {
    const info = COORDS_KUXAAN.comunidades[nombreCom];
    if (!info) return;

    const popupHtml =
        modo === 'trazabilidad'
            ? `
          <div class="popup-kuxaan">
            <span class="popup-tag">Origen verificado · ${opciones.loteId || 'Lote'}</span>
            <strong>${nombreCom}, Othón P. Blanco</strong>
            <p>${opciones.producto || 'Cosecha local'} · ${info.kmIda} km a Chetumal</p>
          </div>
        `
            : `
          <div class="popup-kuxaan">
            <span class="popup-tag">Acopio Rural ZAP</span>
            <strong>${nombreCom}</strong>
            <p>${info.detalle} · ~${info.kmIda} km hacia Chetumal</p>
          </div>
        `;

    L.marker(info.coords, {
      icon: crearIconoPin('origen', nombreCom, { lado: info.ladoEtiqueta })
    })
        .addTo(mapa)
        .bindPopup(popupHtml);
  });

  COORDS_KUXAAN.puntosChetumal.forEach(punto => {
    const pedidosEnPunto = pedidos.filter(p => p.punto === punto.nombre);
    const totalPunto = pedidosEnPunto.reduce((acc, p) => acc + p.total, 0);

    const extraAdmin =
        modo === 'admin'
            ? `<div class="popup-metrica">${pedidosEnPunto.length} pedido(s) · $${totalPunto.toFixed(0)} MXN</div>`
            : '';

    const popupHtml = `
      <div class="popup-kuxaan">
        <span class="popup-tag destino">Punto aliado · Chetumal</span>
        <strong>${punto.corto}</strong>
        <p>${punto.direccion}</p>
        <p style="margin-top: 3px; font-weight: 600; color: #153120;">${punto.horario}</p>
        ${extraAdmin}
      </div>
    `;

    L.marker(punto.coords, {
      icon: crearIconoPin('destino', punto.corto, {
        esResumen: punto.esResumen,
        lado: punto.ladoEtiqueta
      })
    })
        .addTo(mapa)
        .bindPopup(popupHtml);
  });

  function sincronizarEtiquetasPorZoom() {
    contenedor.classList.toggle('mapa-zoom-lejano', mapa.getZoom() < 13);
  }

  mapa.on('zoomend', sincronizarEtiquetasPorZoom);
  mapa.fitBounds(lineaBase.getBounds(), { padding: [46, 46] });
  sincronizarEtiquetasPorZoom();

  mapasKuxaanInstancias[contenedorId] = mapa;
  return { mapa, boundsRuta: lineaBase.getBounds() };
}

function enfocarMapaKuxaan(contenedorId, vista) {
  const mapa = mapasKuxaanInstancias[contenedorId];
  if (!mapa) return;

  if (vista === 'chetumal') {
    const puntosCoords = COORDS_KUXAAN.puntosChetumal.map(p => p.coords);
    mapa.flyToBounds(puntosCoords, { padding: [55, 55], maxZoom: 15, duration: 0.75 });
  } else if (vista === 'campo') {
    const campoCoords = [
      COORDS_KUXAAN.comunidades['El Ingenio'].coords,
      COORDS_KUXAAN.comunidades['Álvaro Obregón'].coords
    ];
    mapa.flyToBounds(campoCoords, { padding: [65, 65], maxZoom: 13, duration: 0.75 });
  } else {
    mapa.flyToBounds(COORDS_KUXAAN.corredorRespaldo, { padding: [46, 46], duration: 0.75 });
  }
}