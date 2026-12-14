import {
  formatCurrency,
  formatDate,
} from './formatters';

import {
  BUDGET_LABELS,
} from './budgetWorkflow';

export async function exportBudgetPdf(
  budget,
  clientName,
  vehicleName,
) {
  const { jsPDF } = await import('jspdf');

  const { default: autoTable } =
    await import('jspdf-autotable');

  const doc = new jsPDF({
    unit: 'mm',
    format: 'a4',
  });

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 35, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(23);
  doc.setFont('helvetica', 'bold');
  doc.text('VERAMOTORS', 14, 15);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Presupuesto de servicio', 14, 23);
  doc.text(budget.codigo, 196, 15, {
    align: 'right',
  });

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);

  doc.text(
    `Fecha: ${formatDate(budget.fecha)}`,
    14,
    45,
  );

  doc.text(
    `Estado: ${BUDGET_LABELS[budget.estado]}`,
    14,
    52,
  );

  const customerLines = doc.splitTextToSize(
    `Cliente: ${clientName}`,
    182,
  );

  doc.text(customerLines, 14, 59);

  let y = 59 + customerLines.length * 5;

  const vehicleLines = doc.splitTextToSize(
    `Vehículo: ${vehicleName}`,
    182,
  );

  doc.text(vehicleLines, 14, y);

  y += vehicleLines.length * 5 + 7;

  autoTable(doc, {
    startY: y,

    head: [[
      'Descripción',
      'Cant.',
      'P. unitario',
      'Descuento',
      'Impuesto',
      'Total',
    ]],

    body: budget.detalles.map((item) => [
      item.descripcion,
      String(item.cantidad),
      formatCurrency(item.precioUnitario),
      formatCurrency(item.descuento),
      formatCurrency(item.impuesto),
      formatCurrency(item.total),
    ]),

    margin: { left: 14, right: 14 },

    styles: {
      fontSize: 8,
      cellPadding: 3,
      overflow: 'linebreak',
    },

    headStyles: {
      fillColor: [37, 99, 235],
      textColor: 255,
    },

    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },

    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
    },
  });

  y = doc.lastAutoTable.finalY + 12;

  if (y > 245) {
    doc.addPage();
    y = 20;
  }

  const totals = [
    ['Subtotal', budget.subtotal],
    ['Descuentos', budget.descuentos],
    ['Impuestos', budget.impuestos],
    ['Total', budget.total],
  ];

  totals.forEach(([label, value], index) => {
    doc.setFont(
      'helvetica',
      index === 3 ? 'bold' : 'normal',
    );

    doc.text(label, 125, y);

    doc.text(
      formatCurrency(value),
      196,
      y,
      { align: 'right' },
    );

    y += 7;
  });

  if (budget.observaciones) {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }

    doc.setFont('helvetica', 'bold');
    doc.text('Observaciones', 14, y + 8);
    doc.setFont('helvetica', 'normal');

    const lines = doc.splitTextToSize(
      budget.observaciones,
      182,
    );

    y += 15;

    for (const line of lines) {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }

      doc.text(line, 14, y);
      y += 5;
    }
  }

  const pages = doc.getNumberOfPages();

  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);

    doc.text(
      'VeraMotors | Presupuesto de servicio',
      14,
      287,
    );

    doc.text(
      `${page} / ${pages}`,
      196,
      287,
      { align: 'right' },
    );
  }

  doc.save(`${budget.codigo}.pdf`);
}
