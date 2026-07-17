// src/controllers/meddoc.controller.js - IMPROVED VERSION
const { z } = require('zod');
const MedicalDoc = require('../models/MedicalDoc');
const { extractAsJson } = require('../services/llm/openai');
const { extractText } = require('../services/extractText');

const { parseAndNormalize } = require('../services/rules/prescriptionParser');
const { parseAndNormalizeHealthRecord } = require('../services/rules/healthRecordParser');


const DocZ = z.object({
  doc_type: z.string().optional(),
  patient: z.object({
    pet_name: z.string().optional(),
    species: z.string().optional(),
    owner_name: z.string().optional(),
  }).optional(),
  provider: z.object({
    clinic: z.string().optional(),
    doctor: z.string().optional(),
  }).optional(),
  date: z.string().optional(),
  items: z.array(z.object({
    name: z.string().optional(),
    dosage: z.string().optional(),
    frequency: z.string().optional(),
    duration: z.string().optional(),
    notes: z.string().optional(),
  })).optional(),
  vaccinations: z.array(z.object({
    name: z.string().optional(),
    date: z.string().optional(),
    lot: z.string().optional(),
    next_due: z.string().optional(),
  })).optional(),
  vitals: z.object({
    weight_kg: z.number().nullable().optional(),
  }).optional(),
  notes: z.string().optional(),
  chief_complaint: z.string().optional(),
  history: z.string().optional(),
  objective: z.string().optional(),
  assessment: z.string().optional(),
  plan: z.string().optional(),
  medications: z.array(z.object({
    name: z.string().optional(),
    dosage: z.string().optional(),
    frequency: z.string().optional(),
    duration: z.string().optional(),
    notes: z.string().optional(),
  })).optional(),
  treatments: z.array(z.string()).optional(),
  procedures: z.array(z.string()).optional(),
  diagnostics: z.array(z.string()).optional(),
  allergies: z.array(z.object({ name: z.string().optional() })).optional(),
  follow_up: z.string().optional(),
}).passthrough();

function normalizeKind(docType) {
  if (!docType || typeof docType !== 'string') return 'other';
  const t = docType.toLowerCase().trim().replace('medical history', 'medical_history');

  const allowed = new Set(['prescription','medical_history','vaccines','health_record','other']);
  if (allowed.has(t)) return t;

  if (t.includes('prescription')) return 'prescription';
  if (t.includes('medical_history') || t.includes('medical history')) return 'medical_history';
  if (t.includes('vaccine')) return 'vaccines';
  if (t.includes('health') && t.includes('record')) return 'health_record';
  return 'other';
}


function scoreParserResult(envelope) {
  if (!envelope?.data) return { score: 0, reason: 'No data' };
  
  const data = envelope.data;
  let score = 0;
  const reasons = [];

  
  const soapFields = ['chief_complaint', 'history', 'objective', 'assessment', 'plan'];
  const soapScore = soapFields.reduce((sum, field) => {
    if (data[field] && data[field].length > 10) return sum + 2; 
    if (data[field]) return sum + 1; 
    return sum;
  }, 0);

  if (soapScore > 0) {
    score += soapScore;
    reasons.push(`SOAP fields: ${soapScore}`);
  }

  
  const clinicalLists = ['treatments', 'procedures', 'diagnostics'];
  const listScore = clinicalLists.reduce((sum, field) => {
    return sum + (Array.isArray(data[field]) ? data[field].length : 0);
  }, 0);

  if (listScore > 0) {
    score += listScore;
    reasons.push(`Clinical lists: ${listScore}`);
  }

  
  const medScore = Array.isArray(data.medications) 
    ? data.medications.filter(m => m.name && m.dosage).length 
    : 0;
  
  if (medScore > 0) {
    score += medScore * 2; 
    reasons.push(`Medications: ${medScore}`);
  }

  
  let prescriptionScore = 0;
  if (Array.isArray(data.items) && data.items.length > 0) {
    
    const validItems = data.items.filter(item => {
      if (!item.name) return false;
      
      const suspicious = /scratching|shaking|noticed|ears:|heart|lungs|swab|culture|clean|apply|recheck|scheduled/i.test(item.name);
      
      const medicationLike = item.dosage || item.frequency || /mg|ml|tablet|drop|capsule/i.test(item.name);
      return !suspicious && medicationLike;
    });
    
    prescriptionScore = validItems.length;
  }

  if (prescriptionScore > 0) {
    score += prescriptionScore * 2;
    reasons.push(`Valid prescription items: ${prescriptionScore}`);
  }

  
  const vaxScore = Array.isArray(data.vaccinations) ? data.vaccinations.length : 0;
  if (vaxScore > 0) {
    score += vaxScore;
    reasons.push(`Vaccinations: ${vaxScore}`);
  }

  return { 
    score, 
    reason: reasons.join(', ') || 'No significant content',
    details: {
      soapScore,
      listScore,
      medScore,
      prescriptionScore,
      vaxScore
    }
  };
}

