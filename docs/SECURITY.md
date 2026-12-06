# Security design and verification

## Trust boundary

The browser contains only a Supabase publishable key. All business writes use authenticated PostgreSQL RPCs. No service-role key, SQL password, or auth password is stored in the source or browser configuration.

Every ERP table has RLS. Active users can read operational records; finance, campaigns, user administration and audit records are owner-only. The snapshot RPC omits finance entirely for staff. Table writes are revoked from authenticated and anonymous roles, preventing direct REST writes from bypassing inventory or accounting rules.

The two public SECURITY DEFINER functions are intentional entry points. Each checks auth.uid against the private active-user role lookup, and individual financial/admin operations additionally require owner. Helpers are in the non-exposed private schema; their execute rights are revoked except the role lookup used by RLS. No access is derived from editable auth user_metadata.

Supabase's Security Advisor reports that authenticated users can execute these two SECURITY DEFINER functions. This is intentional, reviewed, and covered by role tests. It is not an anonymous execution grant. See https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable.

## Integrity

- Variant rows lock in stable UUID order before confirmations, shipments and receipts.
- Reservations, movement posting, status and cost snapshots commit together.
- Request UUIDs are idempotent and tied to the actor, action and exact payload. Reusing a key with different content is rejected.
- Posted stock movements, cash ledger, status history and audit records are append-only.
- All foreign keys and critical date/status lookups are indexed.
- Positive money/quantity checks, discount bounds, unique null-safe variant combinations, normalized codes and SKU uniqueness are database constraints.
- Product codes are allocated transactionally from private per-prefix counters. SKU counters are per product. Product codes are immutable.
- Return quantity cannot exceed shipped quantity, and refund settlement cannot exceed settled collections or approved return credit.
- Supplier and expense payments cannot exceed their respective source balances. Transfers have balanced entries with the same transfer_group.

## Files and browser

Product images and receipt attachments use a private storage bucket with a 5 MB limit and MIME allowlist. Receipt access is owner-only. Browser viewing uses short-lived signed URLs. SVG and HTML uploads are not allowed. Source links to suppliers open with noopener/noreferrer; supplier URLs must use HTTP(S).

React escapes rendered text. No user-supplied HTML is injected. CSV export quotes fields and neutralizes spreadsheet formula prefixes. The Vercel configuration restricts scripts and connection destinations with CSP, disables framing and MIME sniffing, and uses a strict referrer policy. Fonts are bundled locally. Production requires HTTPS.

## Verification performed

Database and financial calculation tests run locally with PGlite; authentication roles, direct-write rejection and staff self-promotion are included. A live authenticated transaction on the connected Supabase project exercised product/color creation, inline customer creation, receipt, reservation and repeated shipment, then rolled back all test changes. npm audit --omit=dev reported zero known production dependency vulnerabilities at the time of the check.

These checks are not a penetration test or a guarantee against every vulnerability. Multi-connection load testing, organization-specific retention, backup/restore drills and production auth policy monitoring remain operational work. Public signup should be disabled for an internal deployment; accounts without an active ERP profile have no ERP access regardless.

## Connected project advisory

The connected organization is on the Free plan. Its Security Advisor reports leaked-password protection disabled. Supabase documents that this feature requires Pro or above: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection. No subscription change was made. The two authenticated SECURITY DEFINER advisories described above are intentional RPC entry points.
