import React, { useState, useEffect } from 'react';
import { X, Copy, Link2, Mail, Share2, MessageCircle } from 'lucide-react';

export function Toast({ msg }) {
  if (!msg) return null;
  return <div className="app-toast">{msg}</div>;
}

function OptionSwitch({ val, set, opts, dark }) {
  return (
    <div style={{ display: 'flex', gap: '5px' }}>
      {opts.map(([v, label]) => (
        <button key={v} onClick={() => set(v)} style={{
          padding: '6px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer',
          background: val === v ? '#0891b2' : (dark ? 'rgba(255,255,255,0.06)' : 'rgba(6,182,212,0.08)'),
          border: `1px solid ${val === v ? '#22d3ee' : (dark ? 'rgba(255,255,255,0.1)' : 'rgba(6,182,212,0.2)')}`,
          color: val === v ? '#ffffff' : (dark ? '#cbd5e1' : '#334155'),
        }}>{label}</button>
      ))}
    </div>
  );
}

export function DisplaySettingsModal({ open, onClose, themePref, setThemePref, textSize, setTextSize, dark }) {
  if (!open) return null;

  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, zIndex: 250, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end', padding: '64px 16px 16px',
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: 'min(330px, 100%)', borderRadius: '18px', padding: '16px',
        background: dark ? 'rgba(13,20,36,0.98)' : '#ffffff',
        border: dark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(6,182,212,0.25)',
        boxShadow: '0 20px 50px rgba(0,0,0,0.35)',
        display: 'flex', flexDirection: 'column', gap: '14px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '14px', fontWeight: 800, color: dark ? '#f1f5f9' : '#0f172a' }}>Display Settings</span>
          <button onClick={onClose} style={{ width: '28px', height: '28px', borderRadius: '8px', border: 'none', background: dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)', color: dark ? '#94a3b8' : '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={14} /></button>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12.5px', fontWeight: 600, color: dark ? '#94a3b8' : '#475569' }}>Theme</span>
          <OptionSwitch val={themePref} set={setThemePref} dark={dark} opts={[['light', 'Light'], ['dark', 'Dark'], ['auto', 'Auto']]} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12.5px', fontWeight: 600, color: dark ? '#94a3b8' : '#475569' }}>Text Size</span>
          <OptionSwitch val={textSize} set={setTextSize} dark={dark} opts={[[14, 'A−'], [16, 'A'], [18, 'A+'], [20, 'A++']]} />
        </div>
      </div>
    </div>
  );
}

export function ShareModal({ data, onClose, toast, dark }) {
  const [fallbackText, setFallbackText] = useState(null);

  useEffect(() => {
    if (!data) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [data, onClose]);

  if (!data) return null;
  const full = `${data.title}${data.text ? '\n' + data.text : ''}\n${data.url}`;

  const doCopy = async (str, label) => {
    try {
      await navigator.clipboard.writeText(str);
      toast(label);
      onClose();
    } catch {
      setFallbackText(str);
    }
  };

  const optBtn = (bg) => ({
    width: '48px', height: '48px', borderRadius: '50%', background: bg, color: '#fff',
    display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 6px',
  });

  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, zIndex: 280, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(6px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px',
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: 'min(440px, 100%)', borderRadius: '20px', padding: '20px',
        background: dark ? 'rgba(13,20,36,0.98)' : '#ffffff',
        border: dark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(6,182,212,0.25)',
        boxShadow: '0 24px 64px rgba(0,0,0,0.45)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
          <b style={{ fontSize: '16px', color: dark ? '#f1f5f9' : '#0f172a' }}>{fallbackText ? 'Copy Manually' : 'Share Guideline'}</b>
          <button onClick={onClose} style={{ width: '30px', height: '30px', borderRadius: '8px', border: 'none', background: dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)', color: dark ? '#94a3b8' : '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={15} /></button>
        </div>

        {fallbackText ? (
          <>
            <p style={{ fontSize: '12px', color: dark ? '#94a3b8' : '#475569', marginBottom: '8px' }}>
              Automatic clipboard access was blocked. Select and copy below:
            </p>
            <textarea
              readOnly
              value={fallbackText}
              onFocus={e => e.target.select()}
              style={{
                width: '100%', height: '140px', padding: '10px', borderRadius: '10px', fontSize: '12.5px',
                background: dark ? 'rgba(18,27,48,0.9)' : '#f8fafc', color: dark ? '#f1f5f9' : '#0f172a',
                border: dark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(6,182,212,0.25)',
              }}
            />
          </>
        ) : (
          <>
            <div style={{
              fontSize: '12px', color: dark ? '#94a3b8' : '#475569', whiteSpace: 'pre-line',
              maxHeight: '90px', overflow: 'hidden', padding: '10px 12px', borderRadius: '10px', marginBottom: '16px',
              background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(6,182,212,0.06)',
            }}>{full}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', textAlign: 'center' }}>
              <a href={`https://wa.me/?text=${encodeURIComponent(full)}`} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', color: dark ? '#e2e8f0' : '#0f172a', fontSize: '11.5px', fontWeight: 600 }}>
                <div style={optBtn('#25d366')}><MessageCircle size={20} /></div>WhatsApp
              </a>
              <button onClick={() => doCopy(full, 'Text copied to clipboard')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: dark ? '#e2e8f0' : '#0f172a', fontSize: '11.5px', fontWeight: 600 }}>
                <div style={optBtn('#0891b2')}><Copy size={20} /></div>Copy Text
              </button>
              <button onClick={() => doCopy(data.url, 'Link copied to clipboard')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: dark ? '#e2e8f0' : '#0f172a', fontSize: '11.5px', fontWeight: 600 }}>
                <div style={optBtn('#2563eb')}><Link2 size={20} /></div>Copy Link
              </button>
              <a href={`mailto:?subject=${encodeURIComponent(data.title)}&body=${encodeURIComponent(full)}`} style={{ textDecoration: 'none', color: dark ? '#e2e8f0' : '#0f172a', fontSize: '11.5px', fontWeight: 600 }}>
                <div style={optBtn('#dc2626')}><Mail size={20} /></div>Email
              </a>
              {typeof navigator !== 'undefined' && navigator.share && (
                <button onClick={() => navigator.share({ title: data.title, text: data.text, url: data.url }).catch(() => {})} style={{ background: 'none', border: 'none', cursor: 'pointer', color: dark ? '#e2e8f0' : '#0f172a', fontSize: '11.5px', fontWeight: 600 }}>
                  <div style={optBtn('#6366f1')}><Share2 size={20} /></div>More…
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
