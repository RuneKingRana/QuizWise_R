import crypto from 'crypto';

const algorithm = 'aes-256-gcm';
const IV_LENGTH = 12; // recommended
const TAG_LENGTH = 16;

function getKeyFromEnv() {
  const secret = process.env.PRACTICE_TOKEN_SECRET;
  if (!secret) {
    return crypto.createHash('sha256').update('quizwise-default-practice-secret').digest();
  }
  const buf = Buffer.from(secret, 'base64');
  if (buf.length === 32) return buf;
  return crypto.createHash('sha256').update(secret).digest();
}

export function encryptPayload(payload: object) {
  const key = getKeyFromEnv();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(algorithm, key, iv, { authTagLength: TAG_LENGTH });
  const plain = Buffer.from(JSON.stringify(payload));
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();

  // Return base64-encoded token parts
  return [iv.toString('base64'), encrypted.toString('base64'), tag.toString('base64')].join('.');
}

export function decryptPayload(token: string) {
  const key = getKeyFromEnv();
  const [ivB64, encB64, tagB64] = token.split('.');
  if (!ivB64 || !encB64 || !tagB64) throw new Error('Invalid token format');

  const iv = Buffer.from(ivB64, 'base64');
  const encrypted = Buffer.from(encB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');

  const decipher = crypto.createDecipheriv(algorithm, key, iv, { authTagLength: TAG_LENGTH });
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  const obj = JSON.parse(decrypted.toString('utf-8'));
  return obj;
}