import { TablePassBundle } from '../types/tablepass';

const STORAGE_KEY_PLAIN = 'tablepass_studio_vault_v1';
const STORAGE_KEY_ENCRYPTED = 'tablepass_studio_vault_enc_v1';

interface EncryptedPayload {
  salt: string;
  iv: string;
  ciphertext: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(pin: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(pin),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export function hasEncryptedVault(): boolean {
  try {
    return Boolean(localStorage.getItem(STORAGE_KEY_ENCRYPTED));
  } catch {
    return false;
  }
}

export function savePlainVault(bundle: TablePassBundle): void {
  try {
    localStorage.setItem(STORAGE_KEY_PLAIN, JSON.stringify(bundle));
    localStorage.removeItem(STORAGE_KEY_ENCRYPTED);
  } catch {
    // Ignore storage quota errors in restricted frames
  }
}

export function loadPlainVault(): TablePassBundle | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PLAIN);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TablePassBundle;
    if (!parsed || !Array.isArray(parsed.profiles)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function saveEncryptedVault(bundle: TablePassBundle, pin: string): Promise<void> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(pin, salt);
  const encoded = new TextEncoder().encode(JSON.stringify(bundle));
  const encryptedBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    encoded
  );

  const payload: EncryptedPayload = {
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuf)),
  };

  localStorage.setItem(STORAGE_KEY_ENCRYPTED, JSON.stringify(payload));
  localStorage.removeItem(STORAGE_KEY_PLAIN);
}

export async function unlockEncryptedVault(pin: string): Promise<TablePassBundle> {
  const raw = localStorage.getItem(STORAGE_KEY_ENCRYPTED);
  if (!raw) {
    throw new Error('No encrypted vault found.');
  }
  const payload = JSON.parse(raw) as EncryptedPayload;
  const salt = base64ToBytes(payload.salt);
  const iv = base64ToBytes(payload.iv);
  const ciphertext = base64ToBytes(payload.ciphertext);
  const key = await deriveAesKey(pin, salt);

  const decryptedBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    ciphertext as BufferSource
  );
  const json = new TextDecoder().decode(decryptedBuf);
  const parsed = JSON.parse(json) as TablePassBundle;
  if (!parsed || !Array.isArray(parsed.profiles)) {
    throw new Error('Invalid vault structure.');
  }
  return parsed;
}

export function clearPersistedVault(): void {
  try {
    localStorage.removeItem(STORAGE_KEY_PLAIN);
    localStorage.removeItem(STORAGE_KEY_ENCRYPTED);
    sessionStorage.clear();
  } catch {
    // Ignore storage access errors
  }
}

export function downloadBundleJson(bundle: TablePassBundle): void {
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (bundle.brand.venueName || 'tablepass')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  a.href = url;
  a.download = `${slug || 'venue'}.wificard.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function parseBundleFile(file: File): Promise<TablePassBundle> {
  const text = await file.text();
  const parsed = JSON.parse(text) as TablePassBundle;
  if (!parsed || !Array.isArray(parsed.profiles) || !parsed.brand || !parsed.studio) {
    throw new Error('Invalid .wificard.json backup file.');
  }
  return parsed;
}
