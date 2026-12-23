export const validKey = (key) => typeof key === 'string' && /^[a-z0-9]{16,64}$/.test(key);

/** 秘密の値から、ほかの人に見せてよい名札を作る（他人になりすませないようにする）。 */
export async function publicId(key) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return [...new Uint8Array(hash).slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
