import raw from '../data.json';
import slcm from '../data/slcm-data.json';
import { awareGroupById } from './aware.js';

export const VERSION = '1.2';
export const SECTIONS = {
  A: 'General principles', B: 'Infections by system', C: 'Special situations',
  D: 'Host & population', E: 'Prophylaxis', X: 'Annexes',
};

/* ---- SLCM dataset (31 chapters, 180 tables, 84 drugs, abbreviations, etc.) ---- */
export const chapters = (slcm.chapters || []).slice().sort((a, b) => a.n - b.n);
export const chapterByN = Object.fromEntries(chapters.map(c => [String(c.n), c]));

const tb = slcm.tables || [];
export const tables = Array.isArray(tb) ? Object.fromEntries(tb.map(t => [t.id, t])) : tb;

export const slcmDrugs = slcm.drugs || [];
export const abbreviations = slcm.abbrev || [];
export const renalNoAdj = slcm.renal_no_adj || [];
export const redlightNames = slcm.redlight || [];

const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const slcmDrugMap = Object.fromEntries(slcmDrugs.map(d => [norm(d.name), d]));

export function findSlcmDrug(drugOrName) {
  const name = typeof drugOrName === 'string' ? drugOrName : drugOrName?.name;
  if (!name) return null;
  const n = norm(name);
  if (slcmDrugMap[n]) return slcmDrugMap[n];
  return slcmDrugs.find(d => {
    const dn = norm(d.name);
    return dn.includes(n) || n.includes(dn);
  }) || null;
}

/* ---- existing guideline data (diseases / drugs) ---- */
export const diseases = Object.entries(raw.diseases).map(([id, v]) => ({ ...v, id }));
export const diseaseById = Object.fromEntries(diseases.map(d => [d.id, d]));

export const drugs = Object.entries(raw.antibiotics)
  .map(([id, v]) => {
    const sl = findSlcmDrug(v.name);
    return {
      ...v,
      id,
      aware: sl?.aware || v.aware_category || v.aware || awareGroupById[id] || null,
      slcmRed: Boolean(sl?.red),
      cls: sl?.cls || null,
      renalNoAdj: Boolean(sl?.renalNoAdj),
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));
export const drugById = Object.fromEntries(drugs.map(d => [d.id, d]));

// MoH Sri Lanka "Red Light" antimicrobials (from slcm-data.json + fallback)
const RED_NORM = new Set(redlightNames.map(norm));
const RED_FALLBACK = ['aztreonam', 'cefixime', 'colistin', 'daptomycin', 'fusidic', 'linezolid', 'moxifloxacin',
  'levofloxacin', 'tigecycline', 'anidulafungin', 'posaconazole', 'voriconazole', 'cefoperazone', 'rifampicin'];

export const isRedLight = (d) => {
  if (!d) return false;
  if (d.slcmRed) return true;
  const sl = d.name ? findSlcmDrug(d.name) : null;
  if (sl?.red) return true;
  const n = norm(d.name || d.id);
  if (RED_NORM.has(n)) return true;
  return RED_FALLBACK.some(r => (d.id || n).includes(r));
};

// reverse index: drug -> diseases where it is primary/alternative
export const usedIn = {};
diseases.forEach(d => {
  [...(d.primary_therapy || []), ...(d.alternative_therapy || [])].forEach(t =>
    (t.drugs || []).forEach(id => { (usedIn[id] ||= new Set()).add(d.id); }));
});

/* ---- body systems / specialty groups (names must match disease.system) ---- */
export const SYSTEMS = {
  'Respiratory Tract Infections': { short: 'Respiratory', color: '#0284c7' },
  'Ear, Nose and Throat Infections': { short: 'ENT', color: '#d97706' },
  'Eye Infections': { short: 'Eye', color: '#0d9488' },
  'Central Nervous System Infections': { short: 'CNS', color: '#4f46e5' },
  'Bacterial Endocarditis': { short: 'Endocarditis', color: '#e11d48' },
  'Bone and Joint Infections': { short: 'Bone & Joint', color: '#ea580c' },
  'Intra-abdominal Infection': { short: 'Intra-abdominal', color: '#059669' },
  'Diarrhoea': { short: 'Diarrhoea', color: '#0891b2' },
  'Urinary Tract Infections (UTI)': { short: 'UTI', color: '#7c3aed' },
  'Skin and Soft Tissue Infections': { short: 'Skin & Soft Tissue', color: '#db2777' },
  'Sepsis/ Septic Shock': { short: 'Sepsis', color: '#dc2626' },
  'Oral Cavity and Associated Structure Infections': { short: 'Oral / Dental', color: '#9333ea' },
  'Special Infections': { short: 'Special', color: '#b45309' },
  'Trauma, Bites and Burns': { short: 'Trauma', color: '#be123c' },
  'Infections in Children': { short: 'Children', color: '#0ea5e9' },
  'Infections in Pregnancy': { short: 'Pregnancy', color: '#ec4899' },
  'Infections in Patients with Immunodeficiency': { short: 'Immuno-deficiency', color: '#6d28d9' },
  'Febrile Neutropenia/ Infections in HSCT Recipients': { short: 'Neutropenia', color: '#b91c1c' },
  'Medical Prophylaxis': { short: 'Med. Prophylaxis', color: '#0f766e' },
  'Prophylaxis: Surgical': { short: 'Surgical Prophylaxis', color: '#475569' },
};
export const sysMeta = (name) => SYSTEMS[name] || { short: name, color: '#0b4f6c' };
export const diseasesOf = (sys) => diseases.filter(d => d.system === sys);

export const enc = encodeURIComponent;
