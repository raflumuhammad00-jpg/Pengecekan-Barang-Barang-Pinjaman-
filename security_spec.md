# Security Specification — Lembar Pengecekan Barang (Divisi Konsumsi)

## Data Invariants

1. **Authenticated & Verified Ownership**: Every document in `/sheets/{sheetId}` and `/sheets/{sheetId}/items/{itemId}` belongs exclusively to `request.auth.uid` with `request.auth.token.email_verified == true`.
2. **Master Gate Relational Sync**: A `ChecklistItem` in `/sheets/{sheetId}/items/{itemId}` can only be read, created, updated, or deleted if the parent `/sheets/{sheetId}` exists and `parent.ownerId == request.auth.uid` (and `item.sheetId == sheetId` and `item.ownerId == request.auth.uid`).
3. **Immutable Ownership & Timestamps**: `ownerId`, `sheetId` (on items), and `createdAt` can never change after creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
4. **Strict Field Keys & Size Bounds**: Both create and update validate all fields through standalone `isValidSheet()` and `isValidItem()` helpers. No unknown/shadow fields are allowed. Every string has an explicit `.size()` bound.
5. **Path ID Hardening**: Single-document operations validate `sheetId` and `itemId` against `^[a-zA-Z0-9_-]+$` and `size() <= 128`.
6. **Zero Unscoped List Queries**: `allow list` on `/sheets` requires `resource.data.ownerId == request.auth.uid`. `allow list` on `/sheets/{sheetId}/items` verifies the parent sheet exists and belongs to `request.auth.uid` as well as `resource.data.ownerId == request.auth.uid`.

## Dirty Dozen Adversarial Payloads (Must All Return PERMISSION_DENIED)

1. **Identity Spoofing on Create**: User A tries to create `/sheets/sheet_1` with `ownerId: "user_B"`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` tries to create a sheet.
3. **Shadow Field Injection**: User A creates or updates a sheet adding ghost field `isAdmin: true`.
4. **Cross-User Read/List**: User A attempts `list` on `/sheets` without filtering `ownerId == uidA`, or `get` on User B's `/sheets/sheet_B`.
5. **Orphaned Subcollection Item**: User A creates `/sheets/nonexistent/items/itm_1` pointing to a missing parent sheet.
6. **Parent Mismatch Item**: User A creates `/sheets/sheet_A/items/itm_1` with `sheetId: "sheet_B"`.
7. **Immutable Field Tampering**: User A updates `/sheets/sheet_A` attempting to change `ownerId` or `createdAt`.
8. **Client-Forged Timestamp**: User A creates a sheet with `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()`.
9. **ID Poisoning**: User A creates `/sheets/` with a 200-char or invalid-character ID (`../../admin`).
10. **Value Poisoning on Update**: User A updates `title` to a 500-char string or `qty` to `-5` or a string `"dua"`.
11. **Invalid Enum Injection**: User A updates item `check8` to `"hacked"` or `category` to `"Unknown"`.
12. **Oversized Signature Payload**: User A sets `officer8SigDataUrl` to a string exceeding `80000` characters.