exports.uploadAndParse = async (req, res, next) => {
  try {
    if (!req.user?.id) return res.status(401).json({ error: 'Unauthorized' });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const userId = req.user.id;
    const pet = req.body?.pet ?? null;

    
    const text = await extractText(req.file.mimetype, req.file.buffer);

    
    const presEnv = parseAndNormalize(text);
    const hrEnv = parseAndNormalizeHealthRecord(text);

    
    const presResult = scoreParserResult(presEnv);
    const hrResult = scoreParserResult(hrEnv);

    console.log('[Parse] Prescription score:', presResult.score, `(${presResult.reason})`);
    console.log('[Parse] Health record score:', hrResult.score, `(${hrResult.reason})`);

    
    let envelope = hrResult.score > presResult.score ? hrEnv : presEnv;
    const chosenParser = hrResult.score > presResult.score ? 'health_record' : 'prescription';

    console.log(`[Parse] Chosen parser: ${chosenParser}`);

    
    const maxScore = Math.max(presResult.score, hrResult.score);
    if (maxScore < 3) {
      console.log('[Parse] Low confidence (<3). Calling LLM for extraction.');
      
      const llmResult = await extractAsJson({
        text,
        task: 'Extract veterinary medical information and return valid JSON. If unknown, use nulls or empty strings.',
        schemaExample: {
          doc_type: 'prescription|medical_history|vaccines|health_record|other',
          patient: { pet_name: '', species: '', owner_name: '' },
          provider: { clinic: '', doctor: '' },
          date: '',
          items: [{ name: '', dosage: '', frequency: '', duration: '', notes: '' }],
          vaccinations: [{ name: '', date: '', lot: '', next_due: '' }],
          vitals: { weight_kg: null },
          notes: '',
          chief_complaint: '',
          history: '',
          objective: '',
          assessment: '',
          plan: '',
          medications: [{ name: '', dosage: '', frequency: '', duration: '', notes: '' }],
          treatments: [],
          procedures: [],
          diagnostics: [],
          allergies: [{ name: '' }],
          follow_up: '',
        },
      });

      const json = typeof llmResult === 'string' ? JSON.parse(llmResult) : llmResult;
      const safe = DocZ.safeParse(json);
      if (!safe.success) {
        return res.status(422).json({ error: 'Invalid JSON from LLM', issues: safe.error.issues });
      }
      envelope = { kind: safe.data.doc_type, data: safe.data };
    }

    const kind = normalizeKind(envelope.kind || envelope.data?.doc_type);

    
    const doc = await MedicalDoc.create({
      owner: userId,
      pet,
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      extractedText: text,
      kind,
      data: envelope.data,
    });

    
    res.status(201).json({ id: doc._id, kind: doc.kind, data: doc.data });
  } catch (err) {
    if (err instanceof SyntaxError) {
      return res.status(422).json({ error: 'LLM did not return valid JSON string' });
    }
    if (err?.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    next(err);
  }
};

exports.listMine = async (req, res, next) => {
  try {
    const docs = await MedicalDoc.find({ owner: req.user.id })
      .select('-extractedText')
      .sort({ createdAt: -1 });
    res.json(docs);
  } catch (err) {
    next(err);
  }
};

exports.getOne = async (req, res, next) => {
  try {
    const doc = await MedicalDoc.findOne({ _id: req.params.id, owner: req.user.id })
      .select('-extractedText');
    if (!doc) return res.status(404).json({ error: 'Not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
};

exports.removeOne = async (req, res, next) => {
  try {
    const r = await MedicalDoc.deleteOne({ _id: req.params.id, owner: req.user.id });
    if (!r.deletedCount) return res.status(404).json({ error: 'Not found' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
};

exports.updatePartial = async (req, res, next) => {
  try {
    const allowed = (({ pet, kind, data }) => ({ pet, kind, data }))(req.body || {});
    if (allowed.kind) allowed.kind = normalizeKind(allowed.kind);

    const doc = await MedicalDoc.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      { $set: allowed },
      { new: true }
    ).select('-extractedText');

    if (!doc) return res.status(404).json({ error: 'Not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
};


exports.deleteDoc = async (req, res, next) => {
  try {
    const deleted = await MedicalDoc.findOneAndDelete({
      _id: req.params.id,
      owner: req.user.id
    });

    if (!deleted) return res.status(404).json({ error: 'Health record not found' });
    res.json({ message: 'Health record deleted successfully', id: deleted._id });
  } catch (err) {
    next(err);
  }
};


// UPDATED: This method now returns ALL fields including extractedText
// This is specifically for the detailed viewer screen
exports.getDocById = async (req, res, next) => {
  try {
    // No .select() - return all fields including extractedText
    const doc = await MedicalDoc.findOne({
      _id: req.params.id,
      owner: req.user.id
    });

    if (!doc) {
      return res.status(404).json({ error: 'Health record not found' });
    }

    // Return complete document with all fields:
    // - _id
    // - owner
    // - pet
    // - filename
    // - mimeType
    // - size
    // - extractedText (full text)
    // - kind
    // - data (structured extracted data)
    // - createdAt
    // - updatedAt
    res.json(doc);
  } catch (err) {
    next(err);
  }
};


exports.getDocsByPet = async (req, res, next) => {
  try {
    const { petId } = req.query;
    if (!petId) return res.status(400).json({ error: 'petId is required' });

    const docs = await MedicalDoc.find({ owner: req.user.id, pet: petId })
      .select('-extractedText')
      .sort({ createdAt: -1 });

    res.json(docs);
  } catch (err) {
    next(err);
  }
};
