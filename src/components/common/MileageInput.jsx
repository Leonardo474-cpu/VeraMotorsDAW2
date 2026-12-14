import {
  MAX_MILEAGE,
} from '../../utils/vehicleValidation';

export function MileageInput({
  value,
  onChange,
  error,
  disabled = false,
}) {
  return (
    <div className="form-group">
      <label
        className="form-label"
        htmlFor="order-mileage"
      >
        Kilometraje de ingreso (km)
      </label>

      <input
        id="order-mileage"
        type="number"
        inputMode="numeric"
        min={0}
        max={MAX_MILEAGE}
        step={1}
        className={`form-control ${
          error ? 'has-error' : ''
        }`}
        value={value ?? ''}
        disabled={disabled}
        placeholder="Ej. 150000"
        onChange={(event) =>
          onChange(event.target.value)
        }
      />

      {error ? (
        <span className="form-error">{error}</span>
      ) : (
        <span
          style={{
            fontSize: 11.5,
            color: 'var(--text-muted)',
          }}
        >
          Opcional. Máximo 9 999 999 km.
        </span>
      )}
    </div>
  );
}
