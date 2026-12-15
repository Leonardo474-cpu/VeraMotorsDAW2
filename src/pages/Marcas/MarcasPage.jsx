import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Car,
  Plus,
  Search,
  Tags,
} from 'lucide-react';

import { useApp } from '../../context/app-context';

import {
  listarMarcasVehiculares,
  listarModelosVehiculares,
  registrarMarcaVehicular,
  registrarModeloVehicular,
} from '../../services/vehiculos.service';

import {
  normalizeCatalogName,
} from '../../utils/catalogSearch';

import { Modal } from '../../components/modals/Modal';

import {
  Pagination,
} from '../../components/common/Pagination';

import {
  SearchableSelect,
} from '../../components/common/SearchableSelect';

import './MarcasPage.css';


const PAGE_SIZE = 10;

const RESERVED_NAMES = [
  'otro',
  'otra',
  'otra marca',
  'otro modelo',
];


function cleanName(value) {
  return value.trim().replace(/\s+/g, ' ');
}


function catalogKey(value) {
  return normalizeCatalogName(cleanName(value));
}


function filterNames(items, query) {
  const prefix = catalogKey(query);

  return items.filter((item) =>
    catalogKey(item).startsWith(prefix),
  );
}


function getPage(items, page) {
  const safePage = Math.min(
    page,
    Math.max(
      1,
      Math.ceil(items.length / PAGE_SIZE),
    ),
  );

  return items.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );
}


