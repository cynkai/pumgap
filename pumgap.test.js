// node --test 로 돌린다. 여기 나오는 매물은 모두 지어낸 것이다.
const test = require("node:test");
const assert = require("node:assert/strict");
const { pumgap, decide, lowest, readListings, modelOf, whyNot, middle, won, readWon } = require("./pumgap.js");

test("더 받는 돈이 품값만큼은 되어야 직접 판다", () => {
  assert.deepEqual([120, 60, 35, 0].map(pumgap), [40000, 20000, 12000, 0]);
  assert.equal(decide(180000, 140000, 150000, 120).side, "direct"); // 4만 원 더 받고 2시간: 딱 시간당 2만 원
  assert.equal(decide(180000, 141000, 150000, 120).side, "shop");
  assert.equal(decide(180000, 200000, 150000, 0).side, "shop");
});

test("업체 값을 몰라도, 물어봐서 1만 원 넘게 벌 수 없으면 직접 판다", () => {
  assert.deepEqual(decide(180000, null, 150000, 120), { side: "direct", limit: 140000, gain: 10000 });
  assert.equal(decide(180000, null, 151000, 120).side, "ask");
  assert.equal(decide(180000, null, 100000, 120).side, "direct");
});

test("모르는 값은 0이 아니다", () => {
  assert.equal(decide(180000, null, 190000, 120).side, "ask");
  assert.equal(decide(180000, 0, 190000, 120).side, "direct"); // 0원은 아는 값
  assert.equal(decide(null, 150000, 150000, 120).side, null);
  assert.equal(decide(180000, 150000, 150000, null).side, null);
  assert.equal(decide(180000, null, 150000, 600).side, "shop"); // 품값이 파는 값보다 크면 물어볼 것도 없다
});

test("흥정할 때는 남은 만남의 품값만 친다", () => {
  assert.equal(lowest(180000, null, 150000, 60), 170000);
  assert.equal(lowest(180000, 130000, 150000, 60), 150000);
  assert.equal(lowest(225000, null, 220000, 60), 225000); // 올린 값보다 높을 수는 없다
});

test("복사한 화면에서 매물만 읽는다", () => {
  const page = "평균 가격\n174,000원\n가장 낮은 가격\n1,000원\n\n하늘색 개선판 이미지\n\n하늘색 개선판\n180,000\n원\n\n" +
    "회색 개선판\r\n175,000원\r\n나눔하는 개선판\n0\n원\n\n고객센터\n09~18시";
  assert.deepEqual(readListings(page), [{ title: "하늘색 개선판", price: 180000 }, { title: "회색 개선판", price: 175000 }]);
  assert.deepEqual(readListings("아무 글이나"), []);
});

test("제목에 먼저 나온 모델로 본다", () => {
  assert.equal(modelOf("스위치 구형, 라이트보다 큰 화면"), "v1");
  assert.equal(modelOf("스위치 라이트 노랑 (OLED, 개선판 아님)"), "lite");
  assert.equal(modelOf("스위치2 팔아요 OLED도 있어요"), "switch2");
  assert.equal(modelOf("스위치 21년산 올레드"), "oled");
  assert.equal(modelOf("스위치 팔아요"), null);
});

test("값이 크게 다른 매물은 이유를 붙여 뺀다", () => {
  const cases = {
    "개선판 풀박스": null, "개선판 하자 없음, 고장 없음": null, "무하자 개선판": null, "새상품급 개선판": null,
    "휴대용 게임기 개선판": null, "개선판 박스만 없어요": null, "개선판 커펌가능": null,
    "개선판 삽니다": "사는 글", "개선판 부품용": "고장·부품용", "개선판 하자 있음": "고장·부품용", "개선판 커펌": "개조",
    "미개봉 개선판": "새것", "개선판 새상품": "새것", "개선판 본체만": "빠진 구성", "개선판 독 없음": "빠진 구성",
    "개선판 여름 에디션": "한정판", "개선판 그립": "액세서리", "개선판 조이콘만": "액세서리",
    "개선판 + 게임 둘": "묶음", "개선판 512GB": "묶음", "구형 풀박스": "다른 모델", "스위치 풀박스": "모델을 알 수 없음",
  };
  for (const [title, why] of Object.entries(cases)) assert.equal(whyNot(title, "v2"), why, title);
});

test("쓸 매물이 다섯 개는 있어야 가운데 값을 말한다", () => {
  assert.equal(middle([1, 2, 3, 4].map((n) => n * 50000)), null);
  assert.equal(middle([200000, 10000, 190000, 180000, 170000]), 180000);
  assert.equal(middle([178000, 180000, 170000, 190000, 130000, 205000]), 180000); // 17만 9천 → 5천 원 단위
});

test("돈을 읽고 쓴다", () => {
  assert.deepEqual([180000, 145000, 5000, 127900, 0].map(won), ["18만 원", "14만 5천 원", "5천 원", "12만 7,900원", "0원"]);
  assert.deepEqual(["15", "15.5", "15만 원", "150,000", "0", "", "글자"].map(readWon), [150000, 155000, 150000, 150000, 0, null, null]);
});
