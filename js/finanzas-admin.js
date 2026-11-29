let graficaFinancieraInstancia = null;
let vistaGraficaActual = 'anual'; // 'anual' | 'mensual'

const ESCENARIOS_KUXAAN = {
  conservador: { productores: 6, ticket: 635, rutas: 4 },
  meta1: { productores: 10, ticket: 635, rutas: 4 },
  crecimiento2: { productores: 15, ticket: 605, rutas: 4 }
};

const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

const NOTAS_ESTACIONALES = [
  'Año 1: Instalación de servidor y padrón · Año 2: Cuesta de enero',
  'Año 1: Convenios con 3 puntos aliados · Año 2: Recuperación de pedidos',
  'Inicio de floración y mayor volumen de miel en Othón P. Blanco',
  'Pico de cosecha de miel y tracción comercial en Chetumal',
  'Alta disponibilidad de miel y hortalizas de temporada',
  'Demanda estable en los 3 puntos aliados de recolección',
  'Rotación regular de canastas familiares y cocinas económicas',
  'Temporada de lluvias: ligera baja estacional en campo',
  'Pico de temporada de lluvias y ajuste preventivo de rutas',
  'Repunte de cosecha de otoño y preventas semanales',
  'Incremento de demanda previa a temporada decembrina',
  'Cierre de año: mayor venta de miel y canastas de temporada'
];

const PESOS_ANO1 = [0, 0, 0.62, 0.78, 0.92, 1.02, 1.08, 0.96, 0.94, 1.12, 1.22, 1.34];
const PESOS_ANO2 = [0.86, 0.91, 1.02, 1.08, 1.06, 0.98, 1.01, 0.90, 0.88, 1.00, 1.10, 1.20];

function formatoMXN(monto) {
  return `$${Math.round(monto).toLocaleString('es-MX')}`;
}

function escalarSerieExacta(pesos, totalObjetivo) {
  const sumaPesos = pesos.reduce((acc, w) => acc + w, 0) || 1;
  const serie = pesos.map(w => Math.round((w / sumaPesos) * totalObjetivo));
  const diferencia = Math.round(totalObjetivo) - serie.reduce((acc, v) => acc + v, 0);

  for (let i = serie.length - 1; i >= 0; i--) {
    if (pesos[i] > 0) {
      serie[i] += diferencia;
      break;
    }
  }
  return serie;
}

function leerParametrosSimulador() {
  const productores = parseInt(document.getElementById('sim-productores')?.value, 10) || 10;
  const ticket = parseInt(document.getElementById('sim-ticket')?.value, 10) || 635;
  const rutas = parseInt(document.getElementById('sim-rutas')?.value, 10) || 4;

  const ventasMensuales = productores * ticket * rutas;
  const pagoProductores = ventasMensuales * 0.8;
  const ingresoColectivo = ventasMensuales * 0.2;

  const gastoStarlink = 1100;
  const gastoPapeleria = 180;
  const gastoGasolina = rutas * 200;
  const gastosTotales = gastoStarlink + gastoPapeleria + gastoGasolina;

  const fondoNeto = ingresoColectivo - gastosTotales;
  const puntoEquilibrioVentas = Math.ceil(gastosTotales / 0.2);
  const ventaPorProductorMes = ticket * rutas;
  const productoresEquilibrio = Math.ceil(puntoEquilibrioVentas / Math.max(1, ventaPorProductorMes));

  const totalAno1 = Math.round(ventasMensuales * 10);
  const totalAno2 = Math.round(ventasMensuales * (435000 / 25400));

  const serieAno1 = escalarSerieExacta(PESOS_ANO1, totalAno1);
  const serieAno2 = escalarSerieExacta(PESOS_ANO2, totalAno2);

  return {
    productores,
    ticket,
    rutas,
    ventasMensuales,
    pagoProductores,
    ingresoColectivo,
    gastosTotales,
    gastoGasolina,
    fondoNeto,
    puntoEquilibrioVentas,
    productoresEquilibrio,
    totalAno1,
    totalAno2,
    serieAno1,
    serieAno2
  };
}

