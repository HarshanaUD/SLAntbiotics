import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Search, Activity, Heart, Wind, ArrowRight,
  ShieldAlert, Pill, Microscope, Home, BookOpen,
  ChevronRight, AlertTriangle, Droplets,
  Baby, X, Menu, FlaskConical, Brain, Ear,
  Eye, Bone, Shield, Zap, Thermometer, Sun, Moon,
  Bookmark, Compass, Share2, Settings,
  FileText, PersonStanding, ArrowDownAZ, LayoutGrid,
} from 'lucide-react';
import data from './data.json';
import { awareData, awareNotRecommended, awareGroupById } from './lib/aware.js';
import { chapters, isRedLight, usedIn, diseaseById, sysMeta, findSlcmDrug, renalNoAdj, abbreviations } from './lib/store.js';
import { darkTheme, lightTheme, card, iconBtnStyle, AwareBadge, Hl } from './lib/theme.jsx';
import VisualGuidesModal from './components/VisualGuides.jsx';
import { BookmarksPage, ChaptersListPage, ChapterDetailView } from './components/ToolsViews.jsx';
import { Toast, DisplaySettingsModal, ShareModal } from './components/Modals.jsx';

/* ── System definitions ─────────────────────────────────── */
const systems = [
  { id: 'Respiratory Tract Infections',      icon: Wind,         grad: 'from-sky-500 to-blue-600',      glow: 'rgba(14,165,233,0.3)'   },
  { id: 'Ear, Nose and Throat Infections',   icon: Ear,          grad: 'from-amber-500 to-orange-600',  glow: 'rgba(245,158,11,0.3)'   },
  { id: 'Eye Infections',                    icon: Eye,          grad: 'from-teal-500 to-cyan-600',     glow: 'rgba(20,184,166,0.3)'   },
  { id: 'Central Nervous System Infections', icon: Brain,        grad: 'from-indigo-500 to-blue-700',   glow: 'rgba(99,102,241,0.3)'   },
  { id: 'Bacterial Endocarditis',            icon: Heart,        grad: 'from-rose-500 to-pink-600',     glow: 'rgba(244,63,94,0.3)'    },
  { id: 'Bone and Joint Infections',         icon: Bone,         grad: 'from-orange-500 to-red-600',    glow: 'rgba(249,115,22,0.3)'   },
  { id: 'Intra-abdominal Infection',         icon: FlaskConical, grad: 'from-emerald-500 to-teal-600',  glow: 'rgba(16,185,129,0.3)'   },
  { id: 'Diarrhoea',                         icon: Droplets,     grad: 'from-cyan-500 to-blue-500',     glow: 'rgba(6,182,212,0.3)'    },
  { id: 'Urinary Tract Infections (UTI)',    icon: Zap,          grad: 'from-violet-500 to-purple-600', glow: 'rgba(139,92,246,0.3)'   },
  { id: 'Skin and Soft Tissue Infections',   icon: Activity,     grad: 'from-pink-500 to-rose-600',     glow: 'rgba(236,72,153,0.3)'   },
  { id: 'Sepsis/ Septic Shock',              icon: Thermometer,  grad: 'from-red-600 to-orange-700',    glow: 'rgba(220,38,38,0.3)'    },
  { id: 'Prophylaxis: Surgical',             icon: Shield,       grad: 'from-slate-500 to-slate-700',   glow: 'rgba(100,116,139,0.3)'  },
];

/* ── Tab definitions ────────────────────────────────────── */
const TABS = [
  { id: 'home',      label: 'Home',          icon: Home       },
  { id: 'guides',    label: 'Visual Guides', icon: Compass    },
  { id: 'disease',   label: 'Diseases',      icon: Microscope },
  { id: 'drugs',     label: 'Drugs',         icon: Pill       },
  { id: 'chapters',  label: 'Chapters',      icon: FileText   },
  { id: 'bookmarks', label: 'Bookmarks',     icon: Bookmark   },
  { id: 'guide',     label: 'Reference',     icon: BookOpen   },
];

const MOBILE_TABS = [
  { id: 'home',      label: 'Home',     icon: Home       },
  { id: 'guides',    label: 'Guides',   icon: Compass    },
  { id: 'disease',   label: 'Diseases', icon: Microscope },
  { id: 'drugs',     label: 'Drugs',    icon: Pill       },
  { id: 'bookmarks', label: 'Saved',    icon: Bookmark   },
];

function useLocal(key, init) {
  const [v, setV] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : init; } catch { return init; }
  });
  const set = useCallback((x) => setV(prev => {
    const n = typeof x === 'function' ? x(prev) : x;
    try { localStorage.setItem(key, JSON.stringify(n)); } catch { /* ignore */ }
    return n;
  }), [key]);
  return [v, set];
}

