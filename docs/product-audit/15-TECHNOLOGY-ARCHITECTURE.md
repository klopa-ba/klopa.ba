# 15 · First production architecture

Recommendation for a small AI-assisted team. Use one TypeScript repository and one modular backend with separate customer, branch and platform interfaces. Start with responsive web. Share display primitives and generated API types, keep authorization and pricing on the server. No technology was installed or migrated.

| Layer | Starting recommendation | Trade-off and scaling trigger |
| --- | --- | --- |
| Frontend | React with Next.js for public menus and role layouts, shared accessible design tokens | Server rendering aids public pages. Avoid caching private responses. Split staff deployment only for independent release needs |
| Backend | Node.js TypeScript with Fastify, schema validation and OpenAPI, domain services for modules in 13 | Two runtime processes plus worker, moderate complexity. Keep a stable HTTP contract for later mobile clients |
| Database | Managed PostgreSQL, versioned SQL migrations and typed query layer such as Kysely | Constraints and transactions fit orders and holds. Add PostGIS for real polygons, indexes and pooling before replicas |
| Identity and policy | Managed OIDC provider with email verification and MFA, application memberships and scoped database policies | Lower credential burden. Check region, portability and pricing. Provider roles alone cannot express every branch rule |
| Media | Private S3-compatible storage and public sanitized variants behind CDN | Control egress, deletion and upload limits |
| Realtime | SSE with event IDs and polling recovery | Simple one-way updates. Confirm proxy timeouts and reconnect. Add shared fan-out only for multiple instances |
| Jobs | Postgres outbox and worker with lease, retries and dead-letter queue | No broker initially. Separate heavy reports when queue delay affects ordering |
| Messaging | Transactional email provider, SMS adapter after local handset tests, web push later | Track bounces, consent and delivery receipts. Avoid dependence on sound or SMS alone |
| Maps | Licensed tile and geocoding provider with manual pin correction | Test apartment and village coverage locally. Cache only as licensed. Store merchant-defined zones |
| Payments | Merchant cash and existing fiscal process, bank-matched SaaS invoices, hosted PSP later | Fewer initial integrations. Manual reconciliation remains necessary |
| Hosting | Managed regional web and API containers, worker, database and backups. Separate staging and production | Select region after privacy review. Verify cost including idle compute, logs, traffic, messages and restore |
| Observability | Structured JSON logs with request IDs, scrubbed error tracking, OpenTelemetry traces and uptime checks | Alert on oldest pending ticket, rejected commands, outbox lag, failed sends and unmatched payments |
| Testing and CI | Vitest unit tests, disposable PostgreSQL integration tests, Playwright and axe browser checks, GitHub Actions | Run types, lint, migration, tenant tests and dependency checks on every change. Require review and staging before promotion |
| Local | Docker Compose for PostgreSQL, mail capture, storage emulator and worker. Run web/API locally with seeded tenants | One documented start, seed and test command each. Isolate secrets and never copy real contacts |

## Why keep the backend together

A modular monolith has one release and transaction boundary for menu eligibility, order creation and event writes. Lower initial infrastructure cost and simpler debugging justify the shared deployment risk. Enforce module ownership and contract tests to avoid accidental cross-domain writes. Scale stateless API instances, worker concurrency and expensive read models independently. Measure checkout latency, lock waits and queue lag first.

Microservices permit separate releases, fault domains and scaling but add remote failure, distributed consistency, tracing and deployment overhead. Consider extracting messaging or reporting only when measured load or ownership requires it. Keep checkout and its invariants together. Avoid a cluster orchestrator, custom identity system and multiple databases during the pilot.

## Working safely with generated code

For each change, supply one feature ID, role, acceptance test and allowed files. Ask for a failing test before a small patch. Review the diff, especially authorization, money, migrations and logs. Require an experienced independent reviewer for those areas. Rehearse forward-compatible schema changes, feature disablement and rollback. Keep synthetic seed and production deployment strictly separate.
