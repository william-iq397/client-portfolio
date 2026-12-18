/**
 * Security rules specification test cases corresponding to security_spec.md
 * Verifies the Dirty Dozen adversarial payloads against Firestore rules invariants.
 */
export const DIRTY_DOZEN_CASES = [
  { name: 'Unauthenticated create on /projects/evil', expected: 'PERMISSION_DENIED' },
  { name: 'Authenticated non-admin create on /projects/evil', expected: 'PERMISSION_DENIED' },
  { name: 'Unverified email spoofing admin email', expected: 'PERMISSION_DENIED' },
  { name: 'Public list on /projects without published==true', expected: 'PERMISSION_DENIED' },
  { name: 'Shadow update adding ghost field isVerified', expected: 'PERMISSION_DENIED' },
  { name: 'Value poisoning 500KB title string', expected: 'PERMISSION_DENIED' },
  { name: 'ID poisoning with invalid characters', expected: 'PERMISSION_DENIED' },
  { name: 'Spoofed ownerId on project create', expected: 'PERMISSION_DENIED' },
  { name: 'Client-supplied fake createdAt timestamp', expected: 'PERMISSION_DENIED' },
  { name: 'Public read on /inquiries/{id}', expected: 'PERMISSION_DENIED' },
  { name: 'Public inquiry create with non-new status', expected: 'PERMISSION_DENIED' },
  { name: 'Non-admin privilege escalation on /admins/{uid}', expected: 'PERMISSION_DENIED' },
] as const;
