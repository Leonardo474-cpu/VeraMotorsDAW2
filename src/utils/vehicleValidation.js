export const MIN_VEHICLE_YEAR = 2000;
export const MAX_MILEAGE = 9_999_999;
export const VIN_LENGTH = 17;

export function getMaxVehicleYear() {
  const year = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
  }).format(new Date());

  return Number(year) + 1;
}

export function normalizeVin(value) {
  return String(value ?? '').trim().toUpperCase();
}

export function validateVin(value) {
  const vin = normalizeVin(value);

  if (!vin) return null;

  if (vin.length !== VIN_LENGTH) {
    return 'El VIN debe contener exactamente 17 caracteres.';
  }

  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) {
    return 'El VIN no admite las letras I, O, Q ni caracteres especiales.';
  }

  return null;
}

export function validateVehicleYear(value) {
  if (
    value === '' ||
    value === null ||
    value === undefined
  ) {
    return null;
  }

  const text = String(value).trim();
  const year = Number(text);
  const maximum = getMaxVehicleYear();

  if (
    !/^\d{4}$/.test(text) ||
    !Number.isInteger(year) ||
    year < MIN_VEHICLE_YEAR ||
    year > maximum
  ) {
    return `Ingrese un año entre ${MIN_VEHICLE_YEAR} y ${maximum}.`;
  }

  return null;
}

export function validateMileage(value) {
  if (
    value === '' ||
    value === null ||
    value === undefined
  ) {
    return null;
  }

  const text = String(value).trim();
  const mileage = Number(text);

  if (
    !/^\d+$/.test(text) ||
    !Number.isSafeInteger(mileage) ||
    mileage < 0 ||
    mileage > MAX_MILEAGE
  ) {
    return 'Ingrese un kilometraje entero entre 0 y 9 999 999 km.';
  }

  return null;
}
