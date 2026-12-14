import {
  ORDER_LABELS,
} from './orderWorkflow';

import {
  formatCurrency,
  formatDate,
} from './formatters';

import {
  formatLimaDateTime,
} from './reportDates';

const MOVEMENT_LABELS = {
  ENTRADA: 'Entrada',
  SALIDA: 'Salida',
  REINGRESO: 'Reingreso',
  AJUSTE: 'Ajuste',
  TRASLADO: 'Traslado',
};

export function getReportSections(
  report,
  references,
) {
  const {
    usuarios = [],
    clientes = [],
    vehiculos = [],
    productos = [],
  } = references;

  function technicianName(id) {
    return usuarios.find(
      (item) => item.id === id,
    )?.nombre || id || 'Sin asignar';
  }

  function productName(id) {
    return productos.find(
      (item) => item.id === id,
    )?.nombre || id;
  }

  function clientName(id) {
    const item = clientes.find(
      (value) => value.id === id,
    );

    if (!item) return id || '—';

    return item.razonSocial ||
      `${item.nombres || ''} ${item.apellidos || ''}`
        .trim() ||
      id;
  }

  function vehicleName(id) {
    const item = vehiculos.find(
      (value) => value.id === id,
    );

    if (!item) return id || '—';

    return [
      item.placa,
      item.marca,
      item.modelo,
    ].filter(Boolean).join(' ');
  }

  function orderCode(id) {
    return report.ordenes.find(
      (item) => item.id === id,
    )?.codigo_ods || id || '—';
  }

  const summary = {
    title: 'Resumen operativo',

    headers: [
      'Indicador',
      'Valor',
    ],

    rows: [
      [
        'Total de órdenes',
        report.total_ordenes,
      ],

      [
        'Vehículos atendidos',
        report.vehiculos_atendidos,
      ],

      [
        'Importe de presupuestos aprobados',
        report.total_presupuestos_aprobados == null
          ? '—'
          : formatCurrency(report.total_presupuestos_aprobados),
      ],

      [
        'Movimientos de inventario',
        report.total_movimientos,
      ],
    ],
  };

  return {
    resumen: summary,

    estados: {
      title: 'Órdenes por estado',

      headers: [
        'Estado',
        'Cantidad',
      ],

      rows: report.ordenes_por_estado.map(
        (item) => [
          ORDER_LABELS[item.estado] ||
            item.estado,

          item.cantidad,
        ],
      ),
    },

    productividad: {
      title: 'Productividad de técnicos',

      headers: [
        'Técnico',
        'Asignadas',
        'En curso',
        'Finalizadas',
        'Control de calidad',
      ],

      rows: report.productividad_tecnicos.map(
        (item) => [
          item.nombre,
          item.asignadas,
          item.en_curso,
          item.finalizadas,
          item.control_calidad,
        ],
      ),
    },

    consumo: {
      title: 'Consumo de repuestos',

      headers: [
        'Código',
        'Artículo',
        'Unidad',
        'Salidas del período',
        'Stock físico actual',
        'Reservado actual',
        'Disponible actual',
        'Stock mínimo actual',
      ],

      rows: report.consumo_repuestos.map(
        (item) => [
          item.codigo,
          item.nombre,
          item.unidad_medida,
          item.salidas,
          item.stock_actual,
          item.stock_reservado,
          item.stock_disponible,
          item.stock_minimo,
        ],
      ),
    },

    entregas: {
      title: 'Entregas por técnico',

      headers: [
        'Técnico',
        'Artículo',
        'Unidad',
        'Cantidad entregada',
      ],

      rows: report.entregas_por_tecnico.map(
        (item) => [
          technicianName(item.tecnico_id),
          item.nombre,
          item.unidad_medida,
          item.cantidad,
        ],
      ),
    },

    ordenes: {
      title: 'Detalle de órdenes',

      headers: [
        'Código',
        'Ticket',
        'Cliente',
        'Vehículo',
        'Técnico',
        'Estado',
        'Ingreso',
        'Salida',
      ],

      rows: report.ordenes.map(
        (item) => [
          item.codigo_ods,
          item.numero_ticket,
          clientName(item.cliente_id),
          vehicleName(item.vehiculo_id),
          technicianName(item.tecnico_id),

          ORDER_LABELS[item.estado_actual] ||
            item.estado_actual,

          formatLimaDateTime(
            item.fecha_ingreso,
          ),

          formatLimaDateTime(
            item.fecha_salida,
          ),
        ],
      ),
    },

    movimientos: {
      title: 'Movimientos de inventario',

      headers: [
        'Fecha',
        'Tipo',
        'Artículo',
        'Cantidad',
        'Stock anterior',
        'Stock nuevo',
        'ODS',
        'Referencia',
      ],

      rows: report.movimientos.map(
        (item) => [
          formatLimaDateTime(
            item.fecha_movimiento,
          ),

          MOVEMENT_LABELS[item.tipo_movimiento] ||
            item.tipo_movimiento,

          productName(item.item_id),
          item.cantidad,
          item.stock_anterior,
          item.stock_nuevo,
          orderCode(item.ods_id),
          item.referencia || '—',
        ],
      ),
    },
  };
}

