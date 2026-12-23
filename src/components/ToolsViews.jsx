import React from 'react';
import {
  Bookmark, BookOpen, ChevronRight, Trash2, Share2, Microscope, Pill,
} from 'lucide-react';
import {
  diseaseById, drugById, chapterByN, chapters, tables, SECTIONS, sysMeta,
} from '../lib/store.js';
import { card } from '../lib/theme.jsx';

/* ── Bookmarks Page ──────────────────────────────────────── */
export function BookmarksPage({ saved, onToggleSave, onSelectDisease, onSelectDrug, onSelectChapter, theme }) {
  const entries = saved.map(k => {
    const idx = k.indexOf(':');
    const type = k.slice(0, idx), id = k.slice(idx + 1);
    if (type === 'dis' && diseaseById[id]) return { k, type, id, title: diseaseById[id].name, sub: sysMeta(diseaseById[id].system).short };
    if (type === 'drug' && drugById[id]) return { k, type, id, title: drugById[id].name, sub: 'Antibiotic Monograph' };
    if (type === 'ch' && chapterByN[id]) return { k, type, id, title: `${id}. ${chapterByN[id].title}`, sub: `SLCM Chapter ${id}` };
    return null;
  }).filter(Boolean);

  const open = (e) => {
    if (e.type === 'dis') onSelectDisease(e.id);
    else if (e.type === 'drug') onSelectDrug(e.id);
    else if (e.type === 'ch') onSelectChapter(e.id);
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '760px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '20px', fontWeight: 900, color: theme.textPrimary, marginBottom: '16px' }}>Bookmarks</h1>
      {entries.length === 0 ? (
        <div style={{ ...card(theme), padding: '48px 20px', textAlign: 'center' }}>
          <Bookmark size={36} style={{ color: theme.textMuted, margin: '0 auto 12px' }} />
          <p style={{ fontSize: '14px', fontWeight: 700, color: theme.textPrimary }}>No bookmarks yet</p>
          <p style={{ fontSize: '12.5px', color: theme.textMuted, marginTop: '4px' }}>
            Tap the Bookmark button on any disease, antibiotic, or chapter to pin it here for ward rounds.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {entries.map(e => (
            <div key={e.k} style={{
              ...card(theme), padding: '12px 14px', display: 'flex', alignItems: 'center', gap: '12px',
            }}>
              <button onClick={() => open(e)} style={{
                flex: 1, display: 'flex', alignItems: 'center', gap: '12px',
                background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', minWidth: 0,
              }}>
                <div style={{
                  width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0, color: '#fff',
                  background: e.type === 'drug' ? 'linear-gradient(135deg,#8b5cf6,#6366f1)' : e.type === 'ch' ? 'linear-gradient(135deg,#10b981,#0d9488)' : 'linear-gradient(135deg,#0891b2,#2563eb)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {e.type === 'drug' ? <Pill size={16} /> : e.type === 'ch' ? <BookOpen size={16} /> : <Microscope size={16} />}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: theme.textPrimary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.title}</div>
                  <div style={{ fontSize: '11px', color: theme.textMuted }}>{e.sub}</div>
                </div>
              </button>
              <button onClick={() => onToggleSave(e.k)} aria-label="Remove bookmark" style={{
                width: '32px', height: '32px', borderRadius: '8px', border: 'none', cursor: 'pointer',
                background: 'rgba(239,68,68,0.1)', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── SLCM Chapters & Data Tables Reader ──────────────────── */
const SEC_COLORS = { A: '#64748b', B: '#0891b2', C: '#8b5cf6', D: '#ea580c', E: '#059669', X: '#475569' };

function SlcmTable({ id, theme }) {
  const t = tables[id];
  const dark = theme.isDark;
  if (!t) {
    return (
      <div style={{ padding: '10px 14px', borderRadius: '10px', fontSize: '12px', color: theme.textMuted, background: theme.listItemBg, border: `1px dashed ${theme.cardBorder}`, margin: '8px 0' }}>
        Table <b>{id}</b> not found.
      </div>
    );
  }
  const cellBorder = dark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(6,182,212,0.2)';

  // Group flat SLCM cells [{r, c, rs, cs, t}] into rows
  const rowMap = new Map();
  (t.cells || []).forEach(cell => {
    if (!rowMap.has(cell.r)) rowMap.set(cell.r, []);
    rowMap.get(cell.r).push(cell);
  });
  const sortedRows = [...rowMap.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([r, cells]) => ({ r, cells: cells.sort((a, b) => a.c - b.c) }));

  const nh = typeof t.nh === 'number' ? t.nh : 1;
  const headRows = sortedRows.filter(row => row.r < nh);
  const bodyRows = sortedRows.filter(row => row.r >= nh);

  return (
    <div style={{ margin: '10px 0 18px' }}>
      {t.title && !t.cont && (
        <div style={{ fontSize: '13px', fontWeight: 700, color: theme.textPrimary, marginBottom: '6px' }}>
          {t.num ? `Table ${t.num}: ` : ''}{t.title}
        </div>
      )}
      <div className="slcm-tw" style={{ border: cellBorder, background: dark ? 'rgba(10,16,32,0.82)' : '#ffffff' }}>
        <table className="slcm-gt">
          {headRows.length > 0 && (
            <thead>
              {headRows.map(row => (
                <tr key={row.r}>
                  {row.cells.map((c, j) => (
                    <th
                      key={j}
                      rowSpan={c.rs > 1 ? c.rs : undefined}
                      colSpan={c.cs > 1 ? c.cs : undefined}
                      style={{ border: cellBorder, background: theme.accentBg, color: theme.textPrimary }}
                    >
                      {c.t}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
          )}
          <tbody>
            {bodyRows.map(row => (
              <tr key={row.r}>
                {row.cells.map((c, j) => (
                  <td
                    key={j}
                    rowSpan={c.rs > 1 ? c.rs : undefined}
                    colSpan={c.cs > 1 ? c.cs : undefined}
                    style={{ border: cellBorder, color: theme.textSecondary }}
                  >
                    {c.t}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: theme.textMuted, marginTop: '4px', padding: '0 2px' }}>
        <span>{t.cont ? 'Continued from previous page' : ''}</span>
        {t.page && <span>SLCM 2024 · p.{t.page}</span>}
      </div>
    </div>
  );
}

export function ChaptersListPage({ onSelectChapter, theme }) {
  const secs = [...new Set(chapters.map(c => c.sec))];
  return (
    <div className="animate-fade-in" style={{ maxWidth: '760px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div>
        <h1 style={{ fontSize: '20px', fontWeight: 900, color: theme.textPrimary, margin: 0 }}>Guideline Chapters</h1>
        <p style={{ fontSize: '12px', color: theme.textMuted, marginTop: '3px' }}>SLCM National Guidelines 2024 · {chapters.length} chapters indexed</p>
      </div>
      {secs.map(s => (
        <div key={s}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ padding: '2px 8px', borderRadius: '6px', fontSize: '10px', fontWeight: 800, background: `${SEC_COLORS[s] || '#0891b2'}22`, color: SEC_COLORS[s] || '#0891b2' }}>SECTION {s}</span>
            <h2 style={{ fontSize: '14px', fontWeight: 800, color: theme.textPrimary, margin: 0 }}>{SECTIONS[s] || ''}</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
            {chapters.filter(c => c.sec === s).map(c => (
              <button key={c.n} onClick={() => onSelectChapter(String(c.n))} style={{
                ...card(theme), width: '100%', padding: '12px 14px', display: 'flex', alignItems: 'center', gap: '12px',
                cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s',
              }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = theme.cardHoverBorder; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = theme.cardBorder; e.currentTarget.style.transform = ''; }}>
                <span style={{ width: '32px', height: '32px', borderRadius: '9px', background: SEC_COLORS[s] || '#0891b2', color: '#fff', fontWeight: 800, fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{c.n}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: theme.textPrimary }}>{c.title}</div>
                  <div style={{ fontSize: '11px', color: theme.textMuted }}>pp. {c.p0}–{c.p1}</div>
                </div>
                <ChevronRight size={15} style={{ color: theme.textMuted }} />
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ChapterDetailView({ chapterN, saved, onToggleSave, onShare, theme }) {
  const c = chapterByN[String(chapterN)];
  if (!c) return <div style={{ textAlign: 'center', padding: '48px', color: theme.textMuted }}>Chapter not found.</div>;
  const key = `ch:${c.n}`;
  const isSaved = saved.includes(key);

  const blocks = [];
  let bullets = [];
  const flush = () => {
    if (bullets.length) {
      blocks.push(<ul key={'u' + blocks.length} style={{ paddingLeft: '20px', margin: '0 0 12px', color: theme.textSecondary, fontSize: '13.5px', lineHeight: 1.65 }}>{bullets}</ul>);
      bullets = [];
    }
  };
  (c.blocks || []).forEach((b, i) => {
    if (b.k === 'li') { bullets.push(<li key={i} style={{ marginBottom: '4px' }}>{b.t}</li>); return; }
    flush();
    if (b.k === 'p') blocks.push(<p key={i} style={{ fontSize: '13.5px', color: theme.textSecondary, lineHeight: 1.7, marginBottom: '10px' }}>{b.t}</p>);
    else if (b.k === 'h') blocks.push(<h3 key={i} style={{ fontSize: '14.5px', fontWeight: 800, color: theme.accent, margin: '16px 0 8px' }}>{b.n} {b.t}</h3>);
    else if (b.k === 'cap') blocks.push(<div key={i} style={{ fontSize: '13px', fontWeight: 700, color: theme.textPrimary, margin: '14px 0 6px' }}>Table {b.num}: {b.t}</div>);
    else if (b.k === 'table') blocks.push(<SlcmTable key={i} id={b.id} theme={theme} />);
    else if (b.k === 'refs') blocks.push(
      <details key={i} style={{ marginTop: '14px', padding: '10px 14px', borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, background: theme.listItemBg }}>
        <summary style={{ cursor: 'pointer', fontSize: '12.5px', fontWeight: 700, color: theme.textMuted }}>References ({b.items.length})</summary>
        <ol style={{ paddingLeft: '20px', marginTop: '8px', fontSize: '11.5px', color: theme.textMuted, lineHeight: 1.6 }}>
          {b.items.map((r, j) => <li key={j}>{r}</li>)}
        </ol>
      </details>
    );
  });
  flush();

  return (
    <div className="animate-slide-in-right" style={{ maxWidth: '780px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ ...card(theme), padding: '20px' }}>
        <div style={{ fontSize: '11px', fontWeight: 800, color: theme.accent, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>
          Section {c.sec} · Chapter {c.n} · pp. {c.p0}–{c.p1}
        </div>
        <h1 style={{ fontSize: '20px', fontWeight: 900, color: theme.textPrimary, margin: '0 0 12px', lineHeight: 1.25 }}>{c.title}</h1>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button onClick={() => onToggleSave(key)} style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 12px', borderRadius: '10px',
            fontSize: '12px', fontWeight: 700, cursor: 'pointer',
            background: isSaved ? 'rgba(251,191,36,0.16)' : theme.accentBg,
            border: `1px solid ${isSaved ? 'rgba(251,191,36,0.4)' : theme.accentBorder}`,
            color: isSaved ? '#fbbf24' : theme.accent,
          }}>
            <Bookmark size={14} fill={isSaved ? '#fbbf24' : 'none'} /> {isSaved ? 'Bookmarked' : 'Bookmark'}
          </button>
          <button onClick={() => onShare(`SLCM Ch. ${c.n}: ${c.title}`, '')} style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 12px', borderRadius: '10px',
            fontSize: '12px', fontWeight: 700, cursor: 'pointer',
            background: theme.listItemBg, border: `1px solid ${theme.cardBorder}`, color: theme.textSecondary,
          }}>
            <Share2 size={14} /> Share
          </button>
        </div>
      </div>

      <div style={{ ...card(theme), padding: '20px' }}>
        {blocks.length > 0 ? blocks : (
          <p style={{ fontSize: '13px', color: theme.textMuted, margin: 0 }}>
            Full chapter text and tables will appear here once the complete SLCM JSON is added to <code>src/data/slcm.json</code>.
          </p>
        )}
      </div>
    </div>
  );
}
