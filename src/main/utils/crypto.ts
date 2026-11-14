import crypto from 'node:crypto'

const KEY_LENGTH = 64

/**
 * Hash a plain text string using Node.js built-in scrypt with a random 16-byte salt.
 * Returns stored string format: `salt:derivedKey` (both hex encoded).
 */
export function hashSecret(secret: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex')
    crypto.scrypt(secret, salt, KEY_LENGTH, (err, derivedKey) => {
      if (err) return reject(err)
      resolve(`${salt}:${derivedKey.toString('hex')}`)
    })
  })
}

/**
 * Verify a plain text string against a stored `salt:derivedKey` hash using timingSafeEqual.
 */
export function verifySecret(secret: string, storedHash: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const parts = storedHash.split(':')
    if (parts.length !== 2) return resolve(false)

    const [salt, key] = parts
    const keyBuffer = Buffer.from(key, 'hex')

    crypto.scrypt(secret, salt, KEY_LENGTH, (err, derivedKey) => {
      if (err) return reject(err)
      if (keyBuffer.length !== derivedKey.length) {
        return resolve(false)
      }
      resolve(crypto.timingSafeEqual(keyBuffer, derivedKey))
    })
  })
}

/**
 * Generate a cryptographically secure 16-character recovery code formatted as XXXX-XXXX-XXXX-XXXX.
 */
export function generateRecoveryCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // ambiguous chars omitted (0/O, 1/I)
  const bytes = crypto.randomBytes(16)
  let code = ''
  for (let i = 0; i < 16; i++) {
    code += chars[bytes[i] % chars.length]
    if ((i + 1) % 4 === 0 && i !== 15) {
      code += '-'
    }
  }
  return code
}
