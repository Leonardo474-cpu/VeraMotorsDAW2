export function ReportDataTable({
  section,
}) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">
            {section.title}
          </h3>

          <p className="card-subtitle">
            {section.rows.length}
            {' registros'}
          </p>
        </div>
      </div>

      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              {section.headers.map(
                (header) => (
                  <th key={header}>
                    {header}
                  </th>
                ),
              )}
            </tr>
          </thead>

          <tbody>
            {section.rows.map((row, index) => (
              <tr key={index}>
                {row.map((value, column) => (
                  <td key={column}>
                    {value ?? '—'}
                  </td>
                ))}
              </tr>
            ))}

            {section.rows.length === 0 && (
              <tr>
                <td
                  colSpan={
                    section.headers.length
                  }
                >
                  No hay registros para el período consultado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
