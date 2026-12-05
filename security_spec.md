# Skybo Firestore Security Specification

## 1. Data Invariants

1. **Identity Isolation**: Users may only read, create, or update their own `/users/{userId}` document when `request.auth.uid == userId` and `request.auth.token.email_verified == true`. List queries on `/users` are strictly forbidden.
2. **Owner-Bound Website Edits**: A `/sites/{siteId}` document can only be created when `siteId == request.auth.uid` and `ownerId == request.auth.uid`. Only the owner can update or delete it, and `ownerId` and `createdAt` are immutable.
3. **Zero PII in Publicly Viewable Sites**: `/sites/{siteId}` contains no email, phone, or private account fields. Only documents with `isPublished == true` can be fetched via `get` by non-owners; `list` on `/sites` is strictly restricted to `resource.data.ownerId == request.auth.uid`.
4. **Master Gate on User Messages**: Messages under `/users/{userId}/messages/{messageId}` require the parent `/users/{userId}` document to exist (`exists(...)`), require `request.auth.uid == userId`, enforce `ownerId == request.auth.uid`, and disallow arbitrary updates (`allow update: if false`).
5. **Server Timestamp Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time` on creation, and `updatedAt` must equal `request.time` on updates.
6. **Strict Schema & Bounds**: Every write validates required/allowed keys via `keys().hasAll(...) && keys().hasOnly(...)` and enforces `.size()` limits on every string.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unauthenticated Site Creation**: Anonymous request creating `/sites/attacker` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Signed-in user with `email_verified: false` attempting to create `/users/{uid}` -> `PERMISSION_DENIED`.
3. **UID Spoofing on Profile**: User A (`uidA`) writing `/users/uidB` or setting `uid: "uidB"` inside `/users/uidA` -> `PERMISSION_DENIED`.
4. **Shadow Ghost Field Injection**: User A adding `isAdmin: true` or `role: "admin"` to `/users/uidA` or `/sites/uidA` -> `PERMISSION_DENIED` via `keys().hasOnly(...)`.
5. **Cross-Owner Site Hijack**: User B updating `/sites/uidA` or setting `ownerId: "uidB"` -> `PERMISSION_DENIED`.
6. **Unpublished Draft Scraping**: User B calling `get` on `/sites/uidA` where `isPublished == false` -> `PERMISSION_DENIED`.
7. **Blanket Collection List**: User B calling `list` on `/sites` without `where('ownerId', '==', uidB)` -> `PERMISSION_DENIED`.
8. **PII Directory Enumeration**: User B calling `list` or `get` on `/users/uidA` -> `PERMISSION_DENIED`.
9. **ID Poisoning Attack**: Writing a document with a 300-character or slash-containing `siteId` / `messageId` -> `PERMISSION_DENIED` via `isValidId()`.
10. **Denial of Wallet Payload**: Writing a 50KB `brandName` or `heroHeadlineLine1` string in `/sites/{siteId}` -> `PERMISSION_DENIED` via `.size()` caps.
11. **Backdated Timestamp Tampering**: Client supplying a custom `createdAt` or `updatedAt` instead of `serverTimestamp()` (`request.time`) -> `PERMISSION_DENIED`.
12. **Orphaned Message Injection**: Creating `/users/uidA/messages/msg1` without an existing `/users/uidA` profile or by User B -> `PERMISSION_DENIED`.