function aplicarEscenario(clave, boton) {
  const cfg = ESCENARIOS_KUXAAN[clave];
  if (!cfg) return;

  const inProd = document.getElementById('sim-productores');
  const inTick = document.getElementById('sim-ticket');
  const inRutas = document.getElementById('sim-rutas');
  if (inProd) inProd.value = cfg.productores;
  if (inTick) inTick.value = cfg.ticket;
  if (inRutas) inRutas.value = cfg.rutas;

  document.querySelectorAll('.btn-escenario').forEach(b => b.classList.remove('activo'));
  if (boton) boton.classList.add('activo');

  actualizarSimuladorFinanciero();
}

function cambiarVistaGrafica(vista, boton) {
  vistaGraficaActual = vista;
  document.querySelectorAll('.tab-grafica-btn').forEach(b => b.classList.remove('activo'));
  if (boton) boton.classList.add('activo');
  actualizarSimuladorFinanciero();
}

function renderizarFallbackGraficaOffline(wrap, datos) {
  let cajaFallback = document.getElementById('grafica-offline-fallback');
  if (!cajaFallback) {
    cajaFallback = document.createElement('div');
    cajaFallback.id = 'grafica-offline-fallback';
    cajaFallback.style.cssText =
        'padding: 1rem; background: var(--papel); border: 1px solid var(--borde); border-radius: 14px; display: grid; gap: 0.75rem;';
    wrap.appendChild(cajaFallback);
  }

  const maxAnual = Math.max(datos.totalAno1, datos.totalAno2, 1);
  const pct1 = Math.round((datos.totalAno1 / maxAnual) * 100);
  const pct2 = Math.round((datos.totalAno2 / maxAnual) * 100);

  cajaFallback.innerHTML = `
    <div style="font-size: 0.78rem; font-weight: 700; color: var(--selva);">
      Resumen gráfico en modo sin conexión
    </div>
    <div>
      <div style="display:flex; justify-content:space-between; font-size:0.8rem; margin-bottom:4px;">
        <span>Año 1 (10 meses operativos)</span>
        <strong>${formatoMXN(datos.totalAno1)} MXN</strong>
      </div>
      <div style="height:10px; background:#e2dac9; border-radius:999px; overflow:hidden;">
        <div style="width:${pct1}%; height:100%; background:#1f5b37;"></div>
      </div>
    </div>
    <div>
      <div style="display:flex; justify-content:space-between; font-size:0.8rem; margin-bottom:4px;">
        <span>Año 2 (Consolidación comercial)</span>
        <strong>${formatoMXN(datos.totalAno2)} MXN</strong>
      </div>
      <div style="height:10px; background:#e2dac9; border-radius:999px; overflow:hidden;">
        <div style="width:${pct2}%; height:100%; background:#d98a23;"></div>
      </div>
    </div>
  `;
}

