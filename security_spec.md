# Security Specification & Threat Model — Chiêu Nguyệt Dao

## 1. Data Invariants
1. **Admin Authority**: Only the verified Google account configured as the single admin (`request.auth.token.email == 'ph.diepp.anh.105@gmail.com' && request.auth.token.email_verified == true`) can create, update, or delete `characters`, `songs`, character `media`, and read/manage `admin_notifications`.
2. **Comment Parent Integrity**: A comment in `/characters/{characterId}/comments/{commentId}` cannot exist without an existing parent character document `/characters/{characterId}` (`exists(...)` on create) and `incoming().characterId == characterId`.
3. **Identity Integrity**: Users can only create comments (`authorId == request.auth.uid`), avatar media (`ownerId == request.auth.uid && kind == 'avatar'`), and their own `users_public/{uid}` / `users_private/{uid}` profiles (`uid == request.auth.uid`).
4. **PII Isolation**: User email addresses are stored only in `/users_private/{userId}` with `get` restricted to `isOwner(userId) || isAdmin()`, and `list` completely disabled.
5. **Temporal Integrity**: `createdAt` and `updatedAt` are validated against `request.time` on creation/update, and `createdAt` is immutable on update.
6. **Payload Bounds**: Every string field has strict `.size()` caps, arrays (`images`, `hashtags`) have bounded sizes (`<= 3` and `<= 15`), and all write payloads enforce strict `keys().hasAll(...) && keys().hasOnly(...)` to block shadow fields.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Non-Admin Character Creation**: Authenticated non-admin attempts `create` on `/characters/char1`. Expected: `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: User with `email_verified: false` and admin email attempts `create` on `/characters/char1`. Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection on Character**: Admin payload includes extra `{ isFeatured: true }` field. Expected: `PERMISSION_DENIED` (blocked by `hasOnly`).
4. **Comment Author Spoofing**: User A tries to create a comment with `authorId: "user_B"`. Expected: `PERMISSION_DENIED`.
5. **Orphan Comment Injection**: User tries to create a comment under `/characters/nonexistent_id/comments/c1`. Expected: `PERMISSION_DENIED`.
6. **PII Cross-User Read**: User A attempts `get` on `/users_private/user_B`. Expected: `PERMISSION_DENIED`.
7. **PII Collection Scrape**: Any non-admin attempts `list` on `/users_private`. Expected: `PERMISSION_DENIED`.
8. **Admin Notification Read by Normal User**: Non-admin attempts `list` or `get` on `/admin_notifications`. Expected: `PERMISSION_DENIED`.
9. **Non-Admin Song Injection**: Non-admin attempts `create` on `/songs/song1`. Expected: `PERMISSION_DENIED`.
10. **Character Media Upload by Non-Admin**: Non-admin attempts `create` on `/media/m1` with `kind: "character"`. Expected: `PERMISSION_DENIED`.
11. **Oversized ID Poisoning**: Attacker attempts write to `/characters/${'a'.repeat(200)}`. Expected: `PERMISSION_DENIED`.
12. **Comment Immutable Field Tampering**: Author attempts to update comment and change `createdAt` or `authorId`. Expected: `PERMISSION_DENIED`.
