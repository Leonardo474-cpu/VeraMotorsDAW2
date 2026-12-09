export function StatCard({ label, value, sub, icon: Icon, iconBg, iconColor }) {
  return (
    <div className="kpi-card">
      <div>
        <div className="kpi-label">{label}</div>
        <div className="kpi-value">{value}</div>
        {sub && <div className="kpi-sub">{sub}</div>}
      </div>
      {Icon && (
        <div
          className="kpi-icon"
          style={{
            background: iconBg || 'var(--electric-50)',
            color: iconColor || 'var(--electric-600)',
          }}
        >
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}
