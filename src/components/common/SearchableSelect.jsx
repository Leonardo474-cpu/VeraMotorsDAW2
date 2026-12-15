import {
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { ChevronDown, Plus } from 'lucide-react';

import {
  filterCatalogOptions,
} from '../../utils/catalogSearch';

import './SearchableSelect.css';


export function SearchableSelect({
  label,
  value,
  options,
  onChange,
  onOther,
  otherLabel,
  placeholder,
  disabled = false,
  error,
}) {
  const id = useId();
  const rootRef = useRef(null);
  const inputRef = useRef(null);

  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const matches = filterCatalogOptions(
    options,
    query,
  );

  const visible =
    open && !disabled && Boolean(query.trim());

  const hasOther =
    typeof onOther === 'function' &&
    Boolean(otherLabel);

  const total =
    matches.length + (hasOther ? 1 : 0);

  useEffect(() => {
    const handleOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener(
      'pointerdown',
      handleOutside,
    );

    return () => {
      document.removeEventListener(
        'pointerdown',
        handleOutside,
      );
    };
  }, []);

  function selectOption(option) {
    setQuery(option);
    setOpen(false);
    setActive(-1);
    onChange(option);
  }

  function selectOther() {
    if (!hasOther) return;

    const text = query.trim();

    setOpen(false);
    setActive(-1);
    onOther(text);
  }

  function handleInput(event) {
    const text = event.target.value;

    setQuery(text);
    setOpen(Boolean(text.trim()));
    setActive(-1);

    if (value) {
      onChange('');
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape' && visible) {
      event.preventDefault();
      event.stopPropagation();

      setOpen(false);
      setActive(-1);

      return;
    }

    if (!query.trim()) return;

    if (
      total === 0 &&
      ['ArrowDown', 'ArrowUp', 'Enter'].includes(
        event.key,
      )
    ) {
      event.preventDefault();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);

      setActive((previous) =>
        previous < total - 1
          ? previous + 1
          : 0,
      );
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);

      setActive((previous) =>
        previous > 0
          ? previous - 1
          : total - 1,
      );
    }

    if (event.key === 'Enter' && visible) {
      event.preventDefault();

      if (hasOther && active === matches.length) {
        selectOther();
      } else if (
        active >= 0 &&
        active < matches.length
      ) {
        selectOption(matches[active]);
      }
    }

    if (event.key === 'Tab') {
      setOpen(false);
    }
  }

  return (
    <div
      className="form-group searchable-select"
      ref={rootRef}
      onBlur={(event) => {
        if (
          !event.currentTarget.contains(
            event.relatedTarget,
          )
        ) {
          setOpen(false);
        }
      }}
    >
      <label
        className="form-label"
        htmlFor={id}
      >
        {label} <span className="required">*</span>
      </label>

      <div className="searchable-select-control">
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={visible}
          aria-controls={`${id}-options`}
          aria-activedescendant={
            visible && active >= 0
              ? `${id}-option-${active}`
              : undefined
          }
          aria-invalid={Boolean(error)}
          autoComplete="off"
          spellCheck={false}
          maxLength={80}
          className={`form-control ${
            error ? 'has-error' : ''
          }`}
          value={query}
          disabled={disabled}
          placeholder={placeholder}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
        />

        <button
          type="button"
          className="searchable-select-arrow"
          aria-label={`Desplegar ${label.toLowerCase()}`}
          disabled={disabled || !query.trim()}
          onClick={() => {
            setOpen(!open);
            setActive(-1);
            inputRef.current?.focus();
          }}
        >
          <ChevronDown
            size={16}
            className={visible ? 'expanded' : ''}
          />
        </button>
      </div>

      {visible && (
        <div
          id={`${id}-options`}
          className="searchable-select-dropdown"
          role="listbox"
        >
          {matches.length === 0 && (
            <div className="searchable-select-empty">
              No se encontraron coincidencias.
            </div>
          )}

          {matches.map((option, index) => (
            <button
              key={option}
              id={`${id}-option-${index}`}
              type="button"
              role="option"
              aria-selected={value === option}
              tabIndex={-1}
              className={`searchable-select-option ${
                index === active ? 'active' : ''
              }`}
              onMouseDown={(event) =>
                event.preventDefault()
              }
              onMouseEnter={() => setActive(index)}
              onClick={() => selectOption(option)}
            >
              {option}
            </button>
          ))}

          {hasOther && (
            <button
              id={`${id}-option-${matches.length}`}
              type="button"
              role="option"
              aria-selected={false}
              tabIndex={-1}
              className={`searchable-select-option other ${
                active === matches.length
                  ? 'active'
                  : ''
              }`}
              onMouseDown={(event) =>
                event.preventDefault()
              }
              onClick={selectOther}
            >
              <Plus size={15} />
              {otherLabel}
            </button>
          )}
        </div>
      )}

      {error && (
        <span className="form-error">{error}</span>
      )}
    </div>
  );
}
