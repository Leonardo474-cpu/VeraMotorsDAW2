export function validateDecimal(
  value,
  min = 0,
  max = 9999999999.99,
) {
  const text = String(value ?? '').trim();

  if (!/^\d{1,10}(\.\d{1,2})?$/.test(text)) {
    return false;
  }

  const number = Number(text);

  return (
    Number.isFinite(number) &&
    number >= min &&
    number <= max
  );
}

export function validateQuantity(value) {
  return validateDecimal(value, 0.01);
}

export function validateCategory(form) {
  if (!form.nombre.trim()) {
    return 'Ingrese el nombre de la categoría.';
  }

  if (form.nombre.trim().length > 100) {
    return 'El nombre admite hasta 100 caracteres.';
  }

  if ((form.descripcion || '').length > 1000) {
    return 'La descripción admite hasta 1000 caracteres.';
  }

  return '';
}

export function validateProduct(form) {
  if (!['REPUESTO', 'INSUMO', 'SERVICIO']
    .includes(form.tipo)) {
    return 'Seleccione un tipo de artículo válido.';
  }

  if (!form.categoriaId) {
    return 'Seleccione una categoría.';
  }

  if (
    !form.codigo.trim() ||
    form.codigo.trim().length > 100
  ) {
    return 'Ingrese un código válido.';
  }

  if (
    !form.nombre.trim() ||
    form.nombre.trim().length > 200
  ) {
    return 'Ingrese un nombre válido.';
  }

  if (
    !form.unidadMedida.trim() ||
    form.unidadMedida.trim().length > 30
  ) {
    return 'Ingrese una unidad de medida válida.';
  }

  if ((form.marca || '').length > 100) {
    return 'La marca admite hasta 100 caracteres.';
  }

  const fields = [
    ['stockMinimo', 'Stock mínimo'],
    ['costoCompra', 'Costo de compra'],
    ['precio', 'Precio de venta'],
  ];

  for (const [key, label] of fields) {
    if (!validateDecimal(form[key])) {
      return `${label}: valor inválido.`;
    }
  }

  if (!validateDecimal(form.margenGanancia, 0, 999.99)) {
    return 'Margen de ganancia inválido.';
  }

  if (!validateDecimal(form.impuesto, 0, 100)) {
    return 'El impuesto debe estar entre 0 y 100.';
  }

  return '';
}