function CatalogContent() {
  const { notify } = useApp();

  const [tab, setTab] = useState('brands');

  const [brands, setBrands] = useState([]);
  const [models, setModels] = useState([]);

  const [brandSearch, setBrandSearch] = useState('');
  const [modelSearch, setModelSearch] = useState('');

  const [brandPage, setBrandPage] = useState(1);
  const [modelPage, setModelPage] = useState(1);

  const [selectedBrand, setSelectedBrand] =
    useState('');

  const [loadingBrands, setLoadingBrands] =
    useState(true);

  const [loadingModels, setLoadingModels] =
    useState(false);

  const [brandError, setBrandError] = useState('');
  const [modelError, setModelError] = useState('');

  const [brandVersion, setBrandVersion] = useState(0);
  const [modelVersion, setModelVersion] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [formBrand, setFormBrand] = useState('');
  const [name, setName] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const isBrands = tab === 'brands';


  useEffect(() => {
    let cancelled = false;

    listarMarcasVehiculares()
      .then((items) => {
        if (cancelled) return;

        setBrands(items);
        setBrandError('');
      })
      .catch((error) => {
        if (cancelled) return;

        setBrandError(
          error.message ||
          'No se pudieron cargar las marcas.',
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingBrands(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [brandVersion]);


  useEffect(() => {
    if (!selectedBrand) return undefined;

    let cancelled = false;

    listarModelosVehiculares(selectedBrand)
      .then((items) => {
        if (cancelled) return;

        setModels(items);
        setModelError('');
      })
      .catch((error) => {
        if (cancelled) return;

        setModelError(
          error.message ||
          'No se pudieron cargar los modelos.',
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingModels(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedBrand, modelVersion]);


  const filteredBrands = filterNames(
    brands,
    brandSearch,
  );

  const filteredModels = filterNames(
    models,
    modelSearch,
  );

  const visibleBrands = getPage(
    filteredBrands,
    brandPage,
  );

  const visibleModels = getPage(
    filteredModels,
    modelPage,
  );

  const visibleItems = isBrands
    ? visibleBrands
    : visibleModels;

  const totalItems = isBrands
    ? filteredBrands.length
    : filteredModels.length;

  const loading = isBrands
    ? loadingBrands
    : loadingBrands || loadingModels;

  const loadError = isBrands
    ? brandError
    : brandError || modelError;


  function selectBrand(brand) {
    if (brand === selectedBrand) return;

    setSelectedBrand(brand);
    setModels([]);
    setModelSearch('');
    setModelPage(1);
    setModelError('');
    setLoadingModels(Boolean(brand));
  }


  function refreshBrands() {
    setLoadingBrands(true);
    setBrandError('');
    setBrandVersion((value) => value + 1);
  }


  function refreshModels() {
    if (!selectedBrand) return;

    setLoadingModels(true);
    setModelError('');
    setModelVersion((value) => value + 1);
  }


  function openForm() {
    setName('');
    setFormError('');
    setFormBrand(
      isBrands ? '' : selectedBrand,
    );
    setFormOpen(true);
  }


  function closeForm() {
    if (saving) return;

    setFormOpen(false);
    setFormError('');
    setFormBrand('');
    setName('');
  }


  async function handleSave(event) {
    event.preventDefault();

    if (saving) return;

    const value = cleanName(name);

    if (!value) {
      setFormError(
        isBrands
          ? 'Ingrese el nombre de la marca.'
          : 'Ingrese el nombre del modelo.',
      );

      return;
    }

    if (value.length > 80) {
      setFormError('Máximo 80 caracteres.');
      return;
    }

    if (RESERVED_NAMES.includes(catalogKey(value))) {
      setFormError('Ingrese un nombre válido.');
      return;
    }

    if (
      isBrands &&
      brands.some(
        (brand) =>
          catalogKey(brand) === catalogKey(value),
      )
    ) {
      setFormError(
        'Esta marca ya existe en el catálogo.',
      );

      return;
    }

    if (
      !isBrands &&
      !brands.includes(formBrand)
    ) {
      setFormError('Seleccione una marca válida.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      if (isBrands) {
        const result =
          await registrarMarcaVehicular(value);

        setBrandSearch(result.marca);
        setBrandPage(1);

        refreshBrands();

        notify(
          'Marca registrada correctamente.',
          'success',
        );
      } else {
        const result =
          await registrarModeloVehicular(
            formBrand,
            value,
          );

        if (selectedBrand === result.marca) {
          refreshModels();
        } else {
          selectBrand(result.marca);
        }

        setModelSearch(result.modelo);
        setModelPage(1);

        notify(
          'Modelo registrado correctamente.',
          'success',
        );
      }

      setFormOpen(false);
      setName('');
      setFormBrand('');

    } catch (error) {
      setFormError(
        error.message ||
        'No se pudo completar el registro.',
      );
    } finally {
      setSaving(false);
    }
  }


  function changeTab(value) {
    if (saving || formOpen) return;

    setTab(value);
  }


  function changeSearch(value) {
    if (isBrands) {
      setBrandSearch(value);
      setBrandPage(1);
    } else {
      setModelSearch(value);
      setModelPage(1);
    }
  }


  function renderEmpty() {
    if (loading) {
      return 'Cargando catálogo...';
    }

    if (loadError) {
      return loadError;
    }

    if (!isBrands && !selectedBrand) {
      return 'Seleccione una marca para consultar sus modelos.';
    }

    if (totalItems === 0) {
      return isBrands
        ? 'No se encontraron marcas.'
        : 'No se encontraron modelos.';
    }

    return '';
  }


  const emptyMessage = renderEmpty();


  return (
    <div className="page-container vehicle-catalog-page">

      <div className="page-header">

        <div>
          <h2 className="page-title">
            Marcas y modelos
          </h2>

          <p className="page-description">
            Consulte y gestione el catálogo vehicular.
          </p>
        </div>

        <div
          className="tabs-bar"
          aria-label="Secciones del catálogo"
        >
          <button
            type="button"
            className={`tab-btn ${
              isBrands ? 'active' : ''
            }`}
            aria-pressed={isBrands}
            onClick={() => changeTab('brands')}
          >
            <Tags size={15} />
            Marcas
          </button>

          <button
            type="button"
            className={`tab-btn ${
              !isBrands ? 'active' : ''
            }`}
            aria-pressed={!isBrands}
            onClick={() => changeTab('models')}
          >
            <Car size={15} />
            Modelos
          </button>
        </div>

      </div>


      <div className="vehicle-catalog-actions">

        <button
          type="button"
          className="btn btn-primary"
          disabled={
            loadingBrands ||
            Boolean(brandError) ||
            saving ||
            (!isBrands && brands.length === 0)
          }
          onClick={openForm}
        >
          <Plus size={16} />

          {isBrands
            ? 'Nueva marca'
            : 'Nuevo modelo'}
        </button>

      </div>


      <div className="card vehicle-catalog-table">

        <div className="vehicle-catalog-toolbar">

          <div className="vehicle-catalog-filters">

            {!isBrands && (
              <div className="vehicle-catalog-brand-filter">

                <SearchableSelect
                  label="Marca"
                  value={selectedBrand}
                  options={brands}
                  onChange={selectBrand}
                  placeholder="Buscar marca..."
                  disabled={loadingBrands}
                />

              </div>
            )}

            <div className="vehicle-catalog-search">

              <Search
                size={16}
                aria-hidden="true"
              />

              <input
                type="search"
                className="form-control"
                aria-label={
                  isBrands
                    ? 'Buscar marca'
                    : 'Buscar modelo'
                }
                placeholder={
                  isBrands
                    ? 'Buscar marca...'
                    : 'Buscar modelo...'
                }
                value={
                  isBrands
                    ? brandSearch
                    : modelSearch
                }
                disabled={
                  loading ||
                  Boolean(loadError) ||
                  (!isBrands && !selectedBrand)
                }
                onChange={(event) =>
                  changeSearch(event.target.value)
                }
              />

            </div>

          </div>


          <span className="vehicle-catalog-total">

            Total: <strong>
              {loading || loadError
                ? '—'
                : totalItems}
            </strong>

            {' '}

            {isBrands ? 'marcas' : 'modelos'}

          </span>

        </div>


        <div className="table-responsive">

          <table
            className={`data-table ${
              isBrands
                ? 'vehicle-brands-table'
                : 'vehicle-models-table'
            }`}
          >

            <thead>
              <tr>
                <th scope="col">Marca</th>

                {!isBrands && (
                  <th scope="col">Modelo</th>
                )}
              </tr>
            </thead>

            <tbody>

              {emptyMessage ? (

                <tr>
                  <td
                    colSpan={isBrands ? 1 : 2}
                    className="vehicle-catalog-empty"
                    role="status"
                  >

                    <span>{emptyMessage}</span>

                  </td>
                </tr>

              ) : (

                visibleItems.map((item) => (
                  <tr key={item}>

                    <td>
                      {isBrands
                        ? item
                        : selectedBrand}
                    </td>

                    {!isBrands && (
                      <td>{item}</td>
                    )}

                  </tr>
                ))

              )}

            </tbody>

          </table>

        </div>


        {!loading &&
          !loadError &&
          (isBrands || selectedBrand) && (

            <Pagination
              totalItems={totalItems}
              pageSize={PAGE_SIZE}
              currentPage={
                isBrands
                  ? brandPage
                  : modelPage
              }
              onPageChange={
                isBrands
                  ? setBrandPage
                  : setModelPage
              }
            />

          )}

      </div>


      <p className="vehicle-catalog-attribution">

        Datos del catálogo base: {' '}

        <a
          href="https://vehiclesdb.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          VehiclesDB
        </a>

        {' · '}

        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          target="_blank"
          rel="noopener noreferrer"
        >
          CC BY 4.0
        </a>

        {' · Catálogo adaptado por VeraMotors.'}

      </p>


      <Modal
        isOpen={formOpen}
        onClose={closeForm}
        title={
          isBrands
            ? 'Registrar nueva marca'
            : 'Registrar nuevo modelo'
        }
        subtitle={
          isBrands
            ? 'Agregue una marca al catálogo vehicular.'
            : 'Asocie un nuevo modelo a una marca existente.'
        }
        size="sm"
        footer={
          <div className="vehicle-catalog-modal-actions">

            <button
              type="button"
              className="btn btn-secondary"
              disabled={saving}
              onClick={closeForm}
            >
              Cancelar
            </button>

            <button
              type="submit"
              form="vehicle-catalog-form"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving
                ? 'Guardando...'
                : isBrands
                  ? 'Registrar marca'
                  : 'Registrar modelo'}
            </button>

          </div>
        }
      >

        <form
          id="vehicle-catalog-form"
          className="vehicle-catalog-form"
          onSubmit={handleSave}
          noValidate
        >

          {!isBrands && (

            <SearchableSelect
              label="Marca"
              value={formBrand}
              options={brands}
              onChange={(value) => {
                setFormBrand(value);
                setFormError('');
              }}
              placeholder="Buscar marca..."
              disabled={saving}
            />

          )}


          <div className="form-group">

            <label
              className="form-label"
              htmlFor="catalog-name"
            >
              {isBrands
                ? 'Nombre de la marca'
                : 'Nombre del modelo'}

              <span className="required"> *</span>
            </label>

            <input
              id="catalog-name"
              type="text"
              className={`form-control ${
                formError ? 'has-error' : ''
              }`}
              maxLength={80}
              value={name}
              disabled={saving}
              autoComplete="off"
              placeholder={
                isBrands
                  ? 'Ingrese la marca'
                  : 'Ingrese el modelo'
              }
              onChange={(event) => {
                setName(event.target.value);
                setFormError('');
              }}
            />

            <span className="form-help">
              Máximo 80 caracteres.
            </span>

          </div>


          {formError && (
            <div
              className="form-error"
              role="alert"
            >
              {formError}
            </div>
          )}

        </form>

      </Modal>

    </div>
  );
}


export function MarcasPage() {
  const { currentUser } = useApp();

  if (currentUser?.rol !== 'ADMINISTRADOR') {
    return <Navigate to="/" replace />;
  }

  return <CatalogContent />;
}
