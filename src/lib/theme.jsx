/* Original Antibiogram theme tokens & shared UI helpers */

export const darkTheme = {
  isDark:           true,
  pageBg:           'transparent',
  cardBg:           'rgba(13,20,36,0.82)',
  cardBorder:       'rgba(255,255,255,0.07)',
  cardHoverBg:      'rgba(22,32,56,0.9)',
  cardHoverBorder:  'rgba(6,182,212,0.28)',
  textPrimary:      '#f1f5f9',
  textSecondary:    '#94a3b8',
  textMuted:        '#475569',
  accent:           '#22d3ee',
  accentBg:         'rgba(6,182,212,0.12)',
  accentBorder:     'rgba(6,182,212,0.3)',
  navActiveBg:      'rgba(6,182,212,0.12)',
  navActiveBorder:  'rgba(6,182,212,0.35)',
  navActiveText:    '#22d3ee',
  navActiveGlow:    '0 0 16px rgba(6,182,212,0.08) inset',
  inputBg:          'rgba(18,27,48,0.9)',
  inputBorder:      'rgba(255,255,255,0.08)',
  sysBtnBg:         'rgba(13,20,36,0.85)',
  sysBtnBorder:     'rgba(255,255,255,0.07)',
  heroBg:           'linear-gradient(135deg, rgba(6,42,82,0.9) 0%, rgba(10,20,50,0.95) 40%, rgba(15,8,40,0.9) 100%)',
  statsBg:          'rgba(10,16,32,0.9)',
  statsItemBg:      'rgba(255,255,255,0.03)',
  listItemBg:       'rgba(255,255,255,0.03)',
  listItemBorder:   'rgba(255,255,255,0.05)',
};

export const lightTheme = {
  isDark:           false,
  pageBg:           'transparent',
  cardBg:           'rgba(255,255,255,0.82)',
  cardBorder:       'rgba(6,182,212,0.18)',
  cardHoverBg:      'rgba(255,255,255,0.98)',
  cardHoverBorder:  'rgba(6,182,212,0.45)',
  textPrimary:      '#0f172a',
  textSecondary:    '#334155',
  textMuted:        '#64748b',
  accent:           '#0891b2',
  accentBg:         'rgba(6,182,212,0.1)',
  accentBorder:     'rgba(6,182,212,0.35)',
  navActiveBg:      'rgba(6,182,212,0.12)',
  navActiveBorder:  'rgba(6,182,212,0.4)',
  navActiveText:    '#0891b2',
  navActiveGlow:    '0 0 16px rgba(6,182,212,0.1) inset',
  inputBg:          'rgba(6,182,212,0.06)',
  inputBorder:      'rgba(6,182,212,0.25)',
  sysBtnBg:         'rgba(255,255,255,0.85)',
  sysBtnBorder:     'rgba(6,182,212,0.2)',
  heroBg:           'linear-gradient(135deg, rgba(224,247,250,0.95) 0%, rgba(207,250,254,0.85) 50%, rgba(240,249,255,0.9) 100%)',
  statsBg:          'rgba(255,255,255,0.9)',
  statsItemBg:      'rgba(6,182,212,0.07)',
  listItemBg:       'rgba(6,182,212,0.04)',
  listItemBorder:   'rgba(6,182,212,0.15)',
};

export function card(theme, extra = {}) {
  return {
    background: theme.cardBg,
    border: `1px solid ${theme.cardBorder}`,
    borderRadius: '18px',
    backdropFilter: 'blur(20px)',
    ...extra,
  };
}

export function iconBtnStyle(dark) {
  return {
    width: '36px', height: '36px', borderRadius: '10px', border: 'none', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s',
    background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(6,182,212,0.08)',
    color: dark ? '#94a3b8' : '#0891b2',
  };
}

const AWARE_COLORS = {
  Access:  { c: '#10b981', bg: 'rgba(16,185,129,0.12)', b: 'rgba(16,185,129,0.3)' },
  Watch:   { c: '#f59e0b', bg: 'rgba(245,158,11,0.12)', b: 'rgba(245,158,11,0.3)' },
  Reserve: { c: '#ef4444', bg: 'rgba(239,68,68,0.12)',  b: 'rgba(239,68,68,0.3)'  },
};

export function AwareBadge({ aware, red }) {
  const s = aware && AWARE_COLORS[aware];
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
      {s && (
        <span style={{
          padding: '2px 8px', borderRadius: '999px', fontSize: '10px', fontWeight: 800,
          letterSpacing: '0.04em', textTransform: 'uppercase',
          background: s.bg, border: `1px solid ${s.b}`, color: s.c,
        }}>{aware}</span>
      )}
      {red && (
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: '4px',
          padding: '2px 8px', borderRadius: '999px', fontSize: '10px', fontWeight: 800,
          letterSpacing: '0.03em', textTransform: 'uppercase',
          background: '#dc2626', color: '#ffffff',
        }}>
          <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#ffffff' }} />
          Red Light
        </span>
      )}
    </span>
  );
}

export function Hl({ text, q }) {
  if (!q || !text) return text || null;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}
