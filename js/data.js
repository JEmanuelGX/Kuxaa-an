const DATOS_INICIALES = {
  rutaActiva: {
    id: 'RUTA-VIE-01',
    nombre: 'Ruta Semanal Chetumal (Viernes)',
    umbralMinimo: 1000,
    metaSemanal: 6350,
    acumuladoPreventa: 850
  },
  puntosRecoleccion: [
    'Mercado Local (Chetumal)',
    'Parque Principal (Chetumal)',
    'Punto de entrega consolidado (Calle Cedro 119C)'
  ],
  lotes: [
    {
      id: 'LOTE-01',
      nombre: 'Miel de Abeja Melipona (250 ml)',
      descripcionCorta: 'Miel cruda de selva maya cosechada en frío, sin mezclas ni aditivos.',
      categoria: 'miel',
      productor: 'Gelmy Sugeiry Dzib Gil',
      comunidad: 'El Ingenio',
      municipio: 'Othón P. Blanco, Q. Roo',
      precio: 150,
      precioReferencia: 195,
      unidad: 'frasco',
      stock: 15,
      imagen: 'img/miel-melipona.jpg',
      fechaCosecha: '18 nov 2026',
      fechaCaducidad: '2027-05-18',
      diasParaVencer: 170,
      descuentoAplicado: false,
      metodoCosecha: '100% natural y artesanal en selva maya, sin químicos ni pesticidas.',
      criterioEcologico: 'Envase de vidrio retornable con etiqueta térmica biodegradable sin BPA.'
    },
    {
      id: 'LOTE-02',
      nombre: 'Canasta de Hortalizas de Temporada (4 kg)',
      descripcionCorta: 'Surtido semanal recién cortado: tomate, cilantro, rábano, calabacita y hojas verdes.',
      categoria: 'hortalizas',
      productor: 'Productores Asociados Álvaro Obregón',
      comunidad: 'Álvaro Obregón',
      municipio: 'Othón P. Blanco, Q. Roo',
      precio: 110,
      precioReferencia: 148,
      unidad: 'canasta',
      stock: 25,
      imagen: 'img/canasta-hortalizas.jpg',
      fechaCosecha: '24 nov 2026',
      fechaCaducidad: '2026-11-29',
      diasParaVencer: 4,
      descuentoAplicado: false,
      metodoCosecha: 'Agricultura tradicional de temporal con selección fresca previa a la ruta.',
      criterioEcologico: 'Traslado en caja plástica lavable reutilizable; cero bolsas plásticas.'
    },
    {
      id: 'LOTE-03',
      nombre: 'Miel de Abeja Multiflora (500 ml)',
      descripcionCorta: 'Aroma floral del sur de Quintana Roo, envasada de origen en vidrio reutilizable.',
      categoria: 'miel',
      productor: 'Evelyn Alejandra Aguilar Magaña',
      comunidad: 'Álvaro Obregón',
      municipio: 'Othón P. Blanco, Q. Roo',
      precio: 90,
      precioReferencia: 125,
      unidad: 'frasco',
      stock: 30,
      imagen: 'img/miel-multiflora.jpg',
      fechaCosecha: '15 nov 2026',
      fechaCaducidad: '2027-05-15',
      diasParaVencer: 167,
      descuentoAplicado: false,
      metodoCosecha: 'Extracción en frío de apiarios locales en Zona de Atención Prioritaria.',
      criterioEcologico: 'Frasco de vidrio reutilizable y etiqueta térmica libre de bisfenoles.'
    },
    {
      id: 'LOTE-04',
      nombre: 'Calabaza Criolla, Elote y Tubérculos (1 kg)',
      descripcionCorta: 'Cosecha de milpa tradicional: calabaza local, elote tierno, yuca y camote de temporada.',
      categoria: 'hortalizas',
      productor: 'Eric Emiliano Aguilar Magaña',
      comunidad: 'El Ingenio',
      municipio: 'Othón P. Blanco, Q. Roo',
      precio: 25,
      precioReferencia: 36,
      unidad: 'kg',
      stock: 50,
      imagen: 'img/calabaza-local.jpg',
      fechaCosecha: '23 nov 2026',
      fechaCaducidad: '2026-12-03',
      diasParaVencer: 8,
      descuentoAplicado: false,
      metodoCosecha: 'Cultivo local sostenible de milpa tradicional en Othón P. Blanco.',
      criterioEcologico: 'Empaque a granel consolidado en ruta semanal para reducir emisiones.'
    }
  ],
  pedidos: [
    {
      folio: 'PED-101',
      cliente: 'Familia Morales (Chetumal)',
      punto: 'Mercado Local (Chetumal)',
      total: 450,
      fecha: '2026-11-24'
    },
    {
      folio: 'PED-102',
      cliente: 'Cocina Económica El Centro',
      punto: 'Parque Principal (Chetumal)',
      total: 400,
      fecha: '2026-11-25'
    }
  ]
};

const STORAGE_KEY = 'kuxaan_estado_v3';

function obtenerEstado() {
  const guardado = localStorage.getItem(STORAGE_KEY);
  if (!guardado) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DATOS_INICIALES));
    return JSON.parse(JSON.stringify(DATOS_INICIALES));
  }
  return JSON.parse(guardado);
}

function guardarEstado(estado) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
}

function reiniciarDemo() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(DATOS_INICIALES));
  location.reload();
}