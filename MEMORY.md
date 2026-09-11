# Memory

- 2026-09-11: pending cart snapshot and UUID persist until valid confirmed success; retries reuse both and pending carts remain locked.
- UUID confirmation compatibility and reconciliation handling retain the snapshot with Thai pending/admin guidance; frontend timeout is 25 seconds.
- Verification: frontend 9 passed, lint/build passed; two independent reviews completed.
- Runtime schema is applied. Preview rollout and production rollout remain pending.
