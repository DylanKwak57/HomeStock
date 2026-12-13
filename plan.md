# HomeStock — 2026-12-13 주문 서버를 K Family 로 옮김

- 화면은 주문을 `https://k-family-pied.vercel.app/api/homestock-order` 로 보낸다. 휴대폰에 남은 옛 화면은 옛 주소로 보내며 같은 표에 쌓인다.
- 화면 · 주문 표는 운영 중이다(아래 2026-09-11 의 "rollout pending"은 지난 이야기).

# HomeStock reliability status — 2026-09-11

- Submitted cart snapshot and idempotency UUID remain in local storage until a valid confirmation; retries reuse that exact payload.
- Ambiguous reconciliation responses retain the snapshot and show Thai pending/admin guidance.
- Frontend timeout is 25 seconds; dashed UUID confirmation IDs are accepted.
- Verification: frontend 9 passed, lint passed, production build passed, and two independent reviews completed.
- Runtime schema is applied. Preview rollout and production rollout remain pending.
