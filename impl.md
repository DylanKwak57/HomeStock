# Implementation — 2026-09-11

- `App.jsx` preserves the submitted payload and UUID through ambiguous failures, locks the pending cart after reload, and clears it only after a valid confirmation.
- Snapshot presentation is restored from the catalog; storage failure prevents submission, duplicate clicks are guarded, and success timers are cleaned up.
- Dashed UUID confirmation IDs are accepted. Reconciliation errors retain the snapshot and show Thai pending/admin guidance.
- Frontend timeout is 25 seconds. Verification: frontend 9 passed, lint passed, production build passed, and two independent reviews completed.
- Runtime schema is applied. Preview rollout and production rollout remain pending.