/* ── Main App ───────────────────────────────────────────── */
export default function App() {
  const [searchTerm,      setSearchTerm]      = useState('');
  const [selectedDisease, setSelectedDisease] = useState(null);
  const [selectedDrug,    setSelectedDrug]    = useState(null);
  const [selectedChapter, setSelectedChapter] = useState(null);
  const [activeTab,       setActiveTab]       = useState('home');
  const [guidesModal,     setGuidesModal]     = useState(null); // null | 'body' | 'az' | 'hub'
  const [guideSel,        setGuideSel]        = useState(null);
  const [guideAzMode,     setGuideAzMode]     = useState('drugs');
  const [returnToGuide,   setReturnToGuide]   = useState(null);
  const [sidebarOpen,     setSidebarOpen]     = useState(false);
  const [themePref,       setThemePref]       = useLocal('abx.themePref', 'light');
  const [sysDark,         setSysDark]         = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const [textSize,        setTextSize]        = useLocal('abx.textSize', 16);
  const [saved,           setSaved]           = useLocal('abx.saved', []);
  const [awareOpen,       setAwareOpen]       = useState(null);
  const [infoModal,       setInfoModal]       = useState(null); // 'disclaimer' | 'privacy' | 'about'
  const [displayOpen,     setDisplayOpen]     = useState(false);
  const [shareData,       setShareData]       = useState(null);
  const [toastMsg,        setToastMsg]        = useState('');
  const [systemFilter,    setSystemFilter]    = useState(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSysDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const darkMode = themePref === 'auto' ? sysDark : themePref === 'dark';
  const toggleDarkMode = () => setThemePref(darkMode ? 'light' : 'dark');

  useEffect(() => {
    document.documentElement.style.fontSize = `${textSize}px`;
  }, [textSize]);

  const toast = useCallback((m) => {
    setToastMsg(m);
    setTimeout(() => setToastMsg(''), 2000);
  }, []);

  const toggleSave = useCallback((key) => {
    setSaved(s => {
      const exists = s.includes(key);
      toast(exists ? 'Removed from bookmarks' : 'Added to bookmarks');
      return exists ? s.filter(x => x !== key) : [...s, key];
    });
  }, [setSaved, toast]);

  const openShare = useCallback((title, text) => {
    setShareData({ title, text, url: window.location.href });
  }, []);

  const diseasesList = useMemo(() =>
    Object.entries(data.diseases).map(([id, val]) => ({ id, ...val })), []);
  const drugsList = useMemo(() =>
    Object.entries(data.antibiotics).map(([id, val]) => ({
      id, ...val, aware: val.aware_category || val.aware || awareGroupById[id] || null,
    })), []);

  const searchResults = useMemo(() => {
    if (!searchTerm.trim()) return { diseases: [], drugs: [], chapters: [] };
    const lower = searchTerm.toLowerCase();
    return {
      diseases: diseasesList.filter(d =>
        d.name.toLowerCase().includes(lower) || d.system?.toLowerCase().includes(lower)),
      drugs: drugsList.filter(d => d.name.toLowerCase().includes(lower)),
      chapters: chapters.filter(c =>
        c.title.toLowerCase().includes(lower) || (c.blocks || []).some(b => (b.t || '').toLowerCase().includes(lower))),
    };
  }, [searchTerm, diseasesList, drugsList]);

  const hasSearch = searchTerm.trim().length > 0;

  const openDisease = (id) => { setSelectedDisease(id); setSelectedDrug(null); setSelectedChapter(null); };
  const openDrug    = (id) => { setSelectedDrug(id); };
  const openChapter = (n)  => { setSelectedChapter(String(n)); setSelectedDisease(null); setSelectedDrug(null); };
  const openGuides  = (section = 'body') => {
    setSidebarOpen(false);
    setGuideSel(null);
    setReturnToGuide(null);
    setGuidesModal(section || 'body');
  };
  const closeGuides = () => {
    setGuidesModal(null);
    setGuideSel(null);
    setReturnToGuide(null);
  };
  const pickDiseaseFromGuide = (id) => {
    setReturnToGuide(guidesModal);
    setGuidesModal(null);
    openDisease(id);
  };
  const pickDrugFromGuide = (id) => {
    setReturnToGuide(guidesModal);
    setGuidesModal(null);
    setSelectedDisease(null);
    setSelectedChapter(null);
    setSelectedDrug(id);
  };
  const goBack = () => {
    if (selectedDrug && selectedDisease) {
      setSelectedDrug(null);
    } else if (selectedDrug) {
      setSelectedDrug(null);
      if (returnToGuide) { setGuidesModal(returnToGuide); setReturnToGuide(null); }
    } else if (selectedDisease) {
      setSelectedDisease(null);
      if (returnToGuide) { setGuidesModal(returnToGuide); setReturnToGuide(null); }
    } else if (selectedChapter) {
      setSelectedChapter(null);
    }
  };
  const goHome = () => {
    setSelectedDisease(null);
    setSelectedDrug(null);
    setSelectedChapter(null);
    setSearchTerm('');
    setActiveTab('home');
    setSystemFilter(null);
    setReturnToGuide(null);
    setGuideSel(null);
  };
  const selectTab = (tabId) => {
    if (tabId === 'guides') {
      openGuides('body');
      return;
    }
    setActiveTab(tabId);
    setSelectedDisease(null);
    setSelectedDrug(null);
    setSelectedChapter(null);
    setSearchTerm('');
    setSidebarOpen(false);
    setSystemFilter(null);
    setReturnToGuide(null);
    setGuideSel(null);
  };
  const handleSystemClick = (sysId) => {
    setSystemFilter(sysId);
    setActiveTab('disease');
    setSelectedDisease(null);
    setSelectedDrug(null);
    setSelectedChapter(null);
    setSearchTerm('');
  };

  const pageTitle = selectedDrug
    ? (data.antibiotics[selectedDrug]?.name || 'Drug')
    : selectedDisease
      ? (data.diseases[selectedDisease]?.name || 'Disease')
      : selectedChapter
        ? `Chapter ${selectedChapter}`
        : hasSearch
          ? 'Search Results'
          : (TABS.find(t => t.id === activeTab)?.label || 'Antibiogram');

  const showBackBtn = Boolean(selectedDisease || selectedDrug || selectedChapter);
  const theme = darkMode ? darkTheme : lightTheme;

  const renderSidebarItem = (tab) => {
    const Icon = tab.icon;
    const isActive = tab.id === 'guides'
      ? Boolean(guidesModal)
      : (activeTab === tab.id && !showBackBtn && !hasSearch);
    return (
      <button
        key={tab.id}
        onClick={() => selectTab(tab.id)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: '12px',
          padding: '9px 14px', borderRadius: '12px', border: '1px solid transparent',
          transition: 'all 0.2s', textAlign: 'left', cursor: 'pointer',
          background: isActive ? theme.navActiveBg : 'transparent',
          borderColor: isActive ? theme.navActiveBorder : 'transparent',
          color: isActive ? theme.navActiveText : theme.textMuted,
          boxShadow: isActive ? theme.navActiveGlow : 'none',
        }}
      >
        <Icon size={17} style={{ color: isActive ? theme.accent : 'inherit' }} />
        <span style={{ fontSize: '13.5px', fontWeight: 500, flex: 1 }}>{tab.label}</span>
        {tab.id === 'bookmarks' && saved.length > 0 && (
          <span style={{
            padding: '1px 7px', borderRadius: '999px', fontSize: '10.5px', fontWeight: 800,
            background: theme.accentBg, color: theme.accent,
          }}>{saved.length}</span>
        )}
      </button>
    );
  };

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', background: theme.pageBg, color: theme.textPrimary, fontFamily: "'Inter', system-ui, sans-serif", position: 'relative' }}>

      {/* Animated liquid background (light mode) */}
      {!darkMode && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(160deg, #ffffff 60%, #e0f7fa 100%)' }} />
          <div style={{
            position: 'absolute', top: '-120px', left: '-100px', width: '520px', height: '520px',
            background: 'radial-gradient(circle at 40% 40%, rgba(6,182,212,0.38) 0%, rgba(14,165,233,0.18) 40%, transparent 70%)',
            borderRadius: '50%', animation: 'liquidBlob1 8s ease-in-out infinite', filter: 'blur(2px)',
          }} />
          <div style={{
            position: 'absolute', top: '80px', left: '-60px', width: '300px', height: '300px',
            background: 'radial-gradient(circle, rgba(6,182,212,0.22) 0%, transparent 70%)',
            borderRadius: '50%', animation: 'liquidBlob2 11s ease-in-out infinite 2s', filter: 'blur(1px)',
          }} />
          <div style={{
            position: 'absolute', top: '-40px', left: '-40px', width: '380px', height: '380px',
            border: '2px solid rgba(6,182,212,0.12)', borderRadius: '50%', animation: 'liquidRipple 6s ease-in-out infinite',
          }} />
          <style>{`
            @keyframes liquidBlob1 {
              0%,100% { transform: translate(0,0) scale(1); }
              33%      { transform: translate(30px,40px) scale(1.08); }
              66%      { transform: translate(-20px,20px) scale(0.96); }
            }
            @keyframes liquidBlob2 {
              0%,100% { transform: translate(0,0) scale(1) rotate(0deg); }
              50%      { transform: translate(20px,-30px) scale(1.1) rotate(15deg); }
            }
            @keyframes liquidRipple {
              0%,100% { transform: scale(1); opacity: 0.6; }
              50%      { transform: scale(1.15); opacity: 0.2; }
            }
          `}</style>
        </div>
      )}

      {/* Dark background orbs */}
      {darkMode && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #0a0f1e 0%, #0f172a 50%, #0d1b2a 100%)' }} />
          <div style={{ position: 'absolute', top: '-80px', right: '-80px', width: '400px', height: '400px', background: 'radial-gradient(circle, rgba(6,182,212,0.08) 0%, transparent 70%)', borderRadius: '50%' }} />
          <div style={{ position: 'absolute', bottom: '-100px', left: '20%', width: '300px', height: '300px', background: 'radial-gradient(circle, rgba(139,92,246,0.06) 0%, transparent 70%)', borderRadius: '50%' }} />
        </div>
      )}

      {/* ── AWaRe Popup Modal ──────────────────────────────── */}
      {awareOpen && (() => {
        const isOverview = awareOpen === 'overview';
        const g = awareData[awareOpen];
        const txt = darkMode ? '#e2e8f0' : '#0f172a';
        const sub = darkMode ? '#94a3b8' : '#475569';
        const goDrug = (id) => { setAwareOpen(null); setActiveTab('drugs'); openDrug(id); };
        const close = () => setAwareOpen(null);
        return (
          <div style={{
            position: 'fixed', inset: 0, zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '16px', background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(6px)',
          }} onClick={close}>
            <div onClick={e => e.stopPropagation()} style={{
              width: '100%', maxWidth: '480px', maxHeight: '82vh', borderRadius: '20px', overflow: 'hidden',
              background: darkMode ? 'rgba(13,20,36,0.98)' : '#ffffff',
              border: `1px solid ${isOverview ? 'rgba(6,182,212,0.3)' : g.border}`,
              boxShadow: '0 24px 64px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column',
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 22px 14px',
                borderBottom: darkMode ? '1px solid rgba(255,255,255,0.07)' : '1px solid rgba(6,182,212,0.15)',
                background: isOverview ? 'transparent' : g.bg,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: isOverview ? 'linear-gradient(135deg, #0891b2, #6366f1)' : g.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ShieldAlert size={17} color="white" />
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: isOverview ? txt : g.color }}>
                      {isOverview ? 'WHO AWaRe Classification' : `${awareOpen} Group`}
                    </h2>
                    <p style={{ margin: 0, fontSize: '11px', color: sub, fontWeight: 500 }}>
                      {isOverview ? 'Antibiotic stewardship framework' : `${g.drugs.length} antibiotics in this app`}
                    </p>
                  </div>
                </div>
                <button onClick={close} style={{ width: '32px', height: '32px', borderRadius: '8px', border: 'none', background: darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: sub }}>
                  <X size={16} />
                </button>
              </div>
              <div style={{ overflowY: 'auto', padding: '18px 22px 22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {isOverview ? (
                  <>
                    <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.65, color: sub }}>
                      The WHO AWaRe framework sorts antibiotics into three stewardship groups — <b style={{ color: '#34d399' }}>Access</b>, <b style={{ color: '#fbbf24' }}>Watch</b> and <b style={{ color: '#f87171' }}>Reserve</b> — to promote appropriate use and slow antimicrobial resistance.
                    </p>
                    {Object.entries(awareData).map(([cat, info]) => (
                      <button key={cat} onClick={() => setAwareOpen(cat)} style={{ textAlign: 'left', cursor: 'pointer', padding: '10px 14px', borderRadius: '12px', background: info.bg, border: `1px solid ${info.border}`, display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: info.color, flexShrink: 0 }} />
                        <span style={{ fontSize: '12px', color: sub, flex: 1 }}><b style={{ color: info.color }}>{cat}</b> — {info.desc}</span>
                        <ChevronRight size={14} style={{ color: info.color }} />
                      </button>
                    ))}
                    <p style={{ margin: 0, fontSize: '11px', color: sub, lineHeight: 1.6 }}>{awareNotRecommended}</p>
                    <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>Tap a group above, or a group badge on the home page, to see its antibiotics.</p>
                  </>
                ) : (
                  <>
                    <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.6, color: sub }}>{g.definition}</p>
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '11px', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: g.color }}>Antibiotics in the {awareOpen} group</p>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        {g.classes.map(([cls, abx]) => (
                          <div key={cls} style={{ padding: '9px 0', borderTop: `1px dashed ${g.border}` }}>
                            <div style={{ fontSize: '11px', fontWeight: 800, color: g.color, marginBottom: '6px' }}>{cls}</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                              {abx.split(', ').map(name => {
                                const key = name.replace(/\s*\(.*\)/, '').trim().toLowerCase();
                                const match = g.drugs.find(d => d.name.toLowerCase().startsWith(key));
                                return match ? (
                                  <button key={name} onClick={() => goDrug(match.id)} title="Open drug profile" style={{ padding: '5px 11px', borderRadius: '20px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', background: g.bg, border: `1px solid ${g.color}`, color: g.color, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    {name} <ChevronRight size={11} />
                                  </button>
                                ) : (
                                  <span key={name} style={{ padding: '5px 11px', borderRadius: '20px', fontSize: '12px', fontWeight: 500, color: sub, border: `1px dashed ${g.border}` }}>{name}</span>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                      <p style={{ margin: '8px 0 0', fontSize: '10.5px', color: darkMode ? '#64748b' : '#94a3b8' }}>Highlighted drugs have a profile in this app — tap to open. Dashed ones are WHO-listed only.</p>
                    </div>
                    <p style={{ margin: 0, fontSize: '10.5px', color: darkMode ? '#64748b' : '#94a3b8' }}>Source: WHO AWaRe Classification 2021.</p>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Desktop Sidebar ──────────────────────────────── */}
      <aside style={{
        display: 'none', position: 'sticky', top: 0, height: '100vh',
        width: '264px', flexShrink: 0, flexDirection: 'column',
        background: darkMode ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.88)',
        backdropFilter: 'blur(24px)',
        borderRight: darkMode ? '1px solid rgba(255,255,255,0.07)' : '1px solid rgba(6,182,212,0.18)',
        zIndex: 10,
      }} className="lg-sidebar">
        <div style={{ padding: '20px 20px 14px', borderBottom: darkMode ? '1px solid rgba(255,255,255,0.07)' : '1px solid rgba(6,182,212,0.15)' }}>
          <button onClick={goHome} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'none', border: 'none', cursor: 'pointer', padding: 0, width: '100%' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '12px', background: 'linear-gradient(135deg, #0891b2, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 20px rgba(6,182,212,0.4)', flexShrink: 0 }}>
              <Microscope size={18} color="white" />
            </div>
            <div style={{ textAlign: 'left' }}>
              <p style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: darkMode ? '#ffffff' : '#0f172a', lineHeight: 1 }}>Antibiogram</p>
              <p style={{ margin: '3px 0 0', fontSize: '10px', color: '#06b6d4', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>SLCM 2024</p>
            </div>
          </button>
        </div>

        <div style={{ padding: '12px 14px 8px' }}>
          <div style={{ position: 'relative' }}>
            <Search style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} size={14} />
            <input
              type="text"
              placeholder="Search diseases, drugs, chapters…"
              style={{
                width: '100%', padding: '9px 30px 9px 32px', borderRadius: '12px', fontSize: '12.5px',
                background: darkMode ? 'rgba(18,27,48,0.9)' : 'rgba(6,182,212,0.07)',
                border: darkMode ? '1.5px solid rgba(255,255,255,0.08)' : '1.5px solid rgba(6,182,212,0.25)',
                color: darkMode ? '#e2e8f0' : '#0f172a', outline: 'none', boxSizing: 'border-box',
              }}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} style={{ position: 'absolute', right: '9px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        <nav style={{ flex: 1, overflowY: 'auto', padding: '4px 10px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {TABS.map(renderSidebarItem)}
        </nav>

        <div style={{ padding: '12px 14px', borderTop: darkMode ? '1px solid rgba(255,255,255,0.07)' : '1px solid rgba(6,182,212,0.15)', display: 'flex', flexDirection: 'column', gap: '9px' }}>
          <ThemeToggle dark={darkMode} onToggle={toggleDarkMode} />
          <div style={{ padding: '10px 12px', borderRadius: '12px', background: darkMode ? 'rgba(18,27,48,0.7)' : 'rgba(6,182,212,0.07)', border: darkMode ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(6,182,212,0.15)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#34d399', display: 'inline-block', animation: 'pulseDot 2.5s ease-in-out infinite' }} />
              <p style={{ margin: 0, fontSize: '11px', fontWeight: 700, color: '#34d399' }}>Offline Ready</p>
            </div>
            <p style={{ margin: 0, fontSize: '10px', color: darkMode ? '#475569' : '#64748b', lineHeight: 1.45 }}>Sri Lanka College of Microbiologists — National Guidelines 2nd Ed.</p>
          </div>
          <SidebarFooter onInfo={setInfoModal} dark={darkMode} />
        </div>
      </aside>

      {/* ── Mobile Sidebar Overlay ───────────────────────── */}
      {sidebarOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex' }} className="lg-hidden">
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }} onClick={() => setSidebarOpen(false)} />
          <div style={{ position: 'relative', width: '280px', height: '100%', display: 'flex', flexDirection: 'column', background: darkMode ? 'rgba(10,15,30,0.98)' : 'rgba(255,255,255,0.98)', borderRight: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(6,182,212,0.2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px', borderBottom: darkMode ? '1px solid rgba(255,255,255,0.07)' : '1px solid rgba(6,182,212,0.12)' }}>
              <button onClick={() => { goHome(); setSidebarOpen(false); }} style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'none', border: 'none', cursor: 'pointer' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'linear-gradient(135deg, #0891b2, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Microscope size={15} color="white" />
                </div>
                <span style={{ fontWeight: 800, color: darkMode ? '#ffffff' : '#0f172a', fontSize: '15px' }}>Antibiogram</span>
              </button>
              <button onClick={() => setSidebarOpen(false)} style={{ width: '32px', height: '32px', border: 'none', borderRadius: '8px', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: darkMode ? '#94a3b8' : '#64748b' }}>
                <X size={18} />
              </button>
            </div>
            <nav style={{ flex: 1, overflowY: 'auto', padding: '10px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {TABS.map(renderSidebarItem)}
            </nav>
            <div style={{ padding: '14px', borderTop: darkMode ? '1px solid rgba(255,255,255,0.07)' : '1px solid rgba(6,182,212,0.12)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <ThemeToggle dark={darkMode} onToggle={toggleDarkMode} />
              <SidebarFooter onInfo={(k) => { setSidebarOpen(false); setInfoModal(k); }} dark={darkMode} />
            </div>
          </div>
        </div>
      )}

      {/* ── Main Panel ──────────────────────────────────── */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: '100dvh', overflow: 'hidden', position: 'relative', zIndex: 1 }}>

        {/* Top Bar */}
        <header style={{
          position: 'sticky', top: 0, zIndex: 30,
          background: darkMode ? 'rgba(10,16,30,0.85)' : 'rgba(255,255,255,0.88)',
          backdropFilter: 'blur(20px)',
          borderBottom: darkMode ? '1px solid rgba(255,255,255,0.07)' : '1px solid rgba(6,182,212,0.2)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 16px' }} className="header-inner">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }} className="mobile-only">
              {showBackBtn ? (
                <button onClick={goBack} style={iconBtnStyle(darkMode)} aria-label="Back">
                  <ArrowRight size={18} style={{ transform: 'rotate(180deg)' }} />
                </button>
              ) : (
                <button onClick={() => setSidebarOpen(true)} style={iconBtnStyle(darkMode)} aria-label="Menu">
                  <Menu size={18} />
                </button>
              )}
            </div>

            {showBackBtn && (
              <button onClick={goBack} style={{ ...iconBtnStyle(darkMode), display: 'none' }} className="desktop-back" aria-label="Back">
                <ArrowRight size={18} style={{ transform: 'rotate(180deg)' }} />
              </button>
            )}

            <div style={{ flex: 1, minWidth: 0 }}>
              <h1 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: darkMode ? '#ffffff' : '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pageTitle}</h1>
              {selectedDisease && !selectedDrug && (
                <p style={{ margin: '1px 0 0', fontSize: '11px', color: darkMode ? '#64748b' : '#64748b' }}>{data.diseases[selectedDisease]?.system}</p>
              )}
            </div>

            {/* Share + Display Settings */}
            <button onClick={() => openShare('Antibiogram · SLCM 2024', 'Sri Lankan National Antimicrobial Guidelines')} style={iconBtnStyle(darkMode)} title="Share" aria-label="Share">
              <Share2 size={16} />
            </button>
            <button onClick={() => setDisplayOpen(true)} style={iconBtnStyle(darkMode)} title="Display settings" aria-label="Display settings">
              <Settings size={16} />
            </button>

            <div className="desktop-only">
              <ThemeToggle dark={darkMode} onToggle={toggleDarkMode} compact />
            </div>

            <button onClick={goHome} style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'linear-gradient(135deg, #0891b2, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer', flexShrink: 0, boxShadow: '0 0 14px rgba(6,182,212,0.35)' }} className="mobile-logo" aria-label="Home">
              <Microscope size={15} color="white" />
            </button>
          </div>

          {/* Mobile Search Bar */}
          {!showBackBtn && (
            <div style={{ padding: '0 14px 12px' }} className="mobile-only">
              <div style={{ position: 'relative' }}>
                <Search style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} size={14} />
                <input
                  type="text"
                  placeholder="Search diseases, drugs, chapters…"
                  style={{
                    width: '100%', padding: '9px 32px 9px 32px', borderRadius: '12px', fontSize: '13px', boxSizing: 'border-box',
                    background: darkMode ? 'rgba(18,27,48,0.9)' : 'rgba(6,182,212,0.07)',
                    border: darkMode ? '1.5px solid rgba(255,255,255,0.08)' : '1.5px solid rgba(6,182,212,0.25)',
                    color: darkMode ? '#e2e8f0' : '#0f172a', outline: 'none',
                  }}
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button onClick={() => setSearchTerm('')} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>
          )}
        </header>

        {/* Page Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 16px 96px', background: 'transparent' }} className="main-scroll">
          {selectedDrug ? (
            <DrugMonograph
              key={selectedDrug}
              drugId={selectedDrug}
              onSelectDisease={openDisease}
              saved={saved}
              onToggleSave={toggleSave}
              onShare={openShare}
              theme={theme}
            />
          ) : selectedDisease ? (
            <DiseaseView
              key={selectedDisease}
              diseaseId={selectedDisease}
              onSelectDrug={openDrug}
              onSystemClick={handleSystemClick}
              saved={saved}
              onToggleSave={toggleSave}
              onShare={openShare}
              theme={theme}
            />
          ) : selectedChapter ? (
            <ChapterDetailView
              key={selectedChapter}
              chapterN={selectedChapter}
              saved={saved}
              onToggleSave={toggleSave}
              onShare={openShare}
              theme={theme}
            />
          ) : hasSearch ? (
            <SearchResults
              key={searchTerm}
              q={searchTerm.trim()}
              results={searchResults}
              onSelectDisease={openDisease}
              onSelectDrug={openDrug}
              onSelectChapter={openChapter}
              theme={theme}
            />
          ) : activeTab === 'disease' ? (
            <DiseasesPage key={systemFilter || 'all'} onSelectDisease={openDisease} theme={theme} initialFilter={systemFilter} onClearFilter={() => setSystemFilter(null)} />
          ) : activeTab === 'drugs' ? (
            <DrugsPage onSelectDrug={openDrug} theme={theme} />
          ) : activeTab === 'chapters' ? (
            <ChaptersListPage onSelectChapter={openChapter} theme={theme} />
          ) : activeTab === 'bookmarks' ? (
            <BookmarksPage saved={saved} onToggleSave={toggleSave} onSelectDisease={openDisease} onSelectDrug={openDrug} onSelectChapter={openChapter} theme={theme} />
          ) : activeTab === 'guide' ? (
            <ReferencePage onSelectDrug={openDrug} theme={theme} />
          ) : (
            <HomePage
              onSelectDisease={openDisease}
              onSelectDrug={openDrug}
              onTabChange={selectTab}
              onOpenGuides={openGuides}
              onSystemClick={handleSystemClick}
              onAwareOpen={(c) => setAwareOpen(c || 'overview')}
              onInfoOpen={(k) => setInfoModal(k)}
              theme={theme}
            />
          )}
        </div>

        {/* Mobile Bottom Navigation */}
        <nav style={{
          position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 30,
          background: darkMode ? 'rgba(10,16,30,0.95)' : 'rgba(255,255,255,0.95)',
          backdropFilter: 'blur(20px)',
          borderTop: darkMode ? '1px solid rgba(255,255,255,0.07)' : '1px solid rgba(6,182,212,0.2)',
        }} className="mobile-only">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', padding: '8px 6px calc(10px + env(safe-area-inset-bottom, 0px))' }}>
            {MOBILE_TABS.map(tab => {
              const Icon = tab.icon;
              const isActive = tab.id === 'guides'
                ? Boolean(guidesModal)
                : (activeTab === tab.id && !showBackBtn && !hasSearch);
              return (
                <button key={tab.id}
                  onClick={() => selectTab(tab.id)}
                  style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px',
                    padding: '4px 8px', borderRadius: '12px', border: 'none', cursor: 'pointer',
                    background: 'transparent',
                    color: isActive ? '#06b6d4' : (darkMode ? '#64748b' : '#94a3b8'),
                    transition: 'all 0.2s', minWidth: '52px',
                  }}>
                  <div style={{ width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '10px', background: isActive ? (darkMode ? 'rgba(6,182,212,0.15)' : 'rgba(6,182,212,0.12)') : 'transparent', transition: 'all 0.2s' }}>
                    <Icon size={18} />
                  </div>
                  <span style={{ fontSize: '10px', fontWeight: 600 }}>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </main>

      {/* Modals & Toast */}
      <VisualGuidesModal
        activeGuide={guidesModal}
        onChangeGuide={setGuidesModal}
        sel={guideSel}
        setSel={setGuideSel}
        azMode={guideAzMode}
        setAzMode={setGuideAzMode}
        onClose={closeGuides}
        onPickDisease={pickDiseaseFromGuide}
        onPickDrug={pickDrugFromGuide}
        theme={theme}
      />
      {infoModal && <InfoModal type={infoModal} onClose={() => setInfoModal(null)} dark={darkMode} />}
      <DisplaySettingsModal
        open={displayOpen}
        onClose={() => setDisplayOpen(false)}
        themePref={themePref}
        setThemePref={setThemePref}
        textSize={textSize}
        setTextSize={setTextSize}
        dark={darkMode}
      />
      <ShareModal data={shareData} onClose={() => setShareData(null)} toast={toast} dark={darkMode} />
      <Toast msg={toastMsg} />

      <style>{`
        @keyframes pulseDot { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(1.5)} }
        @keyframes fadeIn { from{opacity:0} to{opacity:1} }
        @keyframes slideUp { from{opacity:0;transform:translateY(18px)} to{opacity:1;transform:translateY(0)} }
        @keyframes slideInRight { from{opacity:0;transform:translateX(22px)} to{opacity:1;transform:translateX(0)} }
        .animate-fade-in { animation: fadeIn 0.35s ease-out both; }
        .animate-slide-up { animation: slideUp 0.4s ease-out both; }
        .animate-slide-in-right { animation: slideInRight 0.32s ease-out both; }

        @media (min-width: 1024px) {
          .lg-sidebar { display: flex !important; }
          .mobile-only { display: none !important; }
          .desktop-only { display: flex !important; }
          .desktop-back { display: flex !important; }
          .mobile-logo { display: none !important; }
          .main-scroll { padding: 24px 32px 32px !important; }
          .header-inner { padding: 12px 28px !important; }
        }
        @media (max-width: 1023px) {
          .lg-sidebar { display: none !important; }
          .mobile-only { display: flex !important; }
          .desktop-only { display: none !important; }
          .desktop-back { display: none !important; }
        }
      `}</style>
    </div>
  );
}

/* ── Sidebar Footer ──────────────────────────────────────── */
function SidebarFooter({ onInfo, dark }) {
  const btnStyle = {
    background: 'none', border: 'none', cursor: 'pointer', padding: '4px 8px',
    borderRadius: '6px', fontSize: '10px', fontWeight: 600, transition: 'all 0.18s',
    color: dark ? '#475569' : '#64748b',
  };
  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px', justifyContent: 'center', marginBottom: '6px' }}>
        {[['Disclaimer', 'disclaimer'], ['Privacy', 'privacy'], ['About', 'about']].map(([label, key]) => (
          <button key={key} style={btnStyle}
            onClick={() => onInfo(key)}
            onMouseEnter={e => { e.currentTarget.style.color = '#06b6d4'; e.currentTarget.style.background = dark ? 'rgba(6,182,212,0.08)' : 'rgba(6,182,212,0.1)'; }}
            onMouseLeave={e => { e.currentTarget.style.color = dark ? '#475569' : '#64748b'; e.currentTarget.style.background = 'none'; }}>
            {label}
          </button>
        ))}
      </div>
      <p style={{ textAlign: 'center', fontSize: '10px', color: dark ? '#334155' : '#94a3b8', lineHeight: 1.4 }}>
        Designed by <span style={{ color: dark ? '#475569' : '#64748b', fontWeight: 600 }}>Dr. Harshana Daraniyagala</span>
      </p>
    </div>
  );
}

/* ── Original Info Modal (Disclaimer, Privacy, About) ────── */
const INFO_CONTENT = {
  disclaimer: {
    title: 'Clinical Disclaimer',
    icon: '⚠️',
    color: '#fbbf24',
    border: 'rgba(245,158,11,0.3)',
    bg: 'rgba(245,158,11,0.06)',
    body: "This application was developed as a quick-reference digital tool based entirely on the publicly available 'National Guidelines on Empirical and Prophylactic Use of Antimicrobials - Sri Lanka (Second Edition - 2024)' published by the Sri Lanka College of Microbiologists.\n\nThis app is intended for educational and reference purposes only and does not supersede clinical judgment. The developer assumes no responsibility for clinical decisions made using this application. Always consult the official guidelines and specialized medical professionals when prescribing.\n\nIf you find any discrepancies between this app and the official SLCM guidelines, please refer to the official document and contact the developer.",
  },
  privacy: {
    title: 'Privacy Policy',
    icon: '🔒',
    color: '#34d399',
    border: 'rgba(16,185,129,0.3)',
    bg: 'rgba(16,185,129,0.06)',
    body: 'This application operates entirely offline (as a Progressive Web App) once loaded.\n\nIt does not collect, store, transmit, or process any personal user data, patient data, or analytics. No backend databases track your usage or search history.\n\nAll guideline data is bundled locally within the application for maximum speed and privacy.',
  },
  about: {
    title: 'About & Credits',
    icon: '👨‍⚕️',
    color: '#22d3ee',
    border: 'rgba(6,182,212,0.3)',
    bg: 'rgba(6,182,212,0.06)',
    body: 'This application was created by Dr. Harshana Daraniyagala to facilitate faster, offline access to national clinical guidelines during ward rounds and daily clinical practice. It leverages modern web technologies to ensure immediate access even in areas with poor network coverage.\n\nInspiration & Acknowledgements: Clinical chapter structure, interactive Visual Guides, WHO AWaRe & Red Light stewardship badges, and offline guide features were inspired by and integrated with permission from the "SLCM Antimicrobial Guide 2024 — Sri Lankan National Antibiotic Guidelines" web app (SL-Antibiotic-Guidelines v1.1), based on the Sri Lanka College of Microbiologists National Guidelines (2nd Ed. 2024).',
    extra: {
      name: 'Dr. Harshana Daraniyagala',
      role: 'Medical Doctor | Senior House Officer, Surgery',
      hospital: 'District General Hospital Kegalle',
      linkedin: 'https://www.linkedin.com/in/harshana-daraniyagala-1ba5b466/',
      email: 'HarshanaUD@gmail.com',
    },
  },
};

function InfoModal({ type, onClose, dark }) {
  const info = INFO_CONTENT[type];
  if (!info) return null;
  const paragraphs = info.body.split('\n\n');
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 300,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px',
      background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)',
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        width: '100%', maxWidth: '500px', maxHeight: '82vh',
        borderRadius: '22px', overflow: 'hidden',
        background: dark ? 'rgba(11,17,35,0.98)' : '#ffffff',
        border: `1px solid ${info.border}`,
        boxShadow: `0 24px 80px rgba(0,0,0,0.55), 0 0 40px ${info.border}`,
        display: 'flex', flexDirection: 'column',
        animation: 'modalIn 0.28s cubic-bezier(0.34,1.56,0.64,1) both',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '18px 22px 14px', borderBottom: `1px solid ${info.border}`, background: info.bg,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '22px', lineHeight: 1 }}>{info.icon}</span>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: dark ? '#f1f5f9' : '#0f172a' }}>{info.title}</h2>
          </div>
          <button onClick={onClose} style={{
            width: '30px', height: '30px', borderRadius: '8px', border: 'none',
            background: dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', color: dark ? '#94a3b8' : '#64748b',
          }}>
            <X size={15} />
          </button>
        </div>
        <div style={{ overflowY: 'auto', padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {paragraphs.map((p, i) => (
            <p key={i} style={{ fontSize: '13px', color: dark ? '#94a3b8' : '#334155', lineHeight: 1.75, margin: 0 }}>{p}</p>
          ))}
          {info.extra && (
            <div style={{ marginTop: '4px', padding: '16px', borderRadius: '14px', background: info.bg, border: `1px solid ${info.border}` }}>
              <p style={{ margin: '0 0 2px', fontSize: '14px', fontWeight: 800, color: info.color }}>{info.extra.name}</p>
              <p style={{ margin: '0 0 1px', fontSize: '12px', color: dark ? '#64748b' : '#475569', fontWeight: 500 }}>{info.extra.role}</p>
              <p style={{ margin: '0 0 14px', fontSize: '12px', color: dark ? '#475569' : '#64748b' }}>{info.extra.hospital}</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <a href={`mailto:${info.extra.email}`} style={{
                  display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 600,
                  color: info.color, textDecoration: 'none', padding: '8px 12px', borderRadius: '9px',
                  background: dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)', border: `1px solid ${info.border}`,
                }}>
                  <span>✉️</span> {info.extra.email}
                </a>
                <a href={info.extra.linkedin} target="_blank" rel="noopener noreferrer" style={{
                  display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 600,
                  color: info.color, textDecoration: 'none', padding: '8px 12px', borderRadius: '9px',
                  background: dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)', border: `1px solid ${info.border}`,
                }}>
                  <span>🔗</span> LinkedIn Profile
                </a>
              </div>
            </div>
          )}
          <div style={{ padding: '12px 14px', borderRadius: '10px', background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)', border: dark ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(0,0,0,0.06)', marginTop: '4px' }}>
            <p style={{ margin: 0, fontSize: '11px', color: dark ? '#334155' : '#94a3b8', lineHeight: 1.6, textAlign: 'center' }}>
              Antibiotic Guidelines LK · v1.2.0<br />
              Based on SLCM National Guidelines 2nd Ed. 2024
            </p>
          </div>
        </div>
      </div>
      <style>{`@keyframes modalIn { from { opacity:0; transform: scale(0.9) translateY(12px); } to { opacity:1; transform: scale(1) translateY(0); } }`}</style>
    </div>
  );
}

