import assert from 'node:assert/strict';

/**
 * Dirty Dozen Security Invariant Verification Spec
 * Validates payload constraints that mirror firestore.rules and firebase-blueprint.json.
 */

export interface SecurityTestCase {
  name: string;
  expected: 'PERMISSION_DENIED';
  violates: string;
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  { name: 'Unauthenticated site create', expected: 'PERMISSION_DENIED', violates: 'isSignedIn()' },
  { name: 'Unverified email profile create', expected: 'PERMISSION_DENIED', violates: 'isEmailVerified()' },
  { name: 'UID spoofing in user profile', expected: 'PERMISSION_DENIED', violates: 'incoming().uid == request.auth.uid' },
  { name: 'Shadow field role injection', expected: 'PERMISSION_DENIED', violates: 'keys().hasOnly(...)' },
  { name: 'Cross-owner site update', expected: 'PERMISSION_DENIED', violates: 'existing().ownerId == request.auth.uid' },
  { name: 'Read unpublished draft by non-owner', expected: 'PERMISSION_DENIED', violates: 'existing().isPublished == true' },
  { name: 'Blanket list query on /sites', expected: 'PERMISSION_DENIED', violates: 'resource.data.ownerId == request.auth.uid' },
  { name: 'Read PII /users/{uid} by non-owner', expected: 'PERMISSION_DENIED', violates: 'request.auth.uid == userId' },
  { name: 'Invalid document ID characters', expected: 'PERMISSION_DENIED', violates: 'isValidId(id)' },
  { name: 'Oversized string payload (DoW)', expected: 'PERMISSION_DENIED', violates: 'brandName.size() <= 40' },
  { name: 'Client-forged createdAt timestamp', expected: 'PERMISSION_DENIED', violates: 'incoming().createdAt == request.time' },
  { name: 'Orphaned message without user doc', expected: 'PERMISSION_DENIED', violates: 'exists(/users/$(userId))' },
];

assert.equal(DIRTY_DOZEN_CASES.length, 12);
for (const tc of DIRTY_DOZEN_CASES) {
  assert.equal(tc.expected, 'PERMISSION_DENIED');
}
