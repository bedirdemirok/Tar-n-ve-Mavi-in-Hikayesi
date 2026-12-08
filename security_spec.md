# Security Specification — Tarçın Ve Maviş Hikaye Arşivi

## 1. Data Invariants
1. **Master Gate Ownership**: A `/journals/{journalId}` document belongs to an `ownerId` (`request.auth.uid`, verified Google account) and optionally one invited partner (`partnerEmail` / `partnerId`). No third party may read, list, create, update, or delete the journal or any subcollection document.
2. **Subcollection Binding**: Every subcollection document (`memories`, `capsules`, `milestones`, `bucketList`, `loveNotes`, `coupons`, `songs`, `dictionary`, `quizQuestions`, `visitedPlaces`) requires `isJournalMember(journalId)` via parent `get()` lookup. Removing `partnerEmail`/`partnerId` immediately revokes subcollection access.
3. **Immutable Identity & Timestamps**: `ownerId`, `ownerEmail`, `authorId`, and `createdAt` are immutable once written; `createdAt` and `updatedAt` must equal `request.time`.
4. **Verified Email Guard**: Every access rule mandates `request.auth.token.email_verified == true`.
5. **Bounded Payloads & IDs**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), every string enforces `.size()` bounds (`imageUrl <= 450000` chars to remain safely under Firestore's 1 MiB limit), and arrays (`quizQuestions.options`) are strictly bounded (`2 <= size <= 4`).

## 2. "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated read** on `/journals/{journalId}` -> Denied (`request.auth == null`).
2. **Unverified email spoofing** (`token.email == partnerEmail`, `token.email_verified == false`) -> Denied (`isVerifiedUser()` fails).
3. **Blanket list scraping** (`getDocs(collection(db, 'journals'))` without matching `ownerId`/`partnerId`/`partnerEmail`) -> Denied (`allow list` requires `resource.data` match).
4. **Ghost / shadow field injection** on `memories` (`{ ..., isAdmin: true }`) -> Denied (`keys().hasOnly(...)` fails).
5. **Author spoofing** on create (`{ authorId: 'other-uid', ... }`) -> Denied (`authorId == request.auth.uid` fails).
6. **Immutable field mutation** on update (`updateDoc` changing `authorId` or `createdAt`) -> Denied (`affectedKeys().hasOnly(...)` + equality check fails).
7. **Timestamp forgery** (`createdAt: new Date(0)` instead of `serverTimestamp()`) -> Denied (`createdAt == request.time` fails).
8. **Path ID poisoning** (`memories/../../../etc` or >128 char doc ID) -> Denied (`isValidId()` fails).
9. **Denial-of-Wallet oversized string** (`story` > 4000 chars or `imageUrl` > 450KB) -> Denied (`size()` guard fails).
10. **Non-member partner hijacking** (unrelated user trying to set `partnerId = request.auth.uid` when `token.email != existing().partnerEmail`) -> Denied (`Action: ClaimPartner` fails).
11. **Partner tampering with `partnerEmail`/`ownerId`** (partner trying to overwrite `partnerEmail` or `ownerId`) -> Denied (`affectedKeys().hasOnly(['profile', 'updatedAt'])` on Member Profile Update).
12. **Terminal state reversal on TimeCapsule** (re-sealing an already opened capsule `isOpened: true -> false`) -> Denied (`!(existing().isOpened == true && incoming().isOpened == false)`).
