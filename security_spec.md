# Security Specification — DEL HAFRİYAT

## 1. Data Invariants
- Only the verified owner (`email == 'nameazizdir@gmail.com' && email_verified == true`) or documents explicitly registered under `/admins/{uid}` may modify `site_content`, `services`, `machines`, `gallery`, or read/manage `messages`, `blocked_ips`, and `visitor_logs`.
- Public users may read `site_content/main`, `services`, `machines`, and `gallery`.
- Public users may create `messages` only with `status == 'Yeni'`, strict allowed keys, bounded lengths, and `createdAt == request.time`.
- Public users may create `visitor_logs` only with bounded strings, valid `dateKey` (`YYYY-MM-DD`), valid `deviceType`, and `createdAt == request.time`.
- All timestamps (`createdAt`, `updatedAt`) are enforced to equal `request.time`.
- All single-document operations enforce `isValidId(id)`.
- Unauthenticated or non-admin users can never list or read `messages`, `blocked_ips`, or `visitor_logs`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated write to `/site_content/main`.
2. Spoofed admin email with `email_verified: false` updating `/services/svc-1`.
3. Non-admin authenticated user listing `/messages`.
4. Non-admin authenticated user reading `/blocked_ips/ip-1`.
5. Public message submission with `status: 'Yanıtlandı'` (state shortcutting).
6. Public message submission containing extra shadow field `isAdmin: true`.
7. Public message submission with 5,000-character `message` body (resource exhaustion).
8. Public message submission with forged client `createdAt` timestamp.
9. Document ID poisoning: `/services/invalid!id$with%spaces...` (>128 chars).
10. Visitor log with invalid `dateKey: 'not-a-date'` or extra shadow field.
11. Machine update with invalid `status: 'Hacked'` or negative `count`.
12. Site content update with `contacts` array exceeding 8 elements.
