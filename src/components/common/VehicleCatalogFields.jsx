import { useEffect, useState } from 'react';

import {
  listarMarcasVehiculares,
  listarModelosVehiculares,
} from '../../services/vehiculos.service';

import {
  normalizeCatalogName,
} from '../../utils/catalogSearch';

import { SearchableSelect } from './SearchableSelect';


export function VehicleCatalogFields({
  initialBrand,
  initialModel,
  onChange,
  errors,
  disabled,
}) {
  const [brands, setBrands] = useState([]);
  const [models, setModels] = useState([]);

  const [brand, setBrand] = useState(initialBrand);
  const [model, setModel] = useState(initialModel);

  const [otherBrand, setOtherBrand] = useState(false);
  const [otherModel, setOtherModel] = useState(false);

  const [loadingBrands, setLoadingBrands] = useState(true);
  const [loadingModels, setLoadingModels] = useState(false);

  const [brandError, setBrandError] = useState('');
  const [modelError, setModelError] = useState('');

  const selectedBrand = otherBrand ? '' : brand;

  useEffect(() => {
    let cancelled = false;

    listarMarcasVehiculares()
      .then((items) => {
        if (cancelled) return;

        setBrands(items);
        setBrandError('');
      })
      .catch(() => {
        if (cancelled) return;

        setBrandError(
          'No se pudo cargar el catálogo de marcas.',
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingBrands(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedBrand) return undefined;

    let cancelled = false;

    listarModelosVehiculares(selectedBrand)
      .then((items) => {
        if (cancelled) return;

        setModels(items);
        setModelError('');
      })
      .catch(() => {
        if (cancelled) return;

        setModelError(
          'No se pudo cargar el catálogo de modelos.',
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingModels(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedBrand]);

  function publish(nextBrand, nextModel) {
    onChange(nextBrand, nextModel);
  }

  function changeBrand(value) {
    setBrand(value);
    setModel('');
    setModels([]);
    setOtherModel(false);
    setModelError('');
    setLoadingModels(Boolean(value));

    publish(value, '');
  }

  function changeModel(value) {
    setModel(value);
    publish(brand, value);
  }

  function activateOtherBrand(text) {
    const value = text.trim();

    setOtherBrand(true);
    setOtherModel(true);
    setBrand(value);
    setModel('');
    setModels([]);
    setLoadingModels(false);

    publish(value, '');
  }

  function activateOtherModel(text) {
    const value = text.trim();

    setOtherModel(true);
    setModel(value);

    publish(brand, value);
  }

  function resetBrand() {
    setOtherBrand(false);
    setOtherModel(false);
    changeBrand('');
  }

  function resetModel() {
    setOtherModel(false);
    changeModel('');
  }

  const brandOptions = brand && !brands.some(
    (item) =>
      normalizeCatalogName(item) ===
      normalizeCatalogName(brand),
  )
    ? [...brands, brand]
    : brands;

  const modelOptions = model && !models.some(
    (item) =>
      normalizeCatalogName(item) ===
      normalizeCatalogName(model),
  )
    ? [...models, model]
    : models;

  return (
    <>
      <div style={{ minWidth: 0 }}>
        {otherBrand ? (
          <div className="form-group">
            <label className="form-label">
              Marca personalizada
              <span className="required"> *</span>
            </label>

            <input
              className={`form-control ${
                errors.marca ? 'has-error' : ''
              }`}
              value={brand}
              disabled={disabled}
              maxLength={80}
              placeholder="Ingrese la marca"
              onChange={(event) => {
                const value = event.target.value;

                setBrand(value);
                publish(value, model);
              }}
            />

            {errors.marca && (
              <span className="form-error">
                {errors.marca}
              </span>
            )}

            <button
              type="button"
              className="btn btn-secondary"
              style={{ marginTop: 8 }}
              disabled={disabled}
              onClick={resetBrand}
            >
              Volver al catálogo
            </button>
          </div>
        ) : (
          <>
            <SearchableSelect
              label="Marca"
              value={brand}
              options={brandOptions}
              onChange={changeBrand}
              onOther={activateOtherBrand}
              otherLabel="Otra marca"
              placeholder={
                loadingBrands
                  ? 'Cargando marcas...'
                  : 'Buscar marca...'
              }
              disabled={disabled || loadingBrands}
              error={errors.marca}
            />

            {brandError && (
              <span
                className="form-error"
                role="alert"
              >
                {brandError}
              </span>
            )}
          </>
        )}
      </div>

      <div style={{ minWidth: 0 }}>
        {otherBrand || otherModel ? (
          <div className="form-group">
            <label className="form-label">
              Modelo personalizado
              <span className="required"> *</span>
            </label>

            <input
              className={`form-control ${
                errors.modelo ? 'has-error' : ''
              }`}
              value={model}
              maxLength={80}
              disabled={disabled}
              placeholder="Ingrese el modelo"
              onChange={(event) =>
                changeModel(event.target.value)
              }
            />

            {errors.modelo && (
              <span className="form-error">
                {errors.modelo}
              </span>
            )}

            {!otherBrand && (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ marginTop: 8 }}
                disabled={disabled}
                onClick={resetModel}
              >
                Volver al catálogo
              </button>
            )}
          </div>
        ) : (
          <>
            <SearchableSelect
              key={selectedBrand}
              label="Modelo"
              value={model}
              options={modelOptions}
              onChange={changeModel}
              onOther={activateOtherModel}
              otherLabel="Otro modelo"
              placeholder={
                !brand
                  ? 'Seleccione primero una marca'
                  : loadingModels
                    ? 'Cargando modelos...'
                    : 'Buscar modelo...'
              }
              disabled={
                disabled || !brand || loadingModels
              }
              error={errors.modelo}
            />

            {modelError && (
              <span
                className="form-error"
                role="alert"
              >
                {modelError}
              </span>
            )}
          </>
        )}
      </div>
    </>
  );
}
