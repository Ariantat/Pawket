// src/services/extractText.js
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const Tesseract = require('tesseract.js');
const sharp = require('sharp');

async function fromPDF(buffer) {
  const res = await pdfParse(buffer);
  return res.text || '';
}

async function fromDOCX(buffer) {
  const { value } = await mammoth.extractRawText({ buffer });
  return value || '';
}

async function fromImage(buffer) {
  const pre = await sharp(buffer).grayscale().normalize().toBuffer();
  const { data } = await Tesseract.recognize(pre, 'eng', { logger: () => {} });
  return data?.text || '';
}

async function extractText(mime, buffer) {
  if (mime === 'application/pdf') return fromPDF(buffer);
  if (
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mime === 'application/msword'
  )
    return fromDOCX(buffer);
  if (mime.startsWith('image/')) return fromImage(buffer);
  return buffer.toString('utf8');
}

module.exports = { extractText };
