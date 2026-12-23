import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Baby, Heart, ShieldAlert, Droplets, Shield, Scissors, Bug, Flame,
  ChevronRight, Search, X, PersonStanding, ArrowDownAZ, LayoutGrid, Compass,
} from 'lucide-react';
import { diseases, drugs, diseasesOf, sysMeta, isRedLight } from '../lib/store.js';
import { AwareBadge } from '../lib/theme.jsx';

/* Secondary layered popup modal when selecting a hotspot / letter / specialty */
function GuidePanel({ title, sub, items, onSelect, onClose, theme }) {
  const [f, setF] = useState('');
  const dark = theme.isDark;
  const list = items.filter(i => !f || i.name.toLowerCase().includes(f.toLowerCase()));

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  return createPortal(
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{
        position: 'fixed', inset: 0, zIndex: 270,
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px',
        background: dark ? 'rgba(2, 6, 16, 0.72)' : 'rgba(15, 23, 42, 0.48)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: '460px', maxHeight: '84dvh',
          borderRadius: '20px', overflow: 'hidden',
          border: `1.5px solid ${theme.accentBorder}`,
          background: dark ? 'rgba(13, 20, 38, 0.98)' : '#ffffff',
          boxShadow: '0 26px 70px rgba(0,0,0,0.55), 0 0 36px rgba(6,182,212,0.18)',
          display: 'flex', flexDirection: 'column',
          animation: 'modalIn 0.2s cubic-bezier(0.34,1.4,0.64,1) both',
        }}
      >
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px',
          padding: '13px 16px',
          background: dark ? 'linear-gradient(135deg, rgba(8,145,178,0.35), rgba(37,99,235,0.28))' : 'linear-gradient(135deg, #0891b2, #2563eb)',
          color: '#ffffff',
        }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '14.5px', fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</div>
            {sub && <div style={{ fontSize: '11.5px', opacity: 0.88, marginTop: '1px' }}>{sub}</div>}
          </div>
          <button onClick={onClose} aria-label="Close list" style={{
            width: '30px', height: '30px', borderRadius: '9px', border: 'none', flexShrink: 0,
            background: 'rgba(255,255,255,0.18)', color: '#fff', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <X size={15} />
          </button>
        </div>

        {items.length > 6 && (
          <div style={{ padding: '10px 12px', borderBottom: `1px solid ${theme.cardBorder}`, position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: '22px', top: '50%', transform: 'translateY(-50%)', color: theme.textMuted }} />
            <input
              value={f}
              onChange={e => setF(e.target.value)}
              placeholder="Filter list…"
              style={{
                width: '100%', padding: '8px 10px 8px 30px', borderRadius: '10px', fontSize: '13px',
                background: theme.inputBg, border: `1px solid ${theme.inputBorder}`,
                color: theme.textPrimary, outline: 'none',
              }}
            />
          </div>
        )}

        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '8px' }}>
          {list.length === 0 && (
            <div style={{ padding: '28px 12px', textAlign: 'center', fontSize: '13px', color: theme.textMuted }}>
              No matching entries.
            </div>
          )}
          {list.map(item => (
            <button
              key={item.id}
              onClick={() => onSelect(item)}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: '10px',
                padding: '10px 12px', borderRadius: '11px', border: 'none', background: 'transparent',
                cursor: 'pointer', textAlign: 'left', transition: 'background 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = theme.accentBg; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '13px', fontWeight: 600, color: theme.textPrimary }}>{item.name}</div>
                {item.sub && <div style={{ fontSize: '11px', color: theme.textMuted, marginTop: '1px' }}>{item.sub}</div>}
              </div>
              {(item.aware || item.red) && <AwareBadge aware={item.aware} red={item.red} />}
              <ChevronRight size={14} style={{ color: theme.textMuted, flexShrink: 0 }} />
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}

/* 1. Interactive Body-System SVG Diagram */
const L = 4, R = 264, W = 132, H = 28;
const HOTSPOTS = [
  ['Ear, Nose and Throat Infections', 'l', 24, [166, 62]],
  ['Oral Cavity and Associated Structure Infections', 'l', 70, [200, 82]],
  ['Respiratory Tract Infections', 'l', 130, [178, 160]],
  ['Sepsis/ Septic Shock', 'l', 190, [160, 205]],
  ['Intra-abdominal Infection', 'l', 250, [182, 268]],
  ['Bone and Joint Infections', 'l', 420, [168, 452]],
  ['Central Nervous System Infections', 'r', 24, [200, 36]],
  ['Eye Infections', 'r', 70, [214, 58]],
  ['Bacterial Endocarditis', 'r', 130, [216, 176]],
  ['Urinary Tract Infections (UTI)', 'r', 190, [224, 250]],
  ['Diarrhoea', 'r', 250, [214, 288]],
  ['Skin and Soft Tissue Infections', 'r', 320, [276, 250]],
];

function BodySystemGuide({ sel, setSel, onPickDisease, theme }) {
  const dark = theme.isDark;
  const items = sel ? diseasesOf(sel).map(d => ({ id: d.id, name: d.name })) : [];

  return (
    <div>
      <p style={{ fontSize: '12px', color: theme.textMuted, margin: '0 0 10px', textAlign: 'center' }}>
        Tap any anatomical region or label to inspect its empirical guidelines.
      </p>
      <svg className="vg-svg" viewBox="0 0 400 570" role="img" aria-label="Interactive body system browser" style={{ maxWidth: '420px' }}>
        <g fill={dark ? 'rgba(6,182,212,0.1)' : 'rgba(6,182,212,0.09)'} stroke={dark ? 'rgba(34,211,238,0.4)' : 'rgba(8,145,178,0.4)'} strokeWidth="2.2">
          <ellipse cx="200" cy="62" rx="34" ry="40" />
          <path d="M184 98h32v24h-32z" />
          <path d="M150 118Q200 106 250 118L262 330Q200 346 138 330Z" />
          <path d="M150 122L110 300L134 308L170 162Z" />
          <path d="M250 122L290 300L266 308L230 162Z" />
          <path d="M142 332L190 338L180 555H150Z" />
          <path d="M210 338L258 332L250 555H220Z" />
        </g>
        {HOTSPOTS.map(([sys, side, y, [dx, dy]]) => {
          const m = sysMeta(sys);
          const x = side === 'l' ? L : R;
          const ex = side === 'l' ? L + W : R;
          const active = sel === sys;
          return (
            <g key={sys} className={'hot' + (active ? ' sel' : '')} style={{ '--hc': m.color }} onClick={() => setSel(active ? null : sys)}>
              <path d={`M${ex} ${y + H / 2}L${dx} ${dy}`} stroke={m.color} strokeWidth="1.5" strokeDasharray="3 3" fill="none" />
              <circle className="dot" cx={dx} cy={dy} r="7" fill={m.color} stroke={dark ? '#0f172a' : '#ffffff'} strokeWidth="2" />
              <rect className="pillbg" x={x} y={y} width={W} height={H} rx="14"
                fill={active ? m.color : (dark ? '#131d33' : '#ffffff')}
                stroke={m.color} strokeWidth="1.8" />
              <text className="pilltx" x={x + W / 2} y={y + 18} textAnchor="middle" fontSize="11.5" fontWeight="700"
                fill={active ? '#ffffff' : theme.textPrimary}>
                {m.short}
              </text>
            </g>
          );
        })}
      </svg>

      {sel && (
        <GuidePanel
          title={sysMeta(sel).short}
          sub={`${items.length} guideline${items.length !== 1 ? 's' : ''}`}
          items={items}
          onSelect={item => onPickDisease(item.id)}
          onClose={() => setSel(null)}
          theme={theme}
        />
      )}
    </div>
  );
}

/* 2. Interactive A–Z Finder */
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
function AZFinderGuide({ sel, setSel, mode, setMode, onPickDisease, onPickDrug, theme }) {
  const dark = theme.isDark;

  const pool = useMemo(() => (
    mode === 'drugs'
      ? drugs.map(d => ({ id: d.id, name: d.name, aware: d.aware, red: isRedLight(d) }))
      : diseases.map(d => ({ id: d.id, name: d.name, sub: sysMeta(d.system).short }))
  ), [mode]);

  const available = useMemo(() => new Set(pool.map(p => p.name[0]?.toUpperCase())), [pool]);
  const items = sel ? pool.filter(p => p.name[0]?.toUpperCase() === sel) : [];

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
        <p style={{ fontSize: '12px', color: theme.textMuted, margin: 0 }}>
          Tap a letter to filter {mode === 'drugs' ? 'antimicrobials' : 'clinical conditions'}.
        </p>
        <div style={{ display: 'flex', gap: '4px', padding: '3px', borderRadius: '10px', background: theme.inputBg, border: `1px solid ${theme.cardBorder}` }}>
          {[['drugs', 'Antibiotics'], ['dis', 'Conditions']].map(([k, label]) => (
            <button key={k} onClick={() => { setMode(k); setSel(null); }} style={{
              padding: '5px 12px', borderRadius: '7px', fontSize: '12px', fontWeight: 700, border: 'none', cursor: 'pointer',
              background: mode === k ? theme.accent : 'transparent',
              color: mode === k ? '#ffffff' : theme.textMuted,
            }}>{label}</button>
          ))}
        </div>
      </div>

      <svg className="vg-svg" viewBox="0 0 420 245" role="img" aria-label="A to Z letter picker">
        {LETTERS.map((c, i) => {
          const cx = 36 + (i % 7) * 58;
          const cy = 32 + Math.floor(i / 7) * 56;
          const has = available.has(c);
          const active = sel === c;
          return (
            <g key={c} className={'let' + (has ? '' : ' off') + (active ? ' sel' : '')} onClick={() => setSel(active ? null : c)}>
              <circle cx={cx} cy={cy} r="22"
                fill={active ? theme.accent : (dark ? 'rgba(255,255,255,0.04)' : '#ffffff')}
                stroke={active ? theme.accent : (dark ? 'rgba(6,182,212,0.3)' : 'rgba(6,182,212,0.35)')}
                strokeWidth="1.8" />
              <text x={cx} y={cy + 5} textAnchor="middle" fontSize="14.5" fontWeight="700"
                fill={active ? '#ffffff' : theme.textPrimary}>{c}</text>
            </g>
          );
        })}
      </svg>

      {mode === 'drugs' && (
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '8px', fontSize: '11px', fontWeight: 700, color: theme.textMuted }}>
          <span><span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', marginRight: '5px' }} />Access</span>
          <span><span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: '#f59e0b', marginRight: '5px' }} />Watch</span>
          <span><span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444', marginRight: '5px' }} />Reserve / Red Light</span>
        </div>
      )}

      {sel && (
        <GuidePanel
          title={`Letter ${sel}`}
          sub={`${items.length} ${mode === 'drugs' ? 'antibiotic' : 'condition'}${items.length !== 1 ? 's' : ''}`}
          items={items}
          onSelect={item => (mode === 'drugs' ? onPickDrug(item.id) : onPickDisease(item.id))}
          onClose={() => setSel(null)}
          theme={theme}
        />
      )}
    </div>
  );
}