function ThemeToggle({ dark, onToggle, compact }) {
  return (
    <button onClick={onToggle} style={{
      display: 'flex', alignItems: 'center', gap: compact ? '6px' : '10px',
      padding: compact ? '7px 12px' : '10px 14px', borderRadius: '12px', border: 'none', cursor: 'pointer', transition: 'all 0.25s',
      background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(6,182,212,0.1)',
      color: dark ? '#94a3b8' : '#0891b2',
      width: compact ? 'auto' : '100%',
    }}>
      <div style={{ width: '28px', height: '16px', borderRadius: '8px', position: 'relative', background: dark ? 'rgba(6,182,212,0.3)' : 'rgba(6,182,212,0.4)', transition: 'background 0.3s', flexShrink: 0 }}>
        <div style={{ position: 'absolute', top: '2px', left: dark ? '14px' : '2px', width: '12px', height: '12px', borderRadius: '50%', background: dark ? '#22d3ee' : '#0891b2', transition: 'left 0.25s', boxShadow: '0 1px 4px rgba(0,0,0,0.25)' }} />
      </div>
      {!compact && <span style={{ fontSize: '12px', fontWeight: 600 }}>{dark ? 'Dark Mode' : 'Light Mode'}</span>}
      {dark ? <Moon size={14} /> : <Sun size={14} />}
    </button>
  );
}