function renderizarGraficaFinanciera(datos) {
  const canvas = document.getElementById('grafica-proyeccion-kuxaan');
  if (!canvas) return;

  if (typeof Chart === 'undefined') {
    canvas.style.display = 'none';
    if (canvas.parentElement) {
      renderizarFallbackGraficaOffline(canvas.parentElement, datos);
    }
    return;
  }

  canvas.style.display = 'block';
  document.getElementById('grafica-offline-fallback')?.remove();

  if (graficaFinancieraInstancia) {
    graficaFinancieraInstancia.destroy();
  }

  const ctx = canvas.getContext('2d');

  if (vistaGraficaActual === 'anual') {
    const gradAno1 = ctx.createLinearGradient(0, 0, 0, 270);
    gradAno1.addColorStop(0, 'rgba(47, 107, 67, 0.26)');
    gradAno1.addColorStop(1, 'rgba(47, 107, 67, 0.01)');

    const gradAno2 = ctx.createLinearGradient(0, 0, 0, 270);
    gradAno2.addColorStop(0, 'rgba(232, 167, 74, 0.24)');
    gradAno2.addColorStop(1, 'rgba(232, 167, 74, 0.01)');

    const lineaEquilibrio = Array(12).fill(datos.puntoEquilibrioVentas);

    graficaFinancieraInstancia = new Chart(ctx, {
      type: 'line',
      data: {
        labels: MESES_CORTOS,
        datasets: [
          {
            label: 'Año 1 (Arranque y estacionalidad)',
            data: datos.serieAno1,
            borderColor: '#1f5b37',
            backgroundColor: gradAno1,
            borderWidth: 2.6,
            fill: true,
            tension: 0.34,
            pointRadius: 3.5,
            pointHoverRadius: 6,
            pointBackgroundColor: '#1f5b37',
            pointBorderColor: '#fffdf9',
            pointBorderWidth: 1.5
          },
          {
            label: 'Año 2 (Consolidación comercial)',
            data: datos.serieAno2,
            borderColor: '#d98a23',
            backgroundColor: gradAno2,
            borderWidth: 2.6,
            fill: true,
            tension: 0.34,
            pointRadius: 3.5,
            pointHoverRadius: 6,
            pointBackgroundColor: '#d98a23',
            pointBorderColor: '#fffdf9',
            pointBorderWidth: 1.5
          },
          {
            label: `Punto de equilibrio (${formatoMXN(datos.puntoEquilibrioVentas)}/mes)`,
            data: lineaEquilibrio,
            borderColor: '#b43a2f',
            borderWidth: 1.8,
            borderDash: [6, 5],
            pointRadius: 0,
            pointHoverRadius: 0,
            fill: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 8,
              padding: 16,
              color: '#344138',
              font: { family: 'Plus Jakarta Sans', size: 11.5, weight: '600' }
            }
          },
          tooltip: {
            backgroundColor: 'rgba(21, 49, 32, 0.95)',
            titleColor: '#f4c878',
            bodyColor: '#fffdf9',
            padding: 11,
            cornerRadius: 10,
            displayColors: true,
            callbacks: {
              label: item => ` ${item.dataset.label.split(' (')[0]}: ${formatoMXN(item.parsed.y)} MXN`,
              afterBody: items => {
                const idx = items[0]?.dataIndex;
                return idx !== undefined && NOTAS_ESTACIONALES[idx]
                    ? `\n• ${NOTAS_ESTACIONALES[idx]}`
                    : '';
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: '#efe8da', tickLength: 0 },
            ticks: {
              padding: 8,
              color: '#5a665d',
              font: { family: 'Plus Jakarta Sans', size: 11 },
              callback: val => `$${(val / 1000).toFixed(0)}k`
            }
          },
          x: {
            border: { display: false },
            grid: { display: false },
            ticks: {
              color: '#5a665d',
              font: { family: 'Plus Jakarta Sans', size: 11, weight: '600' }
            }
          }
        }
      }
    });
  } else {
    graficaFinancieraInstancia = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: [
          'Ventas mensuales',
          'Pago productores (80%)',
          'Ingreso colectivo (20%)',
          'Gastos operativos',
          'Fondo neto libre'
        ],
        datasets: [
          {
            label: 'Flujo mensual (MXN)',
            data: [
              Math.round(datos.ventasMensuales),
              Math.round(datos.pagoProductores),
              Math.round(datos.ingresoColectivo),
              Math.round(datos.gastosTotales),
              Math.round(datos.fondoNeto)
            ],
            backgroundColor: [
              '#153120',
              '#2f6b43',
              '#d98a23',
              '#8c6d46',
              datos.fondoNeto >= 0 ? '#3c8d5e' : '#b43a2f'
            ],
            borderRadius: 7,
            barThickness: 24
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(21, 49, 32, 0.95)',
            titleColor: '#f4c878',
            bodyColor: '#fffdf9',
            padding: 10,
            cornerRadius: 10,
            callbacks: {
              label: item => ` ${formatoMXN(item.parsed.x)} MXN / mes`
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: '#efe8da' },
            ticks: {
              color: '#5a665d',
              font: { family: 'Plus Jakarta Sans', size: 11 },
              callback: val => `$${(val / 1000).toFixed(0)}k`
            }
          },
          y: {
            border: { display: false },
            grid: { display: false },
            ticks: {
              color: '#153120',
              font: { family: 'Plus Jakarta Sans', size: 11.5, weight: '600' }
            }
          }
        }
      }
    });
  }
}

