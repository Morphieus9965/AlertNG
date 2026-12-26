import supabase from './db-client.js';
import crypto from 'crypto';
import { secureApi, validate } from './_security.js';

const MAGIC = {
  'image/jpeg': [/^\/9j\//],
  'image/png': [/^iVBOR/],
  'image/webp': [/^UklGR/],
};

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

const schema = {
  fileName: { type: 'string', required: true, maxLen: 200 },
  fileBase64: { type: 'string', required: true, maxLen: 5_600_000 },
  contentType: { type: 'enum', required: true, values: Object.keys(MAGIC) },
};

async function handler(req, res) {
  const b = validate(schema, req.body);

  // Magic-byte sniffing: declared contentType must match the actual payload signature.
  const sigs = MAGIC[b.contentType] || [];
  if (!sigs.some((re) => re.test(b.fileBase64.slice(0, 16)))) {
    return res.status(422).json({ error: 'Validation failed', details: ['payload signature does not match declared content type'] });
  }

  // Server-generated storage key (client filename is never trusted)
  const ext = EXT[b.contentType];
  const path = `sightings/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const buffer = Buffer.from(b.fileBase64, 'base64');
  if (buffer.length > 4_200_000) return res.status(413).json({ error: 'File too large (max ~4MB after compression)' });

  const { error } = await supabase.storage
    .from('uploads')
    .upload(path, buffer, { contentType: b.contentType, upsert: false, cacheControl: '31536000' });
  if (error) throw error;

  const { data: urlData } = supabase.storage.from('uploads').getPublicUrl(path);
  return res.status(200).json({ url: urlData.publicUrl, path });
}

export default secureApi(handler, {
  methods: ['POST'],
  scope: 'upload',
  limitByMethod: { POST: 8 },
  windowByMethod: { POST: 600000 },
  ipCeiling: 240,
  maxBody: 6_000_000,
});
