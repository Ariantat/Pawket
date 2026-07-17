// src/services/llm/openai.js
const { z } = require('zod');
const { parseMedical } = require('../rules/prescriptionParser');
const { parseHealthRecord } = require('../rules/healthRecordParser');

let client = null;

const DocSchema = z
  .object({
    doc_type: z.string().optional(),
    patient: z
      .object({
        pet_name: z.string().nullable().optional(),
        species: z.string().nullable().optional(),
        owner_name: z.string().nullable().optional(),
      })
      .nullable()
      .optional(),
    provider: z
      .object({
        clinic: z.string().nullable().optional(),
        doctor: z.string().nullable().optional(),
      })
      .nullable()
      .optional(),
    date: z.string().nullable().optional(),
    items: z
      .array(
        z.object({
          name: z.string().nullable().optional(),
          dosage: z.string().nullable().optional(),
          frequency: z.string().nullable().optional(),
          duration: z.string().nullable().optional(),
          notes: z.string().nullable().optional(),
        })
      )
      .nullable()
      .optional(),
    vaccinations: z
      .array(
        z.object({
          name: z.string().nullable().optional(),
          date: z.string().nullable().optional(),
          lot: z.string().nullable().optional(),
          next_due: z.string().nullable().optional(),
        })
      )
      .nullable()
      .optional(),
    vitals: z
      .object({
        weight_kg: z.number().nullable().optional(),
      })
      .nullable()
      .optional(),
    notes: z.string().nullable().optional(),
    chief_complaint: z.string().nullable().optional(),
    history: z.string().nullable().optional(),
    objective: z.string().nullable().optional(),
    assessment: z.string().nullable().optional(),
    plan: z.string().nullable().optional(),
    medications: z
      .array(
        z.object({
          name: z.string().nullable().optional(),
          dosage: z.string().nullable().optional(),
          frequency: z.string().nullable().optional(),
          duration: z.string().nullable().optional(),
          notes: z.string().nullable().optional(),
        })
      )
      .nullable()
      .optional(),
    treatments: z.array(z.string()).nullable().optional(),
    procedures: z.array(z.string()).nullable().optional(),
    diagnostics: z.array(z.string()).nullable().optional(),
    allergies: z.array(z.object({ name: z.string().nullable().optional() })).nullable().optional(),
    follow_up: z.string().nullable().optional(),
  })
  .strict();

const jsonSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    doc_type: { type: 'string' },
    patient: {
      type: 'object',
      additionalProperties: false,
      properties: {
        pet_name: { type: ['string', 'null'] },
        species: { type: ['string', 'null'] },
        owner_name: { type: ['string', 'null'] },
      },
      required: [],
    },
    provider: {
      type: 'object',
      additionalProperties: false,
      properties: {
        clinic: { type: ['string', 'null'] },
        doctor: { type: ['string', 'null'] },
      },
      required: [],
    },
    date: { type: ['string', 'null'] },
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          name: { type: ['string', 'null'] },
          dosage: { type: ['string', 'null'] },
          frequency: { type: ['string', 'null'] },
          duration: { type: ['string', 'null'] },
          notes: { type: ['string', 'null'] },
        },
        required: [],
      },
    },
    vaccinations: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          name: { type: ['string', 'null'] },
          date: { type: ['string', 'null'] },
          lot: { type: ['string', 'null'] },
          next_due: { type: ['string', 'null'] },
        },
        required: [],
      },
    },
    vitals: {
      type: 'object',
      additionalProperties: false,
      properties: {
        weight_kg: { type: ['number', 'null'] },
      },
      required: [],
    },
    notes: { type: ['string', 'null'] },
    chief_complaint: { type: ['string', 'null'] },
    history: { type: ['string', 'null'] },
    objective: { type: ['string', 'null'] },
    assessment: { type: ['string', 'null'] },
    plan: { type: ['string', 'null'] },
    medications: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          name: { type: ['string', 'null'] },
          dosage: { type: ['string', 'null'] },
          frequency: { type: ['string', 'null'] },
          duration: { type: ['string', 'null'] },
          notes: { type: ['string', 'null'] },
        },
        required: [],
      },
    },
    treatments: { type: 'array', items: { type: 'string' } },
    procedures: { type: 'array', items: { type: 'string' } },
    diagnostics: { type: 'array', items: { type: 'string' } },
    allergies: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          name: { type: ['string', 'null'] },
        },
        required: [],
      },
    },
    follow_up: { type: ['string', 'null'] },
  },
  required: [],
};

function getClient() {
  const key = process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_PAWKET || null;
  if (!key) return null;

  if (!client) {
    const OpenAI = require('openai');
    client = new OpenAI({ apiKey: key });
  }
  return client;
}

function clampText(text, max = 12000, tail = 2000) {
  if (!text || typeof text !== 'string') return '';
  if (text.length <= max) return text;
  const head = text.slice(0, max - tail - 50);
  const end = text.slice(-tail);
  return `${head}\n\n...TRUNCATED FOR LLM...\n\n${end}`;
}