function escapeCsv(value) {
  let text = String(value ?? '');

  if (/^[\s]*[=+\-@\t\r\n]/.test(text)) {
    text = "'" + text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

export function exportReportCsv(
  report,
  section,
  references,
) {
  const sections = getReportSections(
    report,
    references,
  );

  const data = sections[section];

  if (!data) {
    throw new Error(
      'Sección de reporte no válida.',
    );
  }

  const csv = [
    data.headers.map(escapeCsv).join(','),

    ...data.rows.map((row) =>
      row.map(escapeCsv).join(','),
    ),
  ].join('\r\n');

  const file = new Blob(
    ['\uFEFF', csv],
    {
      type: 'text/csv;charset=utf-8;',
    },
  );

  const url = URL.createObjectURL(file);

  const anchor =
    document.createElement('a');

  anchor.href = url;

  anchor.download =
    `veramotors-${section}-${report.inicio}-${report.fin}.csv`;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  setTimeout(
    () => URL.revokeObjectURL(url),
    1000,
  );
}

export async function exportOperationalReportPdf(
  report,
  references,
) {
  const { jsPDF } = await import('jspdf');

  const { default: autoTable } =
    await import('jspdf-autotable');

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const sections = getReportSections(
    report,
    references,
  );

  const pageWidth = 297;
  const pageHeight = 210;

  doc.setFillColor(15, 23, 42);

  doc.rect(
    0,
    0,
    pageWidth,
    32,
    'F',
  );

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);

  doc.text('VERAMOTORS', 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);

  doc.text(
    'Reporte operativo del taller',
    14,
    23,
  );

  doc.setTextColor(30, 41, 59);

  doc.text(
    `Período: ${formatDate(report.inicio)} al ${formatDate(report.fin)}`,
    14,
    42,
  );

  doc.text(
    `Estado: ${ORDER_LABELS[report.estado] || 'Todos'}`,
    14,
    49,
  );

  doc.text(
    `Generado: ${formatLimaDateTime(report.generado_en)}`,
    14,
    56,
  );

  let y = 68;

  for (const section of Object.values(sections)) {
    if (y > 155) {
      doc.addPage();
      y = 20;
    }

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');

    doc.text(section.title, 14, y);

    autoTable(doc, {
      startY: y + 5,

      head: [section.headers],

      body: section.rows.length > 0
        ? section.rows.map((row) =>
            row.map((value) =>
              String(value ?? '—'),
            ),
          )
        : [
            section.headers.map(
              (_, index) =>
                index === 0
                  ? 'Sin registros'
                  : '',
            ),
          ],

      margin: {
        top: 14,
        bottom: 16,
        left: 14,
        right: 14,
      },

      styles: {
        fontSize: 8,
        cellPadding: 2.8,
        overflow: 'linebreak',
      },

      headStyles: {
        fillColor: [37, 99, 235],
        textColor: 255,
      },

      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },

      rowPageBreak: 'avoid',
    });

    y = doc.lastAutoTable.finalY + 15;
  }

  const totalPages = doc.getNumberOfPages();

  for (
    let page = 1;
    page <= totalPages;
    page++
  ) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);

    doc.text(
      'VeraMotors | Reporte operativo',
      14,
      pageHeight - 7,
    );

    doc.text(
      `${page} / ${totalPages}`,
      pageWidth - 14,
      pageHeight - 7,
      {
        align: 'right',
      },
    );
  }

  doc.save(
    `veramotors-reporte-${report.inicio}-${report.fin}.pdf`,
  );
}
