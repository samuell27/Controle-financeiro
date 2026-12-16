export async function hashPin(pin) {
  const normalized = String(pin).trim();
  const data = new TextEncoder().encode(`studio-unhas-v2::${normalized}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyPin(pin, storedHash) {
  if (!storedHash) return true;
  const candidate = await hashPin(pin);
  return candidate === storedHash;
}