function scoreParsed(parsed) {
  if (!parsed) return 0;
  const medScore = Array.isArray(parsed.items) ? parsed.items.length : 0;
  const soapScore = ['chief_complaint', 'history', 'objective', 'assessment', 'plan'].reduce(
    (sum, k) => sum + (parsed[k] ? 1 : 0),
    0
  );
  return medScore + soapScore;
}

async function withRetry(fn, { attempts = 3, baseDelay = 500 } = {}) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const status = err?.status || err?.response?.status;
      const retriable = status === 429 || (status >= 500 && status < 600);
      if (!retriable || i === attempts - 1) break;
      const delay = baseDelay * Math.pow(2, i);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}

async function extractAsJson({ text, task, schemaExample }) {
  const useLLM = String(process.env.MEDDOC_USE_LLM || 'true').toLowerCase() !== 'false';
  const clampedText = clampText(text);

  // Heuristic: if the rule-based parser has enough signal, skip LLM to save cost/latency.
  const pres = parseMedical(clampedText);
  const hr = parseHealthRecord(clampedText);
  const baselineScore = Math.max(scoreParsed(pres), scoreParsed(hr));
  const minScoreForLLM = Number(process.env.MEDDOC_LLM_THRESHOLD || 2);
  const shouldSkipLLM = baselineScore >= minScoreForLLM;

  if (!useLLM || shouldSkipLLM) {
    if (!useLLM) console.warn('[LLM] Disabled by MEDDOC_USE_LLM=false; using fallback.');
    if (shouldSkipLLM) console.info('[LLM] Skipping LLM; parser score:', baselineScore);
    return fallbackJson(clampedText, pres, hr);
  }

  const c = getClient();
  if (!c) {
    console.warn('[LLM] No OpenAI API key provided. Using fallback parser.');
    return fallbackJson(clampedText, pres, hr);
  }

  const messages = [
    {
      role: 'system',
      content:
        'You extract structured veterinary data from text. Return ONLY JSON that matches the schema. No additional keys.',
    },
    {
      role: 'user',
      content: `${task}\n\n---\nSCHEMA (shape only):\n${JSON.stringify(
        schemaExample
      )}\n---\nTEXT:\n${clampedText}`,
    },
  ];

  const modelName = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const timeoutMs = Number(process.env.OPENAI_TIMEOUT_MS || 30000);

  try {
    const resp = await withRetry(async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      try {
        return await c.chat.completions.create(
          {
            model: modelName,
            temperature: 0,
            response_format: { type: 'json_schema', json_schema: { name: 'MedicalDoc', schema: jsonSchema } },
            messages,
          },
          { signal: controller.signal }
        );
      } finally {
        clearTimeout(timeout);
      }
    });

    const content = resp.choices?.[0]?.message?.content || '{}';
    const parsed = JSON.parse(content);
    const safe = DocSchema.safeParse(parsed);
    if (!safe.success) {
      console.warn('[LLM] Validation failed; using fallback. Reason:', safe.error.errors?.[0]?.message);
      return fallbackJson(clampedText, pres, hr);
    }
    return safe.data;
  } catch (err) {
    console.error('[LLM Error]', err?.message || err);
    return fallbackJson(clampedText, pres, hr);
  }
}

function fallbackJson(text, presParsed, hrParsed) {
  const pres = presParsed || parseMedical(text || '');
  const hr = hrParsed || parseHealthRecord(text || '');

  const presScore = pres?.items?.length || 0;
  const hrScore = ['chief_complaint', 'history', 'objective', 'assessment', 'plan'].reduce(
    (sum, k) => sum + (hr?.[k] ? 1 : 0),
    0
  );

  const parsed = hrScore >= presScore ? hr : pres;
  const chosen = hrScore >= presScore ? 'health_record' : 'prescription';
  console.info('[LLM] Using fallback parser:', chosen, 'scores -> pres:', presScore, 'hr:', hrScore);

  return {
    doc_type: parsed.doc_type || 'other',
    patient: parsed.patient || { pet_name: '', species: '', owner_name: '' },
    provider: parsed.provider || { clinic: '', doctor: '' },
    date: parsed.date || '',
    items:
      Array.isArray(parsed.items) && parsed.items.length
        ? parsed.items
        : [{ name: '', dosage: '', frequency: '', duration: '', notes: '' }],
    vaccinations: Array.isArray(parsed.vaccinations) ? parsed.vaccinations : [],
    vitals: parsed.vitals || { weight_kg: null },
    notes: typeof parsed.notes === 'string' && parsed.notes ? parsed.notes : (text || '').slice(0, 4000),
    chief_complaint: parsed.chief_complaint || '',
    history: parsed.history || '',
    objective: parsed.objective || '',
    assessment: parsed.assessment || '',
    plan: parsed.plan || '',
    medications: parsed.medications || [],
    treatments: parsed.treatments || [],
    procedures: parsed.procedures || [],
    diagnostics: parsed.diagnostics || [],
    allergies: parsed.allergies || [],
    follow_up: parsed.follow_up || '',
  };
}

module.exports = { extractAsJson };
