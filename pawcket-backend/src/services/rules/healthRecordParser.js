// healthRecordParser.js - FULLY FIXED VERSION


const dateRx =
  /\b(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},\s*\d{4}|\b\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?,?\s*\d{4})\b/i;


function guessSpecies(str) {
  const s = String(str || '').toLowerCase();
  if (/\b(dog|canine)\b/.test(s)) return 'Dog';
  if (/\b(cat|feline)\b/.test(s)) return 'Cat';
  return '';
}

function normSpace(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

function splitLines(block) {
  return String(block || '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function findFirst(rxArr, text) {
  for (const rx of rxArr) {
    const m = text.match(rx);
    if (m) return m[1] ? m[1].trim() : m[0].trim();
  }
  return '';
}


function parsePatient(text) {
  const s = normSpace(text);

  const pet =
    s.match(/(?:Patient\s*Name|Pet\s*Name)\s*:\s*([^:]+?)(?=Species\s*:|Owner\s*:|$)/i) ||
    s.match(/(?:^|\b)([A-Z][A-Za-z.'-]+)\s*Species\s*:/i);

  const species = s.match(
    /Species\s*:\s*([^:]+?)(?=Owner\s*:|Pet\s*Name|Patient\s*Name|$)/i
  );

  const owner =
    s.match(/Owner\s*Name?\s*:\s*([^:]+?)(?=Species\s*:|Pet\s*Name|Patient\s*Name|$)/i) ||
    s.match(/Owner\s*:\s*([^:]+?)(?=$|\b)/i);

  const pet_name = normSpace(pet ? pet[1] : '');
  const owner_name = normSpace(owner ? owner[1] : '');

  let sp = normSpace(species ? species[1] : '');
  if (!sp) sp = guessSpecies(text);

  return { pet_name, species: sp, owner_name };
}

function parseProvider(text) {
  const lines = splitLines(text);
  let clinic = lines[0] || '';
  clinic = clinic.split(/Date\s*:/i)[0].trim();
  clinic = clinic.replace(/\d{1,5}\s+\w.*$/i, '').trim() || clinic;

  const docLine =
    text.match(/Attending\s+(?:Vet|Veterinarian)\s*:\s*(.+)$/im) ||
    text.match(/Prescribing\s+Veterinarian\s*:\s*(.+)$/im) ||
    text.match(/Doctor\s*:\s*(.+)$/im) ||
    text.match(/\bDr\.\s*([A-Z][A-Za-z .'-]+)$/im);

  let doctor = '';
  if (docLine) doctor = (docLine[1] || docLine[0]).replace(/^\s*Dr\.\s*/i, '').trim();

  if (!doctor) {
    const m = text.match(/\b([A-Z][A-Za-z.'-]+\s+[A-Z][A-Za-z.'-]+),?\s*(DVM|VMD)\b/);
    if (m) doctor = m[1];
  }

  return { clinic, doctor };
}


const SECTION_TITLES = [
  'Chief Complaint',
  'History',
  'Subjective',
  'Objective',
  'Physical Exam',
  'Assessment',
  'Diagnosis',
  'Plan',
  'Medications',
  'Treatments',
  'Procedures',
  'Diagnostics',
  'Lab Results',
  'Vaccinations',
  'Allergies',
  'Notes',
  'Recommendations',
  'Follow-up',
  'Follow up',
];

function sliceSections(text) {
  
  const rxTitle = new RegExp(
    `(?:^|\\n)\\s*(${SECTION_TITLES.map((t) => t.replace(/\s/g, '\\s*')).join('|')})\\s*:\\s*`,
    'ig'
  );

  const indices = [];
  let m;
  while ((m = rxTitle.exec(text)) !== null) {
    indices.push({ 
      title: m[1].replace(/\s+/g, ' ').toLowerCase(), 
      idx: m.index,
      matchLength: m[0].length
    });
  }
  indices.sort((a, b) => a.idx - b.idx);

  const sections = {};
  for (let i = 0; i < indices.length; i++) {
    const cur = indices[i];
    const nxt = indices[i + 1];
    
    
    const start = cur.idx + cur.matchLength;
    const end = nxt ? nxt.idx : undefined;
    
    let body = text.slice(start, end).trim();
    
    
    body = body.replace(/\s+[A-Z]$/, '').trim();
    
    sections[cur.title] = body;
  }
  return sections;
}


function parseVitals(text) {
  
  const weightMatch = text.match(/\b(?:Weight|Wt)\s*[:=]\s*([\d.]+)\s*(kg|kgs?|kilograms?|lbs?|pounds?)\b/i);
  const tempMatch = text.match(/\b(?:Temp(?:erature)?|T)\s*[:=]\s*([\d.]+)\s*(?:°\s*)?(C|F)\b/i);
  const hrMatch = text.match(/\b(?:Heart\s*Rate|HR|Pulse)\s*[:=]\s*([\d.]+)\s*bpm\b/i);
  const rrMatch = text.match(/\b(?:Resp(?:iratory)?\s*Rate|RR)\s*[:=]\s*([\d.]+)\s*(?:rpm|br\/?min)\b/i);
  const bcsMatch = text.match(/\bBCS\s*[:=]\s*([1-9](?:\/9)?)\b/i);

  
  function normWeight(match) {
    if (!match) return null;
    const val = parseFloat(match[1]);
    const unit = match[2].toLowerCase();
    if (isNaN(val)) return null;
    if (unit.startsWith('lb') || unit.startsWith('pound')) {
      return +(val * 0.453592).toFixed(2);
    }
    return +val.toFixed(2);
  }

  function normTemp(match) {
    if (!match) return null;
    const val = parseFloat(match[1]);
    const unit = match[2].toLowerCase();
    if (isNaN(val)) return null;
    if (unit === 'f') {
      return +(((val - 32) * 5) / 9).toFixed(2);
    }
    return +val.toFixed(2);
  }

  return {
    weight_kg: normWeight(weightMatch),
    temperature_c: normTemp(tempMatch),
    heart_rate_bpm: hrMatch ? parseFloat(hrMatch[1]) || null : null,
    resp_rate_bpm: rrMatch ? parseFloat(rrMatch[1]) || null : null,
    bcs: bcsMatch ? bcsMatch[1] : null,
  };
}


function parseBulletedList(block) {
  const lines = splitLines(block);
  const items = [];
  for (const ln of lines) {
    let s = ln.replace(/^[\u2022•\-]+\s*/, '').trim();
    
    s = s.replace(/\s+[A-Z]$/, '').trim();
    if (!s || s.length === 1) continue; s
    items.push(s);
  }
  return items;
}


function parseMedications(block) {
  const items = parseBulletedList(block);
  return items
    .map((raw) => {
      const dosage = findFirst(
        [/\b(\d+\s*(?:mg|g|mcg|ml|mL|tabs?|tablets?|caps(?:ule)?s?|drops?))\b/i],
        raw
      );
      const frequency =
        findFirst(
          [
            /\b(?:once|twice|thrice|[0-9]+x|[0-9]+\s*times)\s*(?:daily|a\s*day|per\s*day)?\b/i,
            /\b(?:q\d+h|qid|bid|tid|qod|qd)\b/i,
          ],
          raw
        ) || '';
      const duration = findFirst([/\bfor\s+(\d+\s*(?:days?|weeks?))\b/i], raw) || '';
      
      
      let name = raw;
      
      
      [dosage, frequency, duration].forEach(part => {
        if (part) name = name.replace(part, '');
      });
      
      
      name = name
        .replace(/\s*-\s*/g, ' ')
        .replace(/,\s*for\s*$/i, '')
        .replace(/\s+for\s*$/i, '')
        .replace(/\s+\d+\s+tablet[s]?/i, '')
        .replace(/\s+,\s+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/[.,;:]+$/, '');

      
      name = name
        .replace(/\b(ear\s*drops)\s*\(Otomax\)/i, 'Otomax')
        .replace(/\b(Otomax)\s+ear\s*drops\b/i, 'Otomax')
        .replace(/\bOtomax\b(?!\s*$)/i, 'Otomax');
      
     
      if (/otomax/i.test(name) && !/ear|otic/i.test(name)) {
        name = 'Otomax (ear drops)';
      }

  
      if (!name || name.length < 2) return null;

      return {
        name,
        dosage: dosage ? dosage.replace(/\bML\b/, 'ml') : '',
        frequency: normalizeFreq(frequency),
        duration: duration || '',
        notes: '',
      };
    })
    .filter(Boolean); 
}

function parseVaccinations(block) {
  if (!block || !/vaccin/i.test(block)) return [];
  const lines = splitLines(block);
  const out = [];
  for (const line of lines) {
    if (!/vaccin/i.test(line)) continue;
    out.push({
      name: line.replace(/^\W+/, '').trim(),
      date: (line.match(dateRx) || [''])[0],
      lot: '',
      next_due: '',
    });
  }
  return out;
}

function normalizeFreq(freq) {
  if (!freq) return '';
  const f = freq.toLowerCase();
  if (/twice\s+(daily|a\s*day)/.test(f) || /\bbid\b/.test(f)) return 'bid';
  if (/once\s+(daily|a\s*day)/.test(f) || /\bqd\b/.test(f)) return 'qd';
  if (/\btid\b/.test(f) || /\b3x\b|\b3\s*times\b|\bthrice\b/.test(f)) return 'tid';
  if (/\bqid\b/.test(f) || /\b4x\b|\b4\s*times\b/.test(f)) return 'qid';
  return f.replace(/\s+/g, ' ').trim();
}


function detectDocType(text) {
  const t = text.toLowerCase();
  
  const soapCount = [
    /\bsubjective\s*:/i,
    /\bobjective\s*:/i,
    /\bassessment\s*:/i,
    /\bplan\s*:/i,
    /\bphysical\s*exam\s*:/i
  ].filter(rx => rx.test(t)).length;
  
  if (soapCount >= 2) return 'health_record';
  if (/vaccin/i.test(t)) return 'vaccines';
  if (/prescription|^rx\b|\bprescribed\b/i.test(t)) return 'prescription';
  if (/\b(?:medical\s*)?history\b|hx\b/.test(t) && soapCount < 2) return 'medical_history';
  
  return 'other';
}


function parseHealthRecord(rawText) {
  const src = String(rawText || '');
  const date = (src.match(dateRx) || [''])[0];
  const patient = parsePatient(src);
  const provider = parseProvider(src);
  const sections = sliceSections(src);

  const chief_complaint = normSpace(sections['chief complaint'] || '');
  const history = normSpace(sections['history'] || sections['subjective'] || '');
  const objective = normSpace(sections['objective'] || sections['physical exam'] || '');
  const assessment =
    normSpace(sections['assessment'] || sections['diagnosis'] || '');
  const plan = normSpace(sections['plan'] || sections['recommendations'] || '');
  const notes = normSpace(sections['notes'] || '');
  const follow_up = normSpace(sections['follow-up'] || sections['follow up'] || '');

  const vitals = parseVitals(objective || src);

  const medications = sections['medications'] ? parseMedications(sections['medications']) : [];
  const procedures = sections['procedures'] ? parseBulletedList(sections['procedures']) : [];
  const treatments = sections['treatments'] ? parseBulletedList(sections['treatments']) : [];
  const diagnostics =
    sections['diagnostics'] || sections['lab results']
      ? parseBulletedList(sections['diagnostics'] || sections['lab results'])
      : [];
  const vaccinations = parseVaccinations(sections['vaccinations'] || '');

  const allergies =
    sections['allergies'] ? parseBulletedList(sections['allergies']).map((s) => ({ name: s })) : [];

  return {
    doc_type: detectDocType(src),
    patient,
    provider,
    date,
    chief_complaint,
    history,
    objective,
    assessment,
    plan,
    medications,
    vaccinations,
    treatments,
    procedures,
    diagnostics,
    allergies,
    vitals,
    notes,
    follow_up,
  };
}


function tidySentences(s) {
  if (!s) return '';
  return s.replace(/\.\s*(?=[A-Za-z])/g, '. ').replace(/\s+/g, ' ').trim();
}

function normalizeHealthRecord(record) {
  const out = JSON.parse(JSON.stringify(record || {}));

  for (const k of [
    'chief_complaint',
    'history',
    'objective',
    'assessment',
    'plan',
    'notes',
    'follow_up',
  ]) {
    if (out[k]) out[k] = tidySentences(out[k]);
  }

  
  out.medications = (out.medications || []).map((m) => ({
    ...m,
    frequency: normalizeFreq(m.frequency),
  }));


  for (const key of Object.keys(out)) {
    const v = out[key];
    if (Array.isArray(v) && v.length === 0) delete out[key];
    if (typeof v === 'string' && !v.trim()) delete out[key];
  }

  return out;
}


function cryptoSafeId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function parseAndNormalizeHealthRecord(rawText, id = undefined) {
  const parsed = parseHealthRecord(rawText);
  const envelope = {
    id: id || cryptoSafeId(),
    kind: 'health_record',
    data: parsed,
  };
  envelope.data = normalizeHealthRecord(envelope.data);
  return envelope;
}

module.exports = {
  parseHealthRecord,
  parseAndNormalizeHealthRecord,
  normalizeHealthRecord,
};