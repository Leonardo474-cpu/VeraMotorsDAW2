export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state">
      {Icon && (
        <div className="empty-state-icon">
          <Icon size={22} />
        </div>
      )}
      <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 14.5 }}>{title}</div>
      {description && <div style={{ fontSize: 13, maxWidth: 380 }}>{description}</div>}
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
}