function actualizarSimuladorFinanciero() {
  const d = leerParametrosSimulador();

  const valProd = document.getElementById('val-sim-productores');
  const valTick = document.getElementById('val-sim-ticket');
  const valRutas = document.getElementById('val-sim-rutas');
  if (valProd) valProd.textContent = `${d.productores} prod.`;
  if (valTick) valTick.textContent = `${formatoMXN(d.ticket)}`;
  if (valRutas) valRutas.textContent = `${d.rutas} / mes`;

  document.getElementById('sim-ventas-mes').textContent = `${formatoMXN(d.ventasMensuales)}`;
  document.getElementById('sim-ventas-sub').textContent = `${formatoMXN(d.ventasMensuales / d.rutas)} por ruta semanal`;

  document.getElementById('sim-pago-prod').textContent = `${formatoMXN(d.pagoProductores)}`;
  document.getElementById('sim-pago-prod-sub').textContent = `~${formatoMXN(d.pagoProductores / d.productores)} por productor/mes`;

  document.getElementById('sim-colectivo-20').textContent = `${formatoMXN(d.ingresoColectivo)}`;
  document.getElementById('sim-gastos-sub').textContent = `Gastos: ${formatoMXN(d.gastosTotales)} (gasolina $${d.gastoGasolina})`;

  const cardNeto = document.getElementById('sim-card-neto');
  const valNeto = document.getElementById('sim-fondo-neto');
  const subNeto = document.getElementById('sim-fondo-sub');
  const autosostenible = d.fondoNeto >= 0;

  if (valNeto) valNeto.textContent = `${d.fondoNeto >= 0 ? '' : '−'}${formatoMXN(Math.abs(d.fondoNeto))}`;
  if (subNeto) {
    subNeto.textContent = autosostenible
        ? `~${formatoMXN(d.fondoNeto / 5)} por integrante/mes`
        : 'Déficit mensual operativo';
  }
  if (cardNeto) {
    cardNeto.classList.toggle('positivo', autosostenible);
    cardNeto.classList.toggle('negativo', !autosostenible);
  }

  const bannerEq = document.getElementById('banner-equilibrio-sim');
  if (bannerEq) {
    bannerEq.classList.toggle('alerta', !autosostenible);
    bannerEq.innerHTML = autosostenible
        ? `<span><strong>✓ Operación autosostenible:</strong> se cubren Starlink, gasolina y papelería (${formatoMXN(d.gastosTotales)}/mes) con margen libre.</span>
         <strong>Punto de equilibrio: ${formatoMXN(d.puntoEquilibrioVentas)}/mes (${d.productoresEquilibrio} prod.)</strong>`
        : `<span><strong>⚠ Por debajo del equilibrio:</strong> faltan ${formatoMXN(d.puntoEquilibrioVentas - d.ventasMensuales)} en ventas al mes para cubrir gastos operativos.</span>
         <strong>Mínimo requerido: ${d.productoresEquilibrio} productores</strong>`;
  }

  document.getElementById('sim-total-ano1').textContent = `${formatoMXN(d.totalAno1)} MXN`;
  document.getElementById('sim-total-ano2').textContent = `${formatoMXN(d.totalAno2)} MXN`;

  renderizarGraficaFinanciera(d);
}

document.addEventListener('DOMContentLoaded', () => {
  ['sim-productores', 'sim-ticket', 'sim-rutas'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', () => {
        document.querySelectorAll('.btn-escenario').forEach(b => b.classList.remove('activo'));
        actualizarSimuladorFinanciero();
      });
    }
  });

  actualizarSimuladorFinanciero();
});