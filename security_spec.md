# LOFT BAR Security Specification (Phase 0 – Payload-First Security TDD)

## 1. Data Invariants
1. **RBAC Authority**: Only verified authenticated users with an active `/users/{uid}` document (or the bootstrapped OWNER `hs8vqy@gmail.com` with `email_verified == true`) hold `OWNER`, `ADMIN`, or `STAFF` privileges. Users can never self-assign or escalate their own `role`.
2. **Relational Integrity**: Every product references a valid `categoryId` (`exists` or `existsAfter` in `/categories/{categoryId}`). Renaming a category never breaks products.
3. **Soft Delete & Recovery**: Products are soft-deleted (`isDeleted = true`) by `ADMIN`/`OWNER`. Only `OWNER` may restore (`isDeleted: true -> false`) or permanently delete a product.
4. **Tiered Staff Updates**: `STAFF` accounts can view/search all catalog items and may ONLY update `status` (`available` / `out_of_stock`) when `staffCanEditStock == true`, with strict `affectedKeys().hasOnly(...)` enforcement.
5. **Immutable Audit Trail**: `/activity_logs/{logId}` records require `actorUid == request.auth.uid` and server timestamp `createdAt == request.time`, and can never be updated or deleted.
6. **PII Isolation**: `/users/{userId}` documents (containing email/username) are strictly readable only by `self` or `OWNER`/`ADMIN`.
7. **Public Catalog Scoping**: Unauthenticated visitors can only read active categories (`isActive == true`), visible non-deleted non-disabled products, active visible promotions, public images, and the `public` system settings document.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self Role Escalation**: A `STAFF` user attempts `updateDoc(users/{myUid}, { role: 'OWNER' })`.
2. **Ghost Field Injection (Shadow Update)**: An `ADMIN` attempts to add `{ isVerifiedSuperAdmin: true }` onto a `products/{id}` document.
3. **Email Spoofing**: An unverified account (`email_verified: false`) matching `hs8vqy@gmail.com` attempts to write to `system_settings/public`.
4. **PII Blanket Read**: A non-admin or unauthenticated user attempts `get` or `list` on `/users`.
5. **Orphaned Product Creation**: An `ADMIN` creates a product with `categoryId: 'non_existent_category'`.
6. **Staff Price Tampering**: A `STAFF` user attempts to change `regularPrice` on a product.
7. **Admin Soft-Delete Restore Bypass**: An `ADMIN` (non-OWNER) attempts to flip `isDeleted` from `true` back to `false`.
8. **Audit Log Forgery**: A user writes to `/activity_logs` with `actorUid` set to another user's UID or backdated `createdAt`.
9. **Audit Log Deletion/Tampering**: Any user (even `OWNER`) attempts `update` or `delete` on `/activity_logs/{logId}`.
10. **ID Poisoning**: An attacker sends a 1.5KB document ID containing illegal characters to `/products/{poisonedId}`.
11. **Unbounded Array / String DoW**: An attacker sends a 25-element `productIds` array or a 50KB `description` string to `/promotions`.
12. **Hidden Product Scraping**: An unauthenticated client issues a blanket `list` on `/products` without filtering `isVisibleOnWeb == true && isDeleted == false`.
