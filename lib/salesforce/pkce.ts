import crypto from 'crypto';

/**
 * Generate a code verifier for PKCE (Proof Key for Code Exchange)
 * @returns A random string between 43-128 characters
 */
export function generateCodeVerifier(): string {
  return crypto.randomBytes(32).toString('base64url');
}

/**
 * Generate a code challenge from a code verifier
 * @param verifier The code verifier
 * @returns Base64url encoded SHA256 hash of the verifier
 */
export function generateCodeChallenge(verifier: string): string {
  const hash = crypto.createHash('sha256').update(verifier).digest();
  return hash.toString('base64url');
}