/* 3. Specialty & Prophylaxis Hub */
const HUB_ITEMS = [
  ['Infections in Children', Baby, '#0ea5e9,#2563eb'],
  ['Infections in Pregnancy', Heart, '#ec4899,#db2777'],
  ['Infections in Patients with Immunodeficiency', ShieldAlert, '#8b5cf6,#6366f1'],
  ['Febrile Neutropenia/ Infections in HSCT Recipients', Droplets, '#ef4444,#b91c1c'],
  ['Medical Prophylaxis', Shield, '#14b8a6,#0f766e'],
  ['Prophylaxis: Surgical', Scissors, '#64748b,#475569'],
  ['Special Infections', Bug, '#f59e0b,#d97706'],
  ['Trauma, Bites and Burns', Flame, '#f43f5e,#be123c'],
];

function SpecialtyHubGuide({ sel, setSel, onPickDisease, theme }) {
  const items = sel ? diseasesOf(sel).map(d => ({ id: d.id, name: d.name })) : [];

  return (
    <div>
      <p style={{ fontSize: '12px', color: theme.textMuted, margin: '0 0 12px', textAlign: 'center' }}>
        Special host populations, medical &amp; surgical prophylaxis, and trauma.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: '10px' }}>
        {HUB_ITEMS.map(([sys, Icon, grad]) => {
          const active = sel === sys;
          const count = diseasesOf(sys).length;
          return (
            <button key={sys} onClick={() => setSel(active ? null : sys)} style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
              padding: '13px 8px', borderRadius: '14px', cursor: 'pointer', transition: 'all 0.2s',
              background: active ? theme.accentBg : theme.sysBtnBg,
              border: `1.5px solid ${active ? theme.accentBorder : theme.sysBtnBorder}`,
            }}>
              <div style={{
                width: '40px', height: '40px', borderRadius: '12px',
                background: `linear-gradient(135deg, ${grad})`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff',
              }}>
                <Icon size={19} />
              </div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: theme.textPrimary, textAlign: 'center', lineHeight: 1.25 }}>
                {sysMeta(sys).short}
              </div>
              <div style={{ fontSize: '10px', color: theme.textMuted }}>{count} items</div>
            </button>
          );
        })}
      </div>

      {sel && (
        <GuidePanel
          title={sysMeta(sel).short}
          sub={sel}
          items={items}
          onSelect={item => onPickDisease(item.id)}
          onClose={() => setSel(null)}
          theme={theme}
        />
      )}
    </div>
  );
}

