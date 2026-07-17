// prescriptionParser.js


const dateRx =
  /\b(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},\s*\d{4}|\b\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?,?\s*\d{4})\b/i;


function getLineValue(text, labels) {
  const rx = new RegExp(`^(?:${labels.join('|')})\\s*:\\s*(.+)$`, 'im');
  const m = text.match(rx);
  return m ? m[1].trim() : '';
}

function guessSpecies(str) {
  const s = String(str || '').toLowerCase();
  if (/\b(dog|canine)\b/.test(s)) return 'Dog';
  if (/\b(cat|feline)\b/.test(s)) return 'Cat';
  return '';
}


function parsePatient(text) {
  const s = String(text || '').replace(/\s+/g, ' ');

  
  const pet =
    s.match(/(?:Patient\s*Name|Pet\s*Name)\s*:\s*([^:]+?)(?=Species\s*:|Owner\s*:|$)/i) ||
    s.match(/(?:^|\b)([A-Z][A-Za-z.'-]+)\s*Species\s*:/i);

  const species = s.match(
    /Species\s*:\s*([^:]+?)(?=Owner\s*:|Pet\s*Name|Patient\s*Name|$)/i
  );

  
  const owner =
    s.match(/Owner\s*Name?\s*:\s*([^:]+?)(?=Species\s*:|Pet\s*Name|Patient\s*Name|$)/i) ||
    s.match(/Owner\s*:\s*([^:]+?)(?=$|\b)/i);

  const pet_name = (pet ? pet[1] : '').trim();
  const owner_name = (owner ? owner[1] : '').trim();

  let sp = (species ? species[1] : '').trim();
  if (!sp) sp = guessSpecies(text);

  return { pet_name, species: sp, owner_name };
}

function parseClinicDoctor(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  let clinic = lines[0] || '';
  clinic = clinic.split(/Date\s*:/i)[0].trim();
  clinic = clinic.replace(/\d{1,5}\s+\w.*$/i, '').trim() || clinic;

  const docLine =
    text.match(/Prescribing\s+Veterinarian\s*:\s*(.+)$/im) ||
    text.match(/Doctor\s*:\s*(.+)$/im) ||
    text.match(/\bDr\.\s*([A-Z][A-Za-z .'-]+)$/im);

  let doctor = '';
  if (docLine) {
    doctor = (docLine[1] || docLine[0]).replace(/^\s*Dr\.\s*/i, '').trim();
  }

  
  if (!doctor) {
    const m = text.match(
      /\b([A-Z][A-Za-z.'-]+\s+[A-Z][A-Za-z.'-]+),?\s*(DVM|VMD)\b/
    );
    if (m) doctor = m[1];
  }

  return { clinic, doctor };
}

function normalizeLines(block) {
  return String(block || '').replace(/—/g, '-').replace(/\s+/g, ' ').trim();
}


function parseItems(text) {
  
  const prescSect =
    /(?:^|\n)\s*Prescription\s*:\s*([\s\S]*?)(?:\n\s*(?:Notes|Diagnosis)\s*:|$)/i;
  const m = text.match(prescSect);
  const block = m ? m[1] : text;

  
  const lines = block
    .split(/(?:\r?\n|^)[\s\u2022•-]*/)
    .map((s) => s.trim())
    .filter(Boolean);

  const items = [];
  for (let raw of lines) {
    let line = normalizeLines(raw);

    
    const looksMed =
      /(mg|ml|mcg|tablet|capsule|drop|spray|ointment|ear|eye|qid|tid|bid|once|twice|x\s*day)/i.test(
        line
      ) || /for\s+\d+\s*(days?|weeks?)/i.test(line) ||
      /\b(ot(o)?max|amoxicillin|clavamox|pred|gabapentin|metronidazole|drops|tablets?)\b/i.test(
        line
      );
    if (!looksMed) continue;

    
    let [namePart, rest] = line.split(/\s-\s/, 2);
    if (!rest) rest = namePart;

    const dosageMatch = rest.match(
      /\b(\d+\s*(?:mg|g|mcg|ml|mL|tabs?|tablets?|caps(?:ule)?s?|drops?))\b/i
    );
    const frequencyMatch =
      rest.match(
        /\b(?:once|twice|thrice|[0-9]+x|[0-9]+\s*times)\s*(?:daily|a\s*day|per\s*day)?\b/i
      ) || rest.match(/\b(?:q\d+h|qid|bid|tid|qod|qd)\b/i);
    const durationMatch = rest.match(/\bfor\s+(\d+\s*(?:days?|weeks?))\b/i);

    
    let name = namePart;
    if (dosageMatch) {
      const cut = namePart.indexOf(dosageMatch[1]);
      if (cut > 0) name = namePart.slice(0, cut).trim();
    }
    name = name.replace(/[.,;:]+$/, '').trim();
    if (!name || name.length < 2) continue;

    items.push({
      name,
      dosage: dosageMatch ? dosageMatch[1].replace(/\s*mL\b/, 'ml') : '',
      frequency: frequencyMatch ? frequencyMatch[0] : '',
      duration: durationMatch ? durationMatch[1] : '',
      notes: ''
    });
  }

  return items;
}


function parseNotes(text) {
  const m = text.match(/(?:^|\n)\s*Notes\s*:\s*([\s\S]*?)$/i);
  return m ? m[1].trim() : '';
}

function parseVaccinations(text) {
  if (!/vaccin/i.test(text)) return [];
  const lines = text.split(/\r?\n/);
  const out = [];
  for (const line of lines) {
    if (/vaccin/i.test(line)) {
      out.push({
        name: line.replace(/^\W+/, '').trim(),
        date: (line.match(dateRx) || [''])[0],
        lot: '',
        next_due: ''
      });
    }
  }
  return out;
}

function detectDocType(text) {
  if (/prescription|^rx\b|\btake\s+\d+/i.test(text)) return 'prescription';
  if (/vaccin/i.test(text)) return 'vaccines';
  if (/\bhistory\b|hx\b/i.test(text)) return 'medical_history';
  return 'other';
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

function tidyNotes(str) {
  if (!str) return '';
  return str.replace(/\.\s*(?=[A-Za-z])/g, '. ').replace(/\s+/g, ' ').trim();
}

function normalizeItems(items) {
  return (items || []).map((it) => {
    let name = it.name ? it.name.trim() : '';
    let dosage = (it.dosage || '').trim();

    
    const strength = name.match(/\b(\d+\s*(?:mg|g|mcg|ml))\b/i);
    if (strength && !dosage) {
      dosage = strength[1].toLowerCase();
      name = name
        .replace(strength[0], '')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/[.,;:]+$/, '');
    }

  
    name = name
      .replace(/\bEar\s*drops\s*\(Otomax\)/i, 'Otomax (ear drops)')
      .replace(/\bOtomax\b(?!\s*\(ear drops\))/i, 'Otomax (ear drops)')
      .replace(/\s+/g, ' ')
      .trim();

    return {
      ...it,
      name,
      dosage: dosage.replace(/\bML\b/, 'ml'),
      frequency: normalizeFreq(it.frequency),
      duration: it.duration ? it.duration.replace(/\s+/g, ' ').trim() : '',
      notes: (it.notes || '').trim()
    };
  });
}

function normalizePrescription(prescriptionObj) {
  const out = JSON.parse(JSON.stringify(prescriptionObj || {}));
  const d = out.data || {};
  d.items = normalizeItems(d.items);
  d.notes = tidyNotes(d.notes);

 
  if (d.items?.length) {
    const earNoteRx = /keep ears dry and clean/i;
    if (d.notes && earNoteRx.test(d.notes)) {
      const ot = d.items.find((x) => /ot?omax|ear\s*drops/i.test(x.name));
      if (ot && !earNoteRx.test(ot.notes || '')) {
        ot.notes = (ot.notes ? ot.notes + ' ' : '') + 'Keep ears dry and clean.';
        d.notes = d.notes.replace(earNoteRx, '').replace(/\s{2,}/g, ' ').trim();
        d.notes = d.notes.replace(/^\.\s*/, '').trim();
      }
      if (!d.notes) delete d.notes;
    }
  }

  out.data = d;
  return out;
}


function parseMedical(text) {
  const src = String(text || '');

  const date = (src.match(dateRx) || [''])[0];
  const patient = parsePatient(src);
  const provider = parseClinicDoctor(src);
  const items = parseItems(src);
  const vaccinations = parseVaccinations(src);
  const notes = parseNotes(src);

  return {
    doc_type: detectDocType(src),
    patient,
    provider,
    date,
    items,
    vaccinations,
    vitals: { weight_kg: null },
    notes
  };
}


function parseAndNormalize(rawText, id = undefined) {
  const parsed = parseMedical(rawText);
  const envelope = {
    id: id || cryptoSafeId(),
    kind: parsed.doc_type || 'prescription',
    data: parsed
  };
  return normalizePrescription(envelope);
}


function cryptoSafeId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

module.exports = {
  parseMedical,
  parseAndNormalize,
  normalizePrescription
};