/* ═══════════════════════════════════════════════════════════
   HOME PAGE (Original Bento Design + Visual Guides Block)
═══════════════════════════════════════════════════════════ */
function HomePage({ onSelectDisease, onSelectDrug, onTabChange, onOpenGuides, onSystemClick, onAwareOpen, onInfoOpen, theme }) {
  const dark = theme.isDark;
  const diseasesList = Object.entries(data.diseases).map(([id, val]) => ({ id, ...val }));
  const drugsList    = Object.entries(data.antibiotics).map(([id, val]) => ({ id, ...val }));
  const systemCount  = systems.length;

  const gradColors = {
    'Respiratory Tract Infections':      '#0ea5e9,#2563eb',
    'Ear, Nose and Throat Infections':   '#f59e0b,#ea580c',
    'Eye Infections':                    '#14b8a6,#0891b2',
    'Central Nervous System Infections': '#6366f1,#3730a3',
    'Bacterial Endocarditis':            '#f43f5e,#db2777',
    'Bone and Joint Infections':         '#f97316,#dc2626',
    'Intra-abdominal Infection':         '#10b981,#0d9488',
    'Diarrhoea':                         '#06b6d4,#3b82f6',
    'Urinary Tract Infections (UTI)':    '#8b5cf6,#6366f1',
    'Skin and Soft Tissue Infections':   '#ec4899,#f43f5e',
    'Sepsis/ Septic Shock':              '#dc2626,#ea580c',
    'Prophylaxis: Surgical':             '#64748b,#475569',
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '1100px', margin: '0 auto', overflow: 'hidden' }}>

      {/* TOP ROW: Hero + Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '14px', marginBottom: '14px' }} className="home-top-row">
        <div style={{ ...card(theme), background: theme.heroBg, padding: '2rem 2.25rem', position: 'relative', overflow: 'hidden', minHeight: '210px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ position: 'absolute', top: '-40px', right: '-40px', width: '200px', height: '200px', background: dark ? 'radial-gradient(circle, rgba(6,182,212,0.18) 0%, transparent 70%)' : 'radial-gradient(circle, rgba(6,182,212,0.28) 0%, transparent 70%)', borderRadius: '50%', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#22d3ee', display: 'inline-block', animation: 'pulseDot 2.5s ease-in-out infinite' }} />
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#06b6d4', letterSpacing: '0.12em', textTransform: 'uppercase' }}>SLCM · 2nd Edition · 2024</span>
            </div>
            <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2.4rem)', fontWeight: 900, lineHeight: 1.1, color: dark ? '#ffffff' : '#0c4a6e', marginBottom: '10px', letterSpacing: '-0.02em' }}>
              Empirical &amp; Prophylactic<br />
              <span style={{ background: 'linear-gradient(135deg, #06b6d4 0%, #38bdf8 40%, #a78bfa 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>Antimicrobial Guide</span>
            </h1>
            <p style={{ fontSize: '14px', color: dark ? '#94a3b8' : '#0369a1', lineHeight: 1.65, maxWidth: '480px' }}>
              National Guidelines by the Sri Lanka College of Microbiologists for evidence-based antimicrobial prescribing.
            </p>
          </div>
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', gap: '10px', marginTop: '20px', flexWrap: 'wrap' }}>
            <HoverButton onClick={() => onTabChange('disease')} color="#22d3ee">
              <Microscope size={14} /> Browse Diseases
            </HoverButton>
            <HoverButton onClick={() => onTabChange('drugs')} color="#a78bfa">
              <Pill size={14} /> Antibiotic Index
            </HoverButton>
            <HoverButton onClick={() => onOpenGuides('body')} color="#34d399">
              <Compass size={14} /> Visual Guides
            </HoverButton>
            <HoverButton onClick={() => onTabChange('chapters')} color="#fbbf24">
              <FileText size={14} /> SLCM Chapters
            </HoverButton>
          </div>
        </div>

        <div style={{ ...card(theme), background: theme.statsBg, padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '12px', minWidth: '155px', justifyContent: 'center' }}>
          {[
            { value: diseasesList.length, label: 'Clinical Guidelines', color: '#22d3ee' },
            { value: drugsList.length,    label: 'Antibiotic Profiles', color: '#a78bfa' },
            { value: systemCount,         label: 'Body Systems',        color: '#34d399' },
          ].map((s, i) => (
            <div key={i} style={{ padding: '12px 14px', borderRadius: '12px', background: theme.statsItemBg, border: `1px solid ${theme.cardBorder}`, textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 900, lineHeight: 1, color: s.color, letterSpacing: '-0.04em' }}>{s.value}</div>
              <div style={{ fontSize: '10px', color: theme.textMuted, fontWeight: 600, marginTop: '4px' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* VISUAL GUIDES BENTO BLOCK (Integrated feature in original style) */}
      <div style={{ ...card(theme), padding: '1.35rem 1.5rem', marginBottom: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div>
            <h2 style={{ fontSize: '15px', fontWeight: 800, color: theme.textPrimary, display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Compass size={16} style={{ color: theme.accent }} /> Interactive Visual Guides
            </h2>
            <p style={{ fontSize: '12px', color: theme.textMuted, fontWeight: 500, marginTop: '2px' }}>Tap-through bedside diagrams for rapid lookup</p>
          </div>
          <button onClick={() => onOpenGuides('body')} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 700, color: theme.accent, background: 'none', border: 'none', cursor: 'pointer', padding: '6px 10px', borderRadius: '8px' }}>
            Open popup <ChevronRight size={13} />
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }} className="vguides-home-grid">
          {[
            { id: 'body', title: 'Body-System Map', sub: 'Anatomical hotspots', icon: PersonStanding, grad: '#10b981,#0d9488', glow: 'rgba(16,185,129,0.28)' },
            { id: 'az',   title: 'A–Z Quick Finder', sub: 'Drugs & conditions', icon: ArrowDownAZ,    grad: '#06b6d4,#2563eb', glow: 'rgba(6,182,212,0.28)' },
            { id: 'hub',  title: 'Specialty Hub',    sub: 'Paeds, Obs, Prophylaxis', icon: LayoutGrid, grad: '#8b5cf6,#6366f1', glow: 'rgba(139,92,246,0.28)' },
          ].map(g => {
            const Icon = g.icon;
            return (
              <button key={g.id} onClick={() => onOpenGuides(g.id)} style={{
                background: theme.sysBtnBg, border: `1px solid ${theme.sysBtnBorder}`, borderRadius: '15px',
                padding: '14px', display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer',
                textAlign: 'left', transition: 'all 0.22s',
              }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.borderColor = theme.cardHoverBorder; e.currentTarget.style.boxShadow = '0 10px 26px rgba(6,182,212,0.14)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.borderColor = theme.sysBtnBorder; e.currentTarget.style.boxShadow = ''; }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '12px', flexShrink: 0, background: `linear-gradient(135deg, ${g.grad})`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', boxShadow: `0 6px 18px ${g.glow}` }}>
                  <Icon size={20} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: theme.textPrimary }}>{g.title}</div>
                  <div style={{ fontSize: '11px', color: theme.textMuted, marginTop: '2px' }}>{g.sub}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* BODY SYSTEMS GRID */}
      <div style={{ ...card(theme), padding: '1.5rem', marginBottom: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h2 style={{ fontSize: '15px', fontWeight: 800, color: theme.textPrimary }}>Body Systems</h2>
            <p style={{ fontSize: '12px', color: theme.textMuted, fontWeight: 500, marginTop: '2px' }}>Click a system to browse its guidelines</p>
          </div>
          <button onClick={() => onTabChange('disease')} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 700, color: theme.accent, background: 'none', border: 'none', cursor: 'pointer', padding: '6px 10px', borderRadius: '8px', transition: 'background 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.background = theme.accentBg}
            onMouseLeave={e => e.currentTarget.style.background = 'none'}>
            View all <ChevronRight size={13} />
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: '10px' }} className="systems-grid">
          {systems.map((sys) => {
            const Icon = sys.icon;
            const cols = gradColors[sys.id] || '#10b981,#0d9488';
            return (
              <button key={sys.id} onClick={() => onSystemClick(sys.id)} style={{
                background: theme.sysBtnBg, border: `1px solid ${theme.sysBtnBorder}`, borderRadius: '16px',
                padding: '14px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px',
                cursor: 'pointer', position: 'relative', overflow: 'hidden', transition: 'all 0.25s',
              }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px) scale(1.03)'; e.currentTarget.style.borderColor = theme.cardHoverBorder; e.currentTarget.style.boxShadow = '0 12px 32px rgba(0,0,0,0.2)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.borderColor = theme.sysBtnBorder; e.currentTarget.style.boxShadow = ''; }}>
                <div style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', background: `radial-gradient(circle at 50% 0%, ${sys.glow.replace('0.3', dark ? '0.1' : '0.07')} 0%, transparent 70%)`, pointerEvents: 'none' }} />
                <div style={{ width: '42px', height: '42px', borderRadius: '13px', background: `linear-gradient(135deg, ${cols})`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 6px 20px ${sys.glow}`, position: 'relative', zIndex: 1 }}>
                  <Icon size={20} color="white" />
                </div>
                <span style={{ fontSize: '10px', fontWeight: 700, color: dark ? '#94a3b8' : '#0369a1', textAlign: 'center', lineHeight: 1.3, position: 'relative', zIndex: 1 }}>{sys.id}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* BOTTOM BENTO */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', minWidth: 0 }} className="home-bottom-row">
        <div style={{ ...card(theme), padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'linear-gradient(135deg, #0891b2, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(6,182,212,0.3)' }}>
                <Microscope size={16} color="white" />
              </div>
              <div>
                <h2 style={{ fontSize: '14px', fontWeight: 800, color: theme.textPrimary }}>Clinical Guidelines</h2>
                <p style={{ fontSize: '11px', color: theme.textMuted, fontWeight: 500 }}>{diseasesList.length} conditions</p>
              </div>
            </div>
            <button onClick={() => onTabChange('disease')} style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '11px', fontWeight: 700, color: theme.accent, background: 'none', border: 'none', cursor: 'pointer', padding: '5px 8px', borderRadius: '7px' }}>All <ChevronRight size={11} /></button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {diseasesList.slice(0, 6).map((d) => (
              <button key={d.id} onClick={() => onSelectDisease(d.id)} style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', borderRadius: '11px',
                background: theme.listItemBg, border: `1px solid ${theme.listItemBorder}`, cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s',
              }}
                onMouseEnter={e => { e.currentTarget.style.background = theme.accentBg; e.currentTarget.style.borderColor = theme.cardHoverBorder; e.currentTarget.style.transform = 'translateX(3px)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = theme.listItemBg; e.currentTarget.style.borderColor = theme.listItemBorder; e.currentTarget.style.transform = ''; }}>
                <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'linear-gradient(135deg, #06b6d4, #3b82f6)', flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '13px', fontWeight: 600, color: theme.textPrimary, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</p>
                  <p style={{ fontSize: '11px', color: theme.textMuted, margin: '1px 0 0', fontWeight: 500 }}>{d.system}</p>
                </div>
                <ChevronRight size={13} style={{ color: theme.textMuted, flexShrink: 0 }} />
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ ...card(theme), padding: '1.5rem', flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'linear-gradient(135deg, #8b5cf6, #6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(139,92,246,0.3)' }}>
                  <Pill size={16} color="white" />
                </div>
                <div>
                  <h2 style={{ fontSize: '14px', fontWeight: 800, color: theme.textPrimary }}>Antibiotic Profiles</h2>
                  <p style={{ fontSize: '11px', color: theme.textMuted, fontWeight: 500 }}>{drugsList.length} antibiotics</p>
                </div>
              </div>
              <button onClick={() => onTabChange('drugs')} style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '11px', fontWeight: 700, color: '#a78bfa', background: 'none', border: 'none', cursor: 'pointer', padding: '5px 8px', borderRadius: '7px' }}>All <ChevronRight size={11} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {drugsList.slice(0, 5).map((drug) => (
                <button key={drug.id} onClick={() => onSelectDrug(drug.id)} style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', borderRadius: '11px',
                  background: theme.listItemBg, border: `1px solid ${theme.listItemBorder}`, cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s',
                }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(139,92,246,0.07)'; e.currentTarget.style.borderColor = 'rgba(139,92,246,0.25)'; e.currentTarget.style.transform = 'translateX(3px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = theme.listItemBg; e.currentTarget.style.borderColor = theme.listItemBorder; e.currentTarget.style.transform = ''; }}>
                  <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'linear-gradient(135deg, #8b5cf6, #6366f1)', flexShrink: 0 }} />
                  <p style={{ fontSize: '13px', fontWeight: 600, color: theme.textPrimary, margin: 0, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{drug.name}</p>
                  <ChevronRight size={13} style={{ color: theme.textMuted, flexShrink: 0 }} />
                </button>
              ))}
            </div>
          </div>

          <div role="button" tabIndex={0} onClick={() => onAwareOpen('overview')} style={{
            ...card(theme),
            padding: '1.1rem 1.4rem', width: '100%', textAlign: 'left', cursor: 'pointer',
            transition: 'all 0.22s', background: dark ? 'rgba(8,14,28,0.9)' : 'rgba(240,249,255,0.9)',
          }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.borderColor = 'rgba(6,182,212,0.4)'; e.currentTarget.style.boxShadow = '0 10px 30px rgba(6,182,212,0.12)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.borderColor = theme.cardBorder; e.currentTarget.style.boxShadow = ''; }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <ShieldAlert size={14} style={{ color: theme.textMuted }} />
              <h3 style={{ fontSize: '11px', fontWeight: 800, color: theme.textMuted, letterSpacing: '0.08em', textTransform: 'uppercase' }}>WHO AWaRe Classification</h3>
              <ChevronRight size={12} style={{ color: theme.accent, marginLeft: 'auto' }} />
            </div>
            <div className="aware-badges" style={{ display: 'flex', gap: '8px' }}>
              {[
                { label: 'Access',  cls: { bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.25)', color: '#34d399' } },
                { label: 'Watch',   cls: { bg: 'rgba(245,158,11,0.1)',  border: 'rgba(245,158,11,0.25)',  color: '#fbbf24' } },
                { label: 'Reserve', cls: { bg: 'rgba(239,68,68,0.1)',   border: 'rgba(239,68,68,0.25)',   color: '#f87171' } },
              ].map(a => (
                <button key={a.label} onClick={(e) => { e.stopPropagation(); onAwareOpen(a.label); }}
                  style={{ flex: 1, borderRadius: '10px', padding: '9px 10px', background: a.cls.bg, border: `1px solid ${a.cls.border}`, cursor: 'pointer', textAlign: 'left', transition: 'transform 0.15s' }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.04)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = ''; }}>
                  <span style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: a.cls.color, display: 'block' }}>{a.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile footer links */}
      <div className="home-mobile-footer" style={{ marginTop: '20px', paddingBottom: '4px' }}>
        <div style={{
          padding: '14px 16px', borderRadius: '16px',
          background: dark ? 'rgba(13,20,36,0.7)' : 'rgba(255,255,255,0.7)',
          border: dark ? '1px solid rgba(255,255,255,0.07)' : '1px solid rgba(6,182,212,0.18)',
          backdropFilter: 'blur(12px)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px',
        }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
            {[['⚠️ Disclaimer', 'disclaimer'], ['🔒 Privacy', 'privacy'], ['👨‍⚕️ About', 'about']].map(([label, key]) => (
              <button key={key} onClick={() => onInfoOpen(key)} style={{
                padding: '6px 14px', borderRadius: '20px', fontSize: '11px', fontWeight: 700,
                background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(6,182,212,0.08)',
                border: dark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(6,182,212,0.2)',
                color: dark ? '#64748b' : '#0891b2', cursor: 'pointer', transition: 'all 0.18s',
              }}>
                {label}
              </button>
            ))}
          </div>
          <p style={{ fontSize: '10px', color: dark ? '#334155' : '#94a3b8', textAlign: 'center', lineHeight: 1.5, margin: 0 }}>
            Designed by <span style={{ fontWeight: 700, color: dark ? '#475569' : '#64748b' }}>Dr. Harshana Daraniyagala</span>
            <span style={{ margin: '0 6px', opacity: 0.4 }}>·</span>
            Antibiotic Guidelines LK v1.2.0
          </p>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) { .home-top-row { grid-template-columns: 1fr !important; } }
        @media (max-width: 767px) {
          .home-bottom-row { grid-template-columns: 1fr !important; }
          .vguides-home-grid { grid-template-columns: 1fr !important; }
          .systems-grid { grid-template-columns: repeat(4,1fr) !important; }
          .aware-badges { flex-direction: column !important; }
        }
        @media (max-width: 520px) { .systems-grid { grid-template-columns: repeat(3,1fr) !important; } }
        @media (max-width: 380px) { .systems-grid { grid-template-columns: repeat(2,1fr) !important; } }
        @media (min-width: 1024px) { .home-mobile-footer { display: none !important; } }
      `}</style>
    </div>
  );
}

function HoverButton({ onClick, color, children }) {
  const [hov, setHov] = useState(false);
  return (
    <button onClick={onClick} style={{
      display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 15px', borderRadius: '10px',
      fontSize: '13px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
      background: hov ? `${color}25` : `${color}15`,
      border: `1px solid ${color}55`, color,
      transform: hov ? 'translateY(-1px)' : '',
    }} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}>
      {children}
    </button>
  );
}

