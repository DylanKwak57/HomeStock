# HomeStock reliability status — 2026-09-11

- Submitted cart snapshot and idempotency UUID remain in local storage until a valid confirmation; retries reuse that exact payload.
- Ambiguous reconciliation responses retain the snapshot and show Thai pending/admin guidance.
- Frontend timeout is 25 seconds; dashed UUID confirmation IDs are accepted.
- Verification: frontend 9 passed, lint passed, production build passed, and two independent reviews completed.
- Runtime schema is applied. Preview rollout and production rollout remain pending.