const GUIDE_TABS = [
  { id: 'body', label: 'Body Map',      icon: PersonStanding, grad: '#10b981,#0d9488' },
  { id: 'az',   label: 'A–Z Finder',    icon: ArrowDownAZ,    grad: '#06b6d4,#2563eb' },
  { id: 'hub',  label: 'Specialty Hub', icon: LayoutGrid,     grad: '#8b5cf6,#6366f1' },
];

/* Visual Guides Popup Modal with blurred & shaded backdrop */
export default function VisualGuidesModal({
  activeGuide, onChangeGuide, sel, setSel, azMode, setAzMode,
  onClose, onPickDisease, onPickDrug, theme,
}) {
  const dark = theme.isDark;

  useEffect(() => {
    if (!activeGuide) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeGuide, onClose]);

  if (!activeGuide) return null;

  const switchGuide = (id) => {
    setSel(null);
    onChangeGuide(id);
  };

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Visual Guides"
      style={{
        position: 'fixed', inset: 0, zIndex: 240,
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '14px',
        background: dark ? 'rgba(4, 8, 18, 0.74)' : 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: '620px', maxHeight: '88vh',
          borderRadius: '22px', overflow: 'hidden',
          background: dark ? 'rgba(11, 18, 34, 0.97)' : 'rgba(255, 255, 255, 0.98)',
          border: dark ? '1px solid rgba(6,182,212,0.28)' : '1px solid rgba(6,182,212,0.32)',
          boxShadow: '0 28px 80px rgba(0,0,0,0.52), 0 0 40px rgba(6,182,212,0.14)',
          display: 'flex', flexDirection: 'column',
          animation: 'modalIn 0.24s cubic-bezier(0.34,1.4,0.64,1) both',
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px',
          padding: '15px 18px 12px',
          borderBottom: dark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(6,182,212,0.16)',
          background: dark ? 'rgba(6,182,212,0.07)' : 'rgba(224,247,250,0.45)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '34px', height: '34px', borderRadius: '10px',
              background: 'linear-gradient(135deg, #0891b2, #2563eb)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff',
            }}>
              <Compass size={18} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: 800, color: theme.textPrimary }}>Visual Guides</h2>
              <p style={{ margin: 0, fontSize: '11px', color: theme.textMuted }}>Interactive bedside lookup</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close Visual Guides" style={{
            width: '32px', height: '32px', borderRadius: '9px', border: 'none', cursor: 'pointer',
            background: dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
            color: theme.textSecondary, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <X size={16} />
          </button>
        </div>

        {/* Guide Switcher Tabs */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px',
          padding: '10px 14px',
          borderBottom: dark ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(6,182,212,0.12)',
        }}>
          {GUIDE_TABS.map(t => {
            const Icon = t.icon;
            const on = activeGuide === t.id;
            return (
              <button key={t.id} onClick={() => switchGuide(t.id)} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                padding: '8px 6px', borderRadius: '11px', cursor: 'pointer', fontSize: '12px', fontWeight: 700,
                background: on ? `linear-gradient(135deg, ${t.grad})` : (dark ? 'rgba(255,255,255,0.04)' : 'rgba(6,182,212,0.06)'),
                border: on ? '1px solid transparent' : `1px solid ${theme.cardBorder}`,
                color: on ? '#ffffff' : theme.textSecondary,
                transition: 'all 0.18s',
              }}>
                <Icon size={14} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Guide Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 18px 20px' }}>
          {activeGuide === 'body' && <BodySystemGuide sel={sel} setSel={setSel} onPickDisease={onPickDisease} theme={theme} />}
          {activeGuide === 'az' && <AZFinderGuide sel={sel} setSel={setSel} mode={azMode} setMode={setAzMode} onPickDisease={onPickDisease} onPickDrug={onPickDrug} theme={theme} />}
          {activeGuide === 'hub' && <SpecialtyHubGuide sel={sel} setSel={setSel} onPickDisease={onPickDisease} theme={theme} />}
        </div>
      </div>
      <style>{`@keyframes modalIn { from { opacity:0; transform: scale(0.94) translateY(10px); } to { opacity:1; transform: scale(1) translateY(0); } }`}</style>
    </div>
  );
}
