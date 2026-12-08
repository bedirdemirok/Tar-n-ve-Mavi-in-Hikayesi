# Security Specification — Birgül & Bedir Ortak Anı Defteri

## 1. Data Invariants
1. **Strict Single-Owner Write Gate**: Only the verified Google account `demirokbedir@gmail.com` (`request.auth.token.email_verified == true` and `ownerId == request.auth.uid`) may create, update, or delete any archive document or subcollection item. No third party or signed-out visitor can mutate archive content.
2. **PII Isolation & Public Read-Only Projection**: Private owner metadata (`ownerEmail`, plaintext `pinCode`) lives solely in `/journals/{journalId}` with zero public access. Public shared links read exclusively from `/publicJournals/{journalId}` (`isPublic == true`) and its public subcollections (`memories`, `capsules`, `milestones`, `bucketList`, `weddingTasks`, `loveNotes`, `coupons`, `songs`, `dictionary`, `visitedPlaces`), using a SHA-256 `pinHash` for the client-side "Özel Bölüm" PIN gate.
3. **Immutable Identity & Server Timestamps**: `ownerId`, `ownerEmail`, `authorId`, and `createdAt` are immutable once written; `createdAt` and `updatedAt` must equal `request.time`.
4. **Anonymous Visit Telemetry & Visitor Suggestion Privacy**: Visitors may append bounded, non-PII visit summary documents to `/publicJournals/{journalId}/visits/{visitId}` (`visitedAt == request.time`, no email/name/IP fields) and bounded suggestion notes to `/publicJournals/{journalId}/visitorNotes/{noteId}` (`createdAt == request.time`, immutable after creation). Only the archive owner (`demirokbedir@gmail.com`) can read, list, or delete visit logs and visitor suggestion notes.
5. **Bounded Payloads & IDs**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string/number/date field enforces strict type and length limits.

## 2. "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated read** on private `/journals/{journalId}` -> Denied (`isBedirOwner()` fails).
2. **Non-owner write** on `/publicJournals/{journalId}/memories/{id}` even if signed in with a different verified Gmail -> Denied (`request.auth.token.email.lower() == 'demirokbedir@gmail.com'` fails).
3. **Unverified email spoofing** (`token.email == 'demirokbedir@gmail.com'`, `token.email_verified == false`) -> Denied (`isVerifiedUser()` fails).
4. **Ghost / shadow field injection** on `weddingTasks` (`{ ..., isAdmin: true }`) -> Denied (`keys().hasOnly(...)` fails).
5. **Author spoofing** on create (`{ authorId: 'other-uid', ... }`) -> Denied (`authorId == request.auth.uid` fails).
6. **Immutable field mutation** on update (`updateDoc` changing `authorId` or `createdAt`) -> Denied (`affectedKeys().hasOnly(...)` + equality check fails).
7. **Timestamp forgery** on visit log (`visitedAt: new Date(0)`) -> Denied (`visitedAt == request.time` fails).
8. **Path ID poisoning** (`memories/../../../etc` or >128 char doc ID) -> Denied (`isValidId()` fails).
9. **Denial-of-Wallet oversized string** (`story` > 4000 chars or `imageUrl` > 450KB or `visit.referrer` > 200 chars) -> Denied (`size()` guard fails).
10. **Visitor reading other visitors' logs** (`getDocs(collection(db, 'publicJournals/.../visits'))` unauthenticated) -> Denied (`allow get, list: if isBedirPublicJournalOwner(journalId)` fails).
11. **Visitor updating/tampering with visit logs** -> Denied (`allow update: if false`).
12. **Reading non-public projection doc** (`isPublic == false`) by unauthenticated user -> Denied (`existing().isPublic == true || isBedirOwner(existing())` fails).
