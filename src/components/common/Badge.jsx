export function Badge({ variant = 'badge-slate', children }) {
  return <span className={`badge ${variant}`}>{children}</span>;
}
