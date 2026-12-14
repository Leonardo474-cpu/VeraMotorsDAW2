import {
  validateDecimal,
} from './inventoryValidation';

export function validateBudget(form, products) {
  if (!form.odsId) {
    return 'Seleccione una orden de servicio.';
  }

  if (
    form.detalles.length === 0 ||
    form.detalles.length > 100
  ) {
    return 'Ingrese entre 1 y 100 conceptos.';
  }

  if (form.observaciones.length > 2000) {
    return 'Las observaciones admiten hasta 2000 caracteres.';
  }

  for (const [index, line] of form.detalles.entries()) {
    const prefix = `Concepto ${index + 1}: `;

    if (
      !validateDecimal(
        line.cantidad,
        0.01,
        99999999.99,
      )
    ) {
      return prefix + 'cantidad inválida.';
    }

    if (!validateDecimal(line.descuento)) {
      return prefix + 'descuento inválido.';
    }

    if (line.productoId) {
      const product = products.find(
        (item) => item.id === line.productoId,
      );

      if (!product?.activo) {
        return prefix + 'artículo no disponible.';
      }

      if (
        Number(line.descuento) >
        Number(line.cantidad) * product.precio
      ) {
        return prefix + 'descuento superior al importe.';
      }

      continue;
    }

    if (
      !line.descripcion.trim() ||
      line.descripcion.length > 255
    ) {
      return prefix + 'descripción inválida.';
    }

    if (!validateDecimal(line.precioUnitario)) {
      return prefix + 'precio inválido.';
    }

    if (!validateDecimal(line.impuesto, 0, 100)) {
      return prefix + 'impuesto inválido.';
    }

    if (
      Number(line.descuento) >
      Number(line.cantidad) *
        Number(line.precioUnitario)
    ) {
      return prefix + 'descuento superior al importe.';
    }
  }

  return '';
}