/* ═══════════════════════════════════════════════════════════
   DISEASES PAGE
═══════════════════════════════════════════════════════════ */
function DiseasesPage({ onSelectDisease, theme, initialFilter, onClearFilter }) {
  const [filter, setFilter] = useState(initialFilter || 'All');
  const dark = theme.isDark;

  const diseasesList = Object.entries(data.diseases).map(([id, val]) => ({ id, ...val }));
  const systemNames  = ['All', ...new Set(diseasesList.map(d => d.system))];
  const filtered     = filter === 'All' ? diseasesList : diseasesList.filter(d => d.system === filter);

  return (
    <div className="animate-fade-in" style={{ maxWidth: '760px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <h1 style={{ fontSize: '20px', fontWeight: 900, color: theme.textPrimary }}>Clinical Guidelines</h1>
        {filter !== 'All' && (
          <button onClick={() => { setFilter('All'); onClearFilter?.(); }} style={{ fontSize: '11px', fontWeight: 700, color: theme.accent, background: theme.accentBg, border: `1px solid ${theme.accentBorder}`, borderRadius: '8px', padding: '5px 10px', cursor: 'pointer' }}>
            <X size={11} style={{ display: 'inline', marginRight: '4px' }} />Clear filter
          </button>
        )}
      </div>

      <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap', marginBottom: '18px' }}>
        {systemNames.map(s => (
          <button key={s} onClick={() => setFilter(s)} style={{
            padding: '6px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s',
            background: filter === s ? (dark ? 'rgba(6,182,212,0.2)' : 'rgba(6,182,212,0.15)') : 'transparent',
            border: filter === s ? `1px solid ${theme.accentBorder}` : `1px solid ${theme.cardBorder}`,
            color: filter === s ? theme.accent : theme.textMuted,
          }}>{s}</button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {filtered.map((d) => (
          <button key={d.id} onClick={() => onSelectDisease(d.id)} style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '14px',
            background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s',
          }}
            onMouseEnter={e => { e.currentTarget.style.background = theme.cardHoverBg; e.currentTarget.style.borderColor = theme.cardHoverBorder; e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(6,182,212,0.1)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = theme.cardBg; e.currentTarget.style.borderColor = theme.cardBorder; e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = ''; }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '11px', background: 'linear-gradient(135deg, #0891b2, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 14px rgba(6,182,212,0.25)' }}>
              <Microscope size={17} color="white" />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: '13px', fontWeight: 700, color: theme.textPrimary, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</p>
              <p style={{ fontSize: '11px', color: theme.textMuted, margin: '2px 0 0', fontWeight: 500 }}>{d.system} · {(d.primary_therapy?.length || 0) + (d.alternative_therapy?.length || 0)} options</p>
            </div>
            <ChevronRight size={16} style={{ color: theme.textMuted, flexShrink: 0 }} />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   DRUGS PAGE (with AWaRe & Red Light filter chips)
═══════════════════════════════════════════════════════════ */
function DrugsPage({ onSelectDrug, theme }) {
  const [q, setQ] = useState('');
  const [aw, setAw] = useState('All');
  const dark = theme.isDark;
  const drugsList = Object.entries(data.antibiotics)
    .map(([id, val]) => ({ id, ...val, aware: val.aware_category || val.aware || awareGroupById[id] || null }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const filtered = drugsList.filter(d => {
    const matchText = !q || d.name.toLowerCase().includes(q.toLowerCase());
    const matchAw = aw === 'All' ? true : aw === 'Red Light' ? isRedLight(d) : d.aware === aw;
    return matchText && matchAw;
  });

  return (
    <div className="animate-fade-in" style={{ maxWidth: '760px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '20px', fontWeight: 900, color: theme.textPrimary, marginBottom: '14px' }}>Antibiotic Profiles</h1>

      <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap', marginBottom: '14px' }}>
        {['All', 'Access', 'Watch', 'Reserve', 'Red Light'].map(cat => (
          <button key={cat} onClick={() => setAw(cat)} style={{
            padding: '6px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s',
            background: aw === cat ? (dark ? 'rgba(6,182,212,0.2)' : 'rgba(6,182,212,0.15)') : 'transparent',
            border: aw === cat ? `1px solid ${theme.accentBorder}` : `1px solid ${theme.cardBorder}`,
            color: aw === cat ? theme.accent : theme.textMuted,
          }}>{cat}</button>
        ))}
      </div>

      <div style={{ position: 'relative', marginBottom: '16px' }}>
        <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} size={14} />
        <input type="text" placeholder="Filter antibiotics…" style={{
          width: '100%', padding: '10px 36px', borderRadius: '13px', fontSize: '13px', boxSizing: 'border-box', outline: 'none',
          background: theme.inputBg, border: `1.5px solid ${theme.inputBorder}`, color: theme.textPrimary,
        }} value={q} onChange={e => setQ(e.target.value)} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {filtered.map((drug) => (
          <button key={drug.id} onClick={() => onSelectDrug(drug.id)} style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '14px',
            background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s',
          }}
            onMouseEnter={e => { e.currentTarget.style.background = theme.cardHoverBg; e.currentTarget.style.borderColor = 'rgba(139,92,246,0.3)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = theme.cardBg; e.currentTarget.style.borderColor = theme.cardBorder; e.currentTarget.style.transform = ''; }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '11px', background: 'linear-gradient(135deg, #8b5cf6, #6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 14px rgba(139,92,246,0.25)' }}>
              <Pill size={17} color="white" />
            </div>
            <p style={{ fontSize: '13px', fontWeight: 700, color: theme.textPrimary, margin: 0, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{drug.name}</p>
            <AwareBadge aware={drug.aware} red={isRedLight(drug)} />
            <ChevronRight size={16} style={{ color: theme.textMuted, flexShrink: 0 }} />
          </button>
        ))}
        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: '48px 0' }}>
            <Pill size={36} style={{ color: theme.textMuted, marginBottom: '10px' }} />
            <p style={{ color: theme.textMuted, fontSize: '14px' }}>No antibiotics match your filter</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   REFERENCE PAGE (Original AWaRe + Red Light + Updates)
═══════════════════════════════════════════════════════════ */
function ReferencePage({ onSelectDrug, theme }) {
  const dark = theme.isDark;
  const redLightDrugs = Object.entries(data.antibiotics)
    .map(([id, v]) => ({ id, ...v }))
    .filter(isRedLight);

  return (
    <div className="animate-fade-in" style={{ maxWidth: '760px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <h1 style={{ fontSize: '20px', fontWeight: 900, color: theme.textPrimary }}>Quick Reference</h1>

      <div style={{ ...card(theme), padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h2 style={{ fontSize: '15px', fontWeight: 800, color: theme.textPrimary, display: 'flex', alignItems: 'center', gap: '8px' }}><BookOpen size={16} style={{ color: theme.accent }} /> WHO AWaRe Classification</h2>
        <p style={{ fontSize: '12px', color: theme.textMuted, margin: 0, lineHeight: 1.6 }}>
          The WHO AWaRe framework classifies antibiotics into three primary stewardship groups — Access, Watch and Reserve — to emphasize their optimal use and potential for antimicrobial resistance.
        </p>
        {Object.entries(awareData).map(([label, item]) => (
          <div key={label} style={{ borderRadius: '12px', border: `1px solid ${item.border}`, padding: '12px 14px', background: item.bg }}>
            <p style={{ fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.08em', color: item.color, margin: '0 0 4px' }}>{label}</p>
            <p style={{ fontSize: '12px', color: dark ? '#94a3b8' : '#334155', margin: '0 0 8px', lineHeight: 1.5 }}>{item.definition}</p>
            {item.classes.map(([cls, abx]) => (
              <div key={cls} style={{ display: 'grid', gridTemplateColumns: 'minmax(110px, 34%) 1fr', gap: '10px', padding: '6px 0', borderTop: `1px dashed ${item.border}` }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: item.color }}>{cls}</span>
                <span style={{ fontSize: '11.5px', color: dark ? '#94a3b8' : '#475569', lineHeight: 1.5 }}>{abx}</span>
              </div>
            ))}
          </div>
        ))}
        <div style={{ borderRadius: '12px', border: dark ? '1px solid rgba(148,163,184,0.2)' : '1px solid rgba(15,23,42,0.12)', padding: '12px 14px', background: dark ? 'rgba(148,163,184,0.06)' : 'rgba(15,23,42,0.04)' }}>
          <p style={{ fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.08em', color: theme.textPrimary, margin: '0 0 4px' }}>⬛ Not Recommended</p>
          <p style={{ fontSize: '12px', color: dark ? '#94a3b8' : '#334155', margin: 0, lineHeight: 1.5 }}>{awareNotRecommended}</p>
        </div>
        <div style={{ marginTop: '8px', textAlign: 'center' }}>
          <a href="https://aware.essentialmeds.org/groups" target="_blank" rel="noopener noreferrer" style={{
            display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '10px',
            fontSize: '12px', fontWeight: 700, textDecoration: 'none', transition: 'all 0.2s',
            background: theme.accentBg, border: `1px solid ${theme.accentBorder}`, color: theme.accent,
          }}>
            View official WHO AWaRe Database <ArrowRight size={14} />
          </a>
        </div>
      </div>

      {/* MoH Sri Lanka Red Light Antimicrobials */}
      <div style={{ ...card(theme), padding: '20px', borderColor: 'rgba(239,68,68,0.28)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#dc2626' }} />
          <h2 style={{ fontSize: '15px', fontWeight: 800, color: theme.textPrimary, margin: 0 }}>Red Light Antimicrobials (MoH Sri Lanka)</h2>
        </div>
        <p style={{ fontSize: '12px', color: theme.textMuted, marginBottom: '12px', lineHeight: 1.6 }}>
          Restricted antimicrobials requiring authorisation from the Consultant Microbiologist prior to prescribing (Ministry of Health circular, 2016).
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
          {redLightDrugs.map(d => (
            <button key={d.id} onClick={() => onSelectDrug(d.id)} style={{
              padding: '6px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 700, cursor: 'pointer',
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.35)', color: '#ef4444',
            }}>{d.name}</button>
          ))}
        </div>
      </div>

      {/* Antibacterials not requiring renal dose adjustment (SLCM Table 2) */}
      {renalNoAdj.length > 0 && (
        <div style={{ ...card(theme), padding: '20px', borderColor: 'rgba(16,185,129,0.28)' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 800, color: theme.textPrimary, marginBottom: '6px' }}>
            No Renal Dose Adjustment Required (SLCM Table 2)
          </h2>
          <p style={{ fontSize: '12px', color: theme.textMuted, marginBottom: '12px', lineHeight: 1.6 }}>
            Antibacterials that generally do not require dose adjustment in renal impairment:
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
            {renalNoAdj.map(name => (
              <span key={name} style={{
                padding: '5px 11px', borderRadius: '20px', fontSize: '12px', fontWeight: 600,
                background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', color: '#10b981',
                textTransform: 'capitalize',
              }}>{name}</span>
            ))}
          </div>
        </div>
      )}

      {/* Clinical Abbreviations (SLCM 2024) */}
      {abbreviations.length > 0 && (
        <details style={{ ...card(theme), padding: '16px 20px' }}>
          <summary style={{ cursor: 'pointer', fontSize: '15px', fontWeight: 800, color: theme.textPrimary }}>
            Clinical Abbreviations ({abbreviations.length})
          </summary>
          <div style={{ marginTop: '12px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '8px' }}>
            {abbreviations.map(([abbr, full]) => (
              <div key={abbr} style={{ padding: '7px 10px', borderRadius: '9px', background: theme.listItemBg, border: `1px solid ${theme.listItemBorder}`, fontSize: '12px' }}>
                <b style={{ color: theme.accent }}>{abbr}</b>
                <span style={{ color: theme.textSecondary }}> — {full}</span>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Updates & Changelog */}
      <div style={{ ...card(theme), padding: '20px' }}>
        <h2 style={{ fontSize: '15px', fontWeight: 800, color: theme.textPrimary, marginBottom: '10px' }}>What’s New · v1.2.0</h2>
        <ul style={{ paddingLeft: '18px', fontSize: '12.5px', color: theme.textSecondary, lineHeight: 1.75 }}>
          <li>Added 3 interactive <b>Visual Guides popups</b> (Body-System Map, A–Z Quick Finder, Specialty &amp; Prophylaxis Hub) over a blurred backdrop for effortless navigation.</li>
          <li>Added <b>SLCM Chapters &amp; Tables Reader</b> ready for the complete national guideline JSON.</li>
          <li>Added <b>Bookmarks</b>, <b>Share Sheet</b> (WhatsApp, Copy, Email), <b>Red Light badges</b>, and <b>Display Settings</b> (Light/Dark/Auto + Text Size).</li>
        </ul>
      </div>

      {/* Source & Credits */}
      <div style={{ ...card(theme), padding: '18px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <p style={{ fontSize: '12px', color: theme.textMuted, lineHeight: 1.7, margin: 0 }}>
          Source: <span style={{ color: theme.textSecondary, fontWeight: 700 }}>Sri Lanka College of Microbiologists</span><br />
          Empirical &amp; Prophylactic Use of Antimicrobials — National Guidelines, 2nd Ed. 2024<br />
          <span style={{ color: theme.textMuted, fontSize: '11px' }}>ISBN 978-955-8891-07-0</span>
        </p>
        <div style={{ height: '1px', background: theme.cardBorder, margin: '4px 0' }} />
        <p style={{ fontSize: '11.5px', color: theme.textMuted, lineHeight: 1.65, margin: 0 }}>
          <b style={{ color: theme.textSecondary }}>Credits &amp; Inspiration:</b> Visual Guides, chapter structure, and AWaRe / Red Light stewardship features inspired by and integrated with permission from the{' '}
          <span style={{ color: theme.accent, fontWeight: 700 }}>SLCM Antimicrobial Guide 2024</span>{' '}
          (<i>Sri Lankan National Antibiotic Guidelines · SL-Antibiotic-Guidelines v1.1</i>).
        </p>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   SEARCH RESULTS (with <mark> highlighting + chapters)
═══════════════════════════════════════════════════════════ */
function SearchResults({ q, results, onSelectDisease, onSelectDrug, onSelectChapter, theme }) {
  const total = results.diseases.length + results.drugs.length + results.chapters.length;
  if (total === 0) {
    return (
      <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0' }}>
        <div style={{ width: '60px', height: '60px', borderRadius: '18px', ...card(theme), display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
          <Search size={26} style={{ color: theme.textMuted }} />
        </div>
        <p style={{ color: theme.textSecondary, fontWeight: 600 }}>No results found</p>
        <p style={{ color: theme.textMuted, fontSize: '13px', marginTop: '4px' }}>Try a different search term</p>
      </div>
    );
  }
  return (
    <div className="animate-fade-in" style={{ maxWidth: '760px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <p style={{ fontSize: '12px', color: theme.textMuted }}>{total} result{total !== 1 ? 's' : ''} found</p>
      {results.diseases.length > 0 && (
        <section>
          <h3 style={{ fontSize: '11px', fontWeight: 900, color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '10px' }}>Diseases</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
            {results.diseases.map(d => (
              <button key={d.id} onClick={() => onSelectDisease(d.id)} style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: '14px', padding: '13px 16px', borderRadius: '13px',
                background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s',
              }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'linear-gradient(135deg, #0891b2, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Microscope size={14} color="white" />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '13px', fontWeight: 700, color: theme.textPrimary, margin: 0 }}><Hl text={d.name} q={q} /></p>
                  <p style={{ fontSize: '11px', color: theme.textMuted, margin: '1px 0 0' }}><Hl text={d.system} q={q} /></p>
                </div>
                <ChevronRight size={14} style={{ color: theme.textMuted, flexShrink: 0 }} />
              </button>
            ))}
          </div>
        </section>
      )}
      {results.drugs.length > 0 && (
        <section>
          <h3 style={{ fontSize: '11px', fontWeight: 900, color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '10px' }}>Antibiotics</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
            {results.drugs.map(d => (
              <button key={d.id} onClick={() => onSelectDrug(d.id)} style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: '14px', padding: '13px 16px', borderRadius: '13px',
                background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s',
              }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'linear-gradient(135deg, #8b5cf6, #6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Pill size={14} color="white" />
                </div>
                <p style={{ fontSize: '13px', fontWeight: 700, color: theme.textPrimary, margin: 0, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}><Hl text={d.name} q={q} /></p>
                <AwareBadge aware={d.aware} red={isRedLight(d)} />
                <ChevronRight size={14} style={{ color: theme.textMuted, flexShrink: 0 }} />
              </button>
            ))}
          </div>
        </section>
      )}
      {results.chapters.length > 0 && (
        <section>
          <h3 style={{ fontSize: '11px', fontWeight: 900, color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '10px' }}>Guideline Chapters</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
            {results.chapters.map(c => (
              <button key={c.n} onClick={() => onSelectChapter(c.n)} style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: '14px', padding: '13px 16px', borderRadius: '13px',
                background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s',
              }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'linear-gradient(135deg, #10b981, #0d9488)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#fff', fontWeight: 800, fontSize: '12px' }}>
                  {c.n}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '13px', fontWeight: 700, color: theme.textPrimary, margin: 0 }}><Hl text={c.title} q={q} /></p>
                  <p style={{ fontSize: '11px', color: theme.textMuted, margin: '1px 0 0' }}>Section {c.sec} · pp. {c.p0}–{c.p1}</p>
                </div>
                <ChevronRight size={14} style={{ color: theme.textMuted, flexShrink: 0 }} />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   DISEASE VIEW (Original + Bookmark & Share)
═══════════════════════════════════════════════════════════ */
function DiseaseView({ diseaseId, onSelectDrug, onSystemClick, saved, onToggleSave, onShare, theme }) {
  const disease = data.diseases[diseaseId];
  if (!disease) return null;
  const dark = theme.isDark;
  const key = `dis:${diseaseId}`;
  const isSaved = saved.includes(key);
  const shareText = (disease.primary_therapy || []).map(t => t.dose).join('\n');

  return (
    <div className="animate-slide-in-right" style={{ maxWidth: '760px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ ...card(theme), padding: '20px', background: dark ? 'linear-gradient(135deg, rgba(6,182,212,0.1) 0%, rgba(59,130,246,0.06) 100%)' : 'linear-gradient(135deg, rgba(6,182,212,0.12) 0%, rgba(59,130,246,0.06) 100%)', borderColor: 'rgba(6,182,212,0.25)' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'linear-gradient(135deg, #0891b2, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 6px 20px rgba(6,182,212,0.3)' }}>
            <Microscope size={22} color="white" />
          </div>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: '20px', fontWeight: 900, color: theme.textPrimary, lineHeight: 1.2, margin: '0 0 8px' }}>{disease.name}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button onClick={() => onSystemClick(disease.system)} style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: 700, background: theme.accentBg, border: `1px solid ${theme.accentBorder}`, color: theme.accent, cursor: 'pointer' }}>
                {disease.system}
              </button>
              <button onClick={() => onToggleSave(key)} style={{
                display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '4px 10px', borderRadius: '20px',
                fontSize: '11px', fontWeight: 700, cursor: 'pointer',
                background: isSaved ? 'rgba(251,191,36,0.16)' : theme.listItemBg,
                border: `1px solid ${isSaved ? 'rgba(251,191,36,0.4)' : theme.cardBorder}`,
                color: isSaved ? '#fbbf24' : theme.textSecondary,
              }}>
                <Bookmark size={12} fill={isSaved ? '#fbbf24' : 'none'} /> {isSaved ? 'Saved' : 'Bookmark'}
              </button>
              <button onClick={() => onShare(disease.name, shareText)} style={{
                display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '4px 10px', borderRadius: '20px',
                fontSize: '11px', fontWeight: 700, cursor: 'pointer',
                background: theme.listItemBg, border: `1px solid ${theme.cardBorder}`, color: theme.textSecondary,
              }}>
                <Share2 size={12} /> Share
              </button>
            </div>
          </div>
        </div>
      </div>

      {disease.presentation && (
        <div style={{ ...card(theme), padding: '18px' }}>
          <h3 style={{ fontSize: '11px', fontWeight: 900, color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}><Activity size={13} style={{ color: '#f43f5e' }} /> Presentation</h3>
          <p style={{ fontSize: '13px', color: theme.textSecondary, lineHeight: 1.65, margin: 0 }}>{disease.presentation}</p>
        </div>
      )}

      {disease.source_control && (
        <div style={{ ...card(theme), padding: '18px' }}>
          <h3 style={{ fontSize: '11px', fontWeight: 900, color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}><ShieldAlert size={13} style={{ color: '#34d399' }} /> Source Control</h3>
          <p style={{ fontSize: '13px', color: theme.textSecondary, lineHeight: 1.65, margin: 0 }}>{disease.source_control}</p>
        </div>
      )}

      {((disease.primary_therapy?.length || 0) + (disease.alternative_therapy?.length || 0)) > 0 && (
        <div>
          <h2 style={{ fontSize: '11px', fontWeight: 900, color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px' }}>Treatment Options</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {disease.primary_therapy?.map((tx, idx) => (
              <TherapyCard key={`p-${idx}`} tx={tx} type="First Line" onSelectDrug={onSelectDrug} theme={theme} />
            ))}
            {disease.alternative_therapy?.map((tx, idx) => (
              <TherapyCard key={`a-${idx}`} tx={tx} type={tx.condition || 'Alternative'} isAlt onSelectDrug={onSelectDrug} theme={theme} />
            ))}
          </div>
        </div>
      )}

      {disease.comments && (
        <div style={{ ...card(theme), padding: '18px', background: dark ? 'rgba(14,165,233,0.05)' : 'rgba(6,182,212,0.06)', borderColor: 'rgba(6,182,212,0.2)' }}>
          <h3 style={{ fontSize: '11px', fontWeight: 900, color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}><BookOpen size={13} style={{ color: '#38bdf8' }} /> Comments &amp; Duration</h3>
          <p style={{ fontSize: '13px', color: theme.textSecondary, lineHeight: 1.7, margin: 0 }}>{disease.comments}</p>
        </div>
      )}
    </div>
  );
}

function TherapyCard({ tx, type, isAlt, onSelectDrug, theme }) {
  const dark = theme.isDark;
  const accent = isAlt ? '#fbbf24' : '#34d399';
  const bg = isAlt
    ? (dark ? 'rgba(245,158,11,0.06)' : 'rgba(245,158,11,0.07)')
    : (dark ? 'rgba(16,185,129,0.06)' : 'rgba(16,185,129,0.07)');
  const border = isAlt ? 'rgba(245,158,11,0.22)' : 'rgba(16,185,129,0.22)';

  return (
    <div style={{ borderRadius: '16px', padding: '16px', background: bg, border: `1px solid ${border}` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: accent, display: 'inline-block', flexShrink: 0 }} />
        <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.08em', background: `${accent}20`, border: `1px solid ${accent}40`, color: accent }}>{type}</span>
      </div>
      <div style={{ padding: '14px', borderRadius: '12px', background: dark ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.7)', border: dark ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(6,182,212,0.15)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginBottom: '10px' }}>
          {(tx.drugs || []).map(drugName => {
            const found = Object.entries(data.antibiotics).find(([k, v]) => k === drugName || v.name.toLowerCase().includes(drugName.toLowerCase()));
            const id = found ? found[0] : null;
            return (
              <button key={drugName} onClick={() => id && onSelectDrug(id)} style={{
                display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 11px', borderRadius: '8px', fontSize: '13px', fontWeight: 700, transition: 'all 0.2s',
                background: id ? (dark ? 'rgba(255,255,255,0.1)' : 'rgba(6,182,212,0.1)') : (dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'),
                border: id ? `1px solid ${dark ? 'rgba(255,255,255,0.15)' : 'rgba(6,182,212,0.3)'}` : '1px solid transparent',
                color: id ? (dark ? '#ffffff' : '#0369a1') : theme.textSecondary, cursor: id ? 'pointer' : 'default',
              }}>
                <Pill size={13} style={{ color: id ? '#a78bfa' : theme.textMuted }} />
                {found ? found[1].name : drugName}
              </button>
            );
          })}
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(6,182,212,0.07)', padding: '10px 12px', borderRadius: '9px' }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: accent, marginTop: '6px', flexShrink: 0 }} />
          <p style={{ fontSize: '13px', color: theme.textSecondary, fontWeight: 500, lineHeight: 1.65, margin: 0 }}>{tx.dose}</p>
        </div>
        {tx.adjunct && (
          <div style={{ marginTop: '10px', padding: '10px 12px', borderRadius: '9px', background: dark ? 'rgba(6,182,212,0.06)' : 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)', display: 'flex', alignItems: 'flex-start', gap: '7px' }}>
            <AlertTriangle size={14} style={{ color: '#22d3ee', flexShrink: 0, marginTop: '2px' }} />
            <p style={{ fontSize: '12px', color: theme.textSecondary, lineHeight: 1.6, margin: 0 }}><span style={{ color: '#22d3ee', fontWeight: 700 }}>Note: </span>{tx.adjunct}</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   DRUG MONOGRAPH (Original + AWaRe/Red Light + Bookmark + Used In)
═══════════════════════════════════════════════════════════ */
function DrugMonograph({ drugId, onSelectDisease, saved, onToggleSave, onShare, theme }) {
  const drug = data.antibiotics[drugId];
  if (!drug) return null;
  const dark = theme.isDark;
  const slcmDrug = findSlcmDrug(drug.name);
  const aware = slcmDrug?.aware || drug.aware_category || drug.aware || awareGroupById[drugId] || null;
  const red = isRedLight({ id: drugId, name: drug.name });
  const key = `drug:${drugId}`;
  const isSaved = saved.includes(key);
  const usedList = [...(usedIn[drugId] || [])].map(id => diseaseById[id]).filter(Boolean);

  const sections = [
    { key: 'contraindications',   title: 'Contraindications',     icon: ShieldAlert,   color: '#f87171', bg: 'rgba(248,113,113,0.07)', border: 'rgba(248,113,113,0.2)' },
    { key: 'pregnancy_lactation', title: 'Pregnancy & Lactation', icon: Baby,          color: '#f9a8d4', bg: 'rgba(249,168,212,0.07)', border: 'rgba(249,168,212,0.2)' },
    { key: 'renal_impairment',    title: 'Renal Impairment',      icon: Droplets,      color: '#38bdf8', bg: 'rgba(56,189,248,0.07)',  border: 'rgba(56,189,248,0.2)'  },
    { key: 'hepatic_impairment',  title: 'Hepatic Impairment',    icon: AlertTriangle, color: '#fbbf24', bg: 'rgba(251,191,36,0.07)',  border: 'rgba(251,191,36,0.2)'  },
  ];

  return (
    <div className="animate-slide-in-right" style={{ maxWidth: '760px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ ...card(theme), padding: '22px', background: dark ? 'linear-gradient(135deg, rgba(139,92,246,0.12) 0%, rgba(99,102,241,0.08) 100%)' : 'linear-gradient(135deg, rgba(139,92,246,0.1) 0%, rgba(99,102,241,0.06) 100%)', borderColor: 'rgba(139,92,246,0.25)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: '52px', height: '52px', borderRadius: '16px', background: 'linear-gradient(135deg, #8b5cf6, #6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 8px 24px rgba(139,92,246,0.35)' }}>
            <Pill size={24} color="white" />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#a78bfa', margin: '0 0 4px' }}>
              Drug Monograph · {slcmDrug?.cls || 'SLCM 2024'}
            </p>
            <h1 style={{ fontSize: '20px', fontWeight: 900, color: theme.textPrimary, margin: '0 0 8px', lineHeight: 1.2 }}>{drug.name}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <AwareBadge aware={aware} red={red} />
              {slcmDrug?.renalNoAdj && (
                <span style={{
                  padding: '2px 8px', borderRadius: '999px', fontSize: '10px', fontWeight: 800,
                  background: 'rgba(16,185,129,0.14)', border: '1px solid rgba(16,185,129,0.35)', color: '#10b981',
                }}>No renal adj.</span>
              )}
              <button onClick={() => onToggleSave(key)} style={{
                display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '4px 10px', borderRadius: '20px',
                fontSize: '11px', fontWeight: 700, cursor: 'pointer',
                background: isSaved ? 'rgba(251,191,36,0.16)' : theme.listItemBg,
                border: `1px solid ${isSaved ? 'rgba(251,191,36,0.4)' : theme.cardBorder}`,
                color: isSaved ? '#fbbf24' : theme.textSecondary,
              }}>
                <Bookmark size={12} fill={isSaved ? '#fbbf24' : 'none'} /> {isSaved ? 'Saved' : 'Bookmark'}
              </button>
              <button onClick={() => onShare(drug.name, drug.renal_impairment || '')} style={{
                display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '4px 10px', borderRadius: '20px',
                fontSize: '11px', fontWeight: 700, cursor: 'pointer',
                background: theme.listItemBg, border: `1px solid ${theme.cardBorder}`, color: theme.textSecondary,
              }}>
                <Share2 size={12} /> Share
              </button>
            </div>
          </div>
        </div>
      </div>

      {red && (
        <div style={{ borderRadius: '14px', padding: '12px 16px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.35)', fontSize: '12.5px', color: theme.textPrimary, lineHeight: 1.55 }}>
          <b style={{ color: '#ef4444' }}>Red Light Antimicrobial:</b> Requires authorisation from the Consultant Microbiologist prior to prescribing (Ministry of Health Sri Lanka).
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {sections.map(({ key: sKey, title, icon: Icon, color, bg, border }) => {
          const val = drug[sKey];
          if (!val) return null;
          return (
            <div key={sKey} style={{ borderRadius: '16px', overflow: 'hidden', background: bg, border: `1px solid ${border}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 16px', borderBottom: `1px solid ${border}` }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={14} style={{ color }} />
                </div>
                <h3 style={{ fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.08em', color, margin: 0 }}>{title}</h3>
              </div>
              <div style={{ padding: '14px 16px' }}>
                {Array.isArray(val) ? (
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {val.map((item, i) => (
                      <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '13px', color: theme.textSecondary, lineHeight: 1.6 }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: color, marginTop: '6px', flexShrink: 0 }} />
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ fontSize: '13px', color: theme.textSecondary, lineHeight: 1.65, margin: 0 }}>{val}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {slcmDrug?.dosing?.length > 0 && (
        <div style={{ ...card(theme), padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h3 style={{ fontSize: '11px', fontWeight: 900, color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>
            SLCM 2024 Administration, TDM &amp; Dosing Tables
          </h3>
          {slcmDrug.dosing.map((entry, idx) => (
            <details key={idx} open={idx === 0} style={{ borderRadius: '12px', border: `1px solid ${theme.cardBorder}`, background: theme.listItemBg, padding: '10px 14px' }}>
              <summary style={{ cursor: 'pointer', fontSize: '12.5px', fontWeight: 700, color: theme.textPrimary }}>
                {entry.src} {entry.page ? <span style={{ fontSize: '11px', color: theme.textMuted, fontWeight: 500 }}>· p.{entry.page}</span> : null}
              </summary>
              <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {(entry.fields || []).map(([fk, fv], fi) => (
                  <div key={fi} style={{ display: 'grid', gridTemplateColumns: 'minmax(110px, 34%) 1fr', gap: '10px', paddingTop: fi > 0 ? '6px' : 0, borderTop: fi > 0 ? `1px dashed ${theme.cardBorder}` : 'none', fontSize: '12.5px' }}>
                    <span style={{ fontWeight: 700, color: theme.accent }}>{fk}</span>
                    <span style={{ color: theme.textSecondary, whiteSpace: 'pre-line', lineHeight: 1.55 }}>{fv}</span>
                  </div>
                ))}
              </div>
            </details>
          ))}
        </div>
      )}

      {usedList.length > 0 && (
        <div style={{ ...card(theme), padding: '18px' }}>
          <h3 style={{ fontSize: '11px', fontWeight: 900, color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '10px' }}>
            Used In ({usedList.length} Guidelines)
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {usedList.map(d => (
              <button key={d.id} onClick={() => onSelectDisease(d.id)} style={{
                width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px',
                padding: '9px 12px', borderRadius: '10px', cursor: 'pointer', textAlign: 'left',
                background: theme.listItemBg, border: `1px solid ${theme.listItemBorder}`,
              }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: theme.textPrimary }}>{d.name}</div>
                  <div style={{ fontSize: '11px', color: theme.textMuted }}>{sysMeta(d.system).short}</div>
                </div>
                <ChevronRight size={14} style={{ color: theme.textMuted }} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
