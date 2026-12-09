export function BrandLogo({ collapsed = false, dark = false }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          boxShadow: '0 4px 10px rgba(37, 99, 235, 0.35)',
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 7L12 18L20 7"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 7L12 12L15.5 7"
            stroke="#93C5FD"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!collapsed && (
        <div style={{ overflow: 'hidden' }}>
          <div
            style={{
              fontWeight: 800,
              fontSize: 15.5,
              letterSpacing: '0.04em',
              color: dark ? '#0f172a' : '#ffffff',
              lineHeight: 1.15,
              whiteSpace: 'nowrap',
            }}
          >
            VERAMOTORS
          </div>
          <div
            style={{
              fontSize: 10.5,
              fontWeight: 600,
              letterSpacing: '0.12em',
              color: dark ? '#64748b' : '#93c5fd',
              textTransform: 'uppercase',
            }}
          >
            ERP Automotriz
          </div>
        </div>
      )}
    </div>
  );
}
