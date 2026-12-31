# Security Specification — Personal Website & Guestbook

## 1. Data Invariants
1. Only the verified site owner (`isAdmin()`: verified bootstrapped email `lewislewadna10238@gmail.com` with `email_verified == true`, or existence in `/admins/{uid}`) can create, update, or delete `/site/main`, `/works/{workId}`, and `/modules/{moduleId}`.
2. Public visitors can read `/site/main`, visible `/works` (`isVisible == true`), visible `/modules` (`isVisible == true`), and visible `/messages` (`isHidden == false`). List queries enforce `resource.data` predicates inside Firestore rules.
3. Public visitors can create `/messages/{messageId}` ONLY with exact allowlisted keys, valid field types/sizes, `isHidden == false`, `isPinned == false`, `ownerReply == ''`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
4. No PII (`email`, `phone`, `address`) is stored in public guestbook `/messages`.
5. Only `isAdmin()` may update `/messages/{messageId}`, and only moderation fields (`isHidden`, `isPinned`, `ownerReply`, `updatedAt`) may change; original visitor fields (`authorName`, `location`, `content`, `mood`, `createdAt`) remain immutable.
6. Only `isAdmin()` may delete `/messages/{messageId}`.
7. Document IDs are strictly validated via `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on single-document operations.
8. URL fields accept only empty string, root-relative `/src/assets/` paths, or `http(s)://` URLs — `javascript:` URIs are rejected.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Site Tamper**: Write to `/site/main` without auth.
2. **Non-Admin Site Tamper**: Authenticated visitor with unprivileged email updates `/site/main`.
3. **Unverified Admin Email Spoof**: Token has `email: "lewislewadna10238@gmail.com"` with `email_verified: false`.
4. **Shadow Field Injection on Guestbook**: Visitor creates `/messages/m1` including extra field `isAdmin: true`.
5. **Pinned Spoof on Guestbook**: Visitor creates `/messages/m2` with `isPinned: true`.
6. **Owner Reply Spoof on Guestbook**: Visitor creates `/messages/m3` with `ownerReply: "Fake reply"`.
7. **Timestamp Forgery**: Visitor creates `/messages/m4` with client-forged past `createdAt`.
8. **Payload Bloat (Denial of Wallet)**: Visitor submits 20KB `content` in `/messages/m5`.
9. **ID Poisoning**: Visitor creates `/messages/` with a 300-char ID or invalid characters (`$bad!id`).
10. **Guestbook Tamper by Visitor**: Visitor attempts to update or delete another visitor's message.
11. **Immutable Message Rewrite by Admin**: Admin attempts to modify `content` or `authorName` of an existing visitor message.
12. **Hidden Item Scraping**: Public visitor attempts `list` query on `/messages` without `where('isHidden', '==', false)` or `get` on a hidden work/module.
