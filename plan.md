# 쇼피 장바구니 자동 담기 — 2026-12-21 시작 (12/21 14:08 켬)

대표님 12/8 12:14 · 12/21 12:49 말씀, 12/21 12:50 "시작해".

| 정한 것 | 내용 |
|---|---|
| 흐름 | 메이드 요청 → 맥이 알아챔 → 등록해 둔 판매자끼리 지금 가격 비교 → 가장 싼 것을 수량대로 장바구니에 → 대표님 LINE(상품 · 수량 · 가격 · 지난번과 차이 · [장바구니 열기]) |
| 결제 | 대표님. 자동화는 장바구니까지만 |
| 대상 | `orderer` 가 Dylan 인 13가지. 에이님 품목은 지금처럼 알림만 |
| 담지 않고 먼저 여쭘 | 품절 · 값이 크게 오름 · 처음 사는 품목이라 수량을 모름 |
| 검색 | 하지 않음. 등록한 상품 주소만 연다 |
| 퍼즐 · 로그인 풀림 | 풀거나 입력하지 않고 멈춤 → 폰에서 담을 상품 단추를 LINE 으로 |
| 우유 사는 단위 | 상자(200ml × 24) · 상자로 파는 곳끼리만 비교(12/21 "상자로 제일 싼 가격으로 판매하는 사람 거") |

- 설계 = `~/Projects/K_Fam/Automation/docs/homestock-장바구니-전이표-2026-12-21.md` · 코드 = 같은 저장소 `mac/homestock-cart/`(가지 `homestock-cart`).
- 12/21 시험 통과(LINE 발송 없음): 요청 한 건을 끝까지 — 비교 → 담기 → 장바구니 대조 → 카드 본문. 품목 하나에 약 30초. 퍼즐 · 로그인 풀림은 실제 주소 모양을 흉내 낸 시험으로 누른 단추 0. 시험 상품은 모두 뺌(8줄 그대로).
- 켜는 순서(승인 뒤): 가지를 master 에 합침 → 이 맥 상주 등록(`HOMESTOCK_CART_SEND=on`) → 메이드의 다음 실제 요청 1건을 지켜봄. 
- 비교 판매자: 우유 2 · 간식 2 · 티모시 2 · Mazuri 2 · Ole 2(1곳은 지금 품절) · Royal Canin 4 · 올리브 약 3종과 비료 각 1(가격 비교 없이 품절 · 값 오름만 확인).
- 12/21 13:57 대표님 "켜."(메인 창이 "20% 넘게 오른 상품은 담지 않고 여쭙는 기준, 이대로 켤까요"를 여쭌 답 · 메인 창 전달): 값 오름 기준 **20% 확정**.
- 구피 사료 = 요청 1에 가장 작은 알갱이 1kg 1봉(IF YOU WANt `shopee.co.th/product/508869754/8989375677`). 산 기록이 없어 12/21 표시 가격 ฿79 와 비교하고, 한 번 사면 그 뒤로는 산 값과 비교(12/21 14:04 대표님 "상품이 안 정해졌다고? 줄기차게 있을 텐데" · 메인 창 전달).
- **12/21 14:08:53 켬**(대표님 14:06 승인 · 메인 창). 끄는 법 · 다시 시작 · Aside 복구 = `Automation/mac/homestock-cart/README.md`. 확인 전: 첫 실제 요청의 담긴 결과와 카드, [장바구니 열기]가 휴대폰 쇼피 앱으로 열리는지.

# HomeStock — 2026-12-13 주문 서버를 K Family 로 옮김

- 화면은 주문을 `https://k-family-pied.vercel.app/api/homestock-order` 로 보낸다. 휴대폰에 남은 옛 화면은 옛 주소로 보내며 같은 표에 쌓인다.
- 화면 · 주문 표는 운영 중이다(아래 2026-09-11 의 "rollout pending"은 지난 이야기).

# HomeStock reliability status — 2026-09-11

- Submitted cart snapshot and idempotency UUID remain in local storage until a valid confirmation; retries reuse that exact payload.
- Ambiguous reconciliation responses retain the snapshot and show Thai pending/admin guidance.
- Frontend timeout is 25 seconds; dashed UUID confirmation IDs are accepted.
- Verification: frontend 9 passed, lint passed, production build passed, and two independent reviews completed.
- Runtime schema is applied. Preview rollout and production rollout remain pending.
