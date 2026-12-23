import data from '../data.json';

export const awareGroupById = {
  amikacin: 'Access', amoxicillin: 'Access', 'amox-clav': 'Access', 'ampicillin-sulbactam': 'Access',
  cephalexin: 'Access', chloramphenicol: 'Access', clindamycin: 'Access', flucloxacillin: 'Access',
  cotrimoxazole: 'Access', doxycycline: 'Access', gentamicin: 'Access', metronidazole: 'Access',
  nitrofurantoin: 'Access',
  azithromycin: 'Watch', cefepime: 'Watch', cefixime: 'Watch', cefotaxime: 'Watch', ceftazidime: 'Watch',
  ceftriaxone: 'Watch', cefuroxime: 'Watch', cefoxitin: 'Watch', 'cefoperazone-sulbactam': 'Watch',
  ciprofloxacin: 'Watch', clarithromycin: 'Watch', ertapenem: 'Watch', erythromycin: 'Watch',
  levofloxacin: 'Watch', meropenem: 'Watch', 'piperacillin-tazobactam': 'Watch', rifampicin: 'Watch',
  teicoplanin: 'Watch', vancomycin: 'Watch', aztreonam: 'Watch',
  colistin: 'Reserve',
};
export const awareDrugs = (cat) => Object.entries(data.antibiotics)
  .filter(([id, v]) => (v.aware_category || v.aware || awareGroupById[id]) === cat)
  .map(([id, v]) => ({ id, name: v.name }));

export const awareData = {
  Access: {
    color: '#34d399',
    bg: 'rgba(16,185,129,0.08)',
    border: 'rgba(16,185,129,0.25)',
    desc: 'Narrow spectrum. First-line choice for most common infections. Widely available and low resistance risk.',
    definition: 'Antibiotics that have activity against a wide range of commonly encountered susceptible pathogens and lower resistance potential. These should be widely available, affordable, and used as empiric first- or second-choice treatments.',
    classes: [
      ['Penicillins', 'Amoxicillin, Ampicillin, Benzathine benzylpenicillin, Benzylpenicillin, Cloxacillin, Phenoxymethylpenicillin (Penicillin V), Procaine benzylpenicillin'],
      ['Beta-lactam + Inhibitor', 'Amoxicillin/clavulanic acid'],
      ['Cephalosporins (1st Gen)', 'Cefadroxil, Cefalexin, Cefazolin'],
      ['Aminoglycosides', 'Amikacin, Gentamicin'],
      ['Tetracyclines', 'Doxycycline, Tetracycline'],
      ['Sulfonamides & Trimethoprim', 'Sulfamethoxazole + Trimethoprim (Co-trimoxazole), Trimethoprim'],
      ['Nitroimidazoles', 'Metronidazole, Tinidazole'],
      ['Others', 'Chloramphenicol, Clindamycin, Nitrofurantoin, Spectinomycin'],
    ],
    drugs: awareDrugs('Access'),
  },
  Watch: {
    color: '#fbbf24',
    bg: 'rgba(245,158,11,0.08)',
    border: 'rgba(245,158,11,0.25)',
    desc: 'Higher resistance potential. Use carefully and monitor consumption.',
    definition: 'Antibiotics with a higher resistance potential. These are recommended as first- or second-choice treatments only for specific, limited indications. They are key targets for stewardship programs and monitoring.',
    classes: [
      ['Macrolides', 'Azithromycin, Clarithromycin, Erythromycin, Roxithromycin'],
      ['Fluoroquinolones', 'Ciprofloxacin, Levofloxacin, Moxifloxacin, Norfloxacin, Ofloxacin'],
      ['Cephalosporins (2nd Gen)', 'Cefaclor, Cefuroxime'],
      ['Cephalosporins (3rd Gen)', 'Cefdinir, Cefixime, Cefotaxime, Ceftazidime, Ceftriaxone, Cefpodoxime'],
      ['Cephalosporins (4th Gen)', 'Cefepime'],
      ['Carbapenems', 'Ertapenem, Imipenem/cilastatin, Meropenem'],
      ['Anti-pseudomonal Penicillins', 'Piperacillin/tazobactam, Ticarcillin/clavulanic acid'],
      ['Glycopeptides', 'Vancomycin (Oral & IV), Teicoplanin'],
      ['Others', 'Fosfomycin (Oral), Rifampicin'],
    ],
    drugs: awareDrugs('Watch'),
  },
  Reserve: {
    color: '#f87171',
    bg: 'rgba(239,68,68,0.08)',
    border: 'rgba(239,68,68,0.25)',
    desc: 'Last-resort antibiotics. Use only for severe infections with MDR pathogens.',
    definition: 'Last-resort antibiotics. These should be reserved for the treatment of confirmed or suspected infections due to multi-drug-resistant (MDR) organisms and tailored to specific highly resistant pathogens.',
    classes: [
      ['Polymyxins', 'Colistin, Polymyxin B'],
      ['Oxazolidinones', 'Linezolid, Tedizolid'],
      ['Lipopeptides', 'Daptomycin'],
      ['Glycylcyclines', 'Tigecycline'],
      ['Newer Beta-lactam/Inhibitors', 'Ceftazidime/avibactam, Meropenem/vaborbactam, Ceftolozane/tazobactam'],
      ['Siderophore Cephalosporins', 'Cefiderocol'],
      ['Others', 'Fosfomycin (IV), Minocycline (IV), Plazomicin, Eravacycline, Omadacycline'],
    ],
    drugs: awareDrugs('Reserve'),
  },
};

export const awareNotRecommended = 'The WHO also includes a fourth "Not Recommended" category consisting of fixed-dose combinations of multiple broad-spectrum antibiotics that lack evidence-based clinical indications and carry a high risk of driving resistance (e.g., Cefixime + Ofloxacin or Ampicillin + Cloxacillin).';

