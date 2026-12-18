# Security Specification & Payload-First TDD

## Data Invariants
1. **Default-Deny Baseline**: Every path not explicitly matched is denied (`allow read, write: if false;`).
2. **Admin-Only Content Mutations**: Only authorized admin accounts (the primary studio admin UID `ovRcTWT5EhR6AVQiYSu7v2VK1Wu2`, or any user with a matching document in `/admins/{uid}`) can create, update, or delete projects, categories, media, siteSettings, homepageContent, and aboutContent.
3. **Draft Privacy**: Public visitors can only `get` or `list` projects where `resource.data.published == true`, and media where `resource.data.isPublic == true`. Queries without `published == true` are rejected by rules.
4. **PII Isolation**: `/users/{userId}` and `/inquiries/{inquiryId}` are readable only by the owner (for users) or verified admins (for both). Visitors can create `/inquiries/{inquiryId}` only with `status == 'new'`, valid field types, strict key allowlist, and server `request.time` timestamp.
5. **Immutable & Server Timestamps**: `createdAt` is immutable on update and must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update. `ownerId` cannot be spoofed or changed on update.
6. **Path ID & Payload Bounding**: All document IDs match `^[a-zA-Z0-9_-]+$` (`<= 128` chars), and all strings and arrays enforce strict `.size()` bounds.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated `create` on `/projects/evil` -> `PERMISSION_DENIED`
2. Authenticated non-admin `create` on `/projects/evil` -> `PERMISSION_DENIED`
3. Unverified email spoofing admin email (`email_verified: false`) -> `PERMISSION_DENIED`
4. Public `list` query on `/projects` without `where('published', '==', true)` -> `PERMISSION_DENIED`
5. Shadow update adding ghost field `isVerified: true` on `/projects/{id}` -> `PERMISSION_DENIED`
6. Value poisoning: 500KB string in `/projects/{id}.title` -> `PERMISSION_DENIED`
7. ID poisoning: `/projects/bad$id..slash` -> `PERMISSION_DENIED`
8. Spoofed `ownerId` on `/projects/{id}` create (`ownerId != request.auth.uid`) -> `PERMISSION_DENIED`
9. Client-supplied fake `createdAt` timestamp (`createdAt != request.time`) -> `PERMISSION_DENIED`
10. Public `get` or `list` on `/inquiries/{id}` -> `PERMISSION_DENIED`
11. Inquiry `create` with pre-set `status: 'reviewed'` -> `PERMISSION_DENIED`
12. Non-admin `create` on `/admins/{uid}` to escalate privileges -> `PERMISSION_DENIED`
