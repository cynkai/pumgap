// node --test 로 돌린다. 여기 나오는 매물은 모두 지어낸 것이다.
const test = require("node:test");
const assert = require("node:assert/strict");
const { pumgap, trusted, decide, lowest, readListings, modelOf, whyNot, tidy, middle, won, readWon } = require("./pumgap.js");
const { switch1, earphones } = require("./devices.js").DEVICES;

test("더 받는 돈이 품값만큼은 되어야 직접 판다", () => {
  assert.deepEqual([120, 60, 35, 0].map(pumgap), [40000, 20000, 12000, 0]);
  assert.equal(decide(180000, 140000, 150000, 120).side, "direct"); // 4만 원 더 받고 2시간: 딱 시간당 2만 원
  assert.equal(decide(180000, 141000, 150000, 120).side, "shop");
  assert.equal(decide(180000, 200000, 150000, 0).side, "shop");
});

test("업체 값을 몰라도 답한다", () => {
  assert.deepEqual(decide(180000, null, 150000, 120), { side: "direct", limit: 140000, gain: 10000 }); // 많아야 1만 원 차이
  assert.equal(decide(180000, null, 151000, 120).side, "shop");
  assert.equal(decide(180000, null, 100000, 120).side, "direct");
});

test("모르는 값은 0이 아니다", () => {
  assert.deepEqual(decide(null, null, 80000, 120), { side: null, need: 120000 }); // 12만 원은 받아야 직접
  assert.deepEqual(decide(null, 70000, 80000, 120), { side: null, need: 110000 });
  assert.equal(decide(180000, 0, 150000, 120).side, "direct"); // 0원은 아는 값
  assert.equal(decide(180000, 150000, 150000, null).side, null);
  assert.equal(decide(39000, null, 5000, 120).side, "shop"); // 품값이 파는 값보다 크면 업체
});

test("부른 값이 업체 최고가보다 낮으면 시세를 믿지 않는다", () => {
  assert.equal(trusted(65000, null, 90000), null);
  assert.equal(trusted(90000, null, 90000), 90000);
  assert.deepEqual(decide(65000, null, 90000, 120), { side: null, need: 130000 });
  assert.equal(decide(65000, 90000, 90000, 120).side, "shop"); // 업체가 정말 준다고 했으면 믿는다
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
  const cases = [
    [switch1, "스위치 구형, 라이트보다 큰 화면", "v1"], [switch1, "스위치 라이트 노랑 (OLED, 개선판 아님)", "lite"],
    [switch1, "스위치2 팔아요 OLED도 있어요", "others"], [switch1, "스위치 21년산 올레드", "oled"], [switch1, "스위치 팔아요", null],
    [earphones, "에어팟프로2 C타입 풀박스", "pro2c"], [earphones, "8핀 에어팟 프로 2세대", "pro2l"], [earphones, "에어팟 프로2", null],
    [earphones, "에어팟 프로 3세대", "pro3"], [earphones, "에어팟 3세대", "air3"], [earphones, "버즈 프로3 은색", "buds3p"],
    [earphones, "버즈3 (프로 아님)", null], [earphones, "에어팟 4세대 노캔 O", "air4"], [earphones, "에어팟 4세대 노캔X", null],
  ];
  for (const [device, title, model] of cases) assert.equal(modelOf(title, device), model, title);
});

test("값이 크게 다른 매물은 이유를 붙여 뺀다", () => {
  const check = (device, model, cases) => {
    for (const [title, why] of Object.entries(cases)) assert.equal(whyNot(title, device, model), why, title);
  };
  check(switch1, "v2", {
    "개선판 풀박스": null, "개선판 하자 없음, 고장 없음": null, "무하자 개선판": null, "새상품급 개선판": null,
    "휴대용 게임기 개선판": null, "개선판 박스만 없어요": null, "개선판 커펌가능": null, "개선판 침수 없음": null,
    "개선판 삽니다": "사는 글", "개선판 부품용": "고장·부품용", "개선판 하자 있음": "고장·부품용", "개선판 침수": "고장·부품용",
    "개선판 커펌": "개조", "미개봉 개선판": "새것", "개선판 새상품": "새것", "개선판 본체만": "빠진 구성", "개선판 독 없음": "빠진 구성",
    "개선판 여름 에디션": "한정판", "개선판 그립": "액세서리", "개선판 조이콘만": "액세서리",
    "개선판 + 게임 둘": "묶음", "개선판 512GB": "묶음", "구형 풀박스": "다른 모델", "스위치 풀박스": "모델을 알 수 없음",
  });
  check(earphones, "pro3", {
    "에어팟 프로3 풀박스": null, "에어팟 프로3 및 케이스": null, "에어팟 프로3 (이어팁 새것)": null,
    "에어팟 프로3 본체": "낱개", "에어팟 프로3 왼쪽": "낱개", "에어팟 프로3 케이스 8핀": "낱개", "에어팟 프로3 빈박스": "낱개",
    "에어팟 프로3 가죽케이스": "액세서리", "에어팟 프로3 케이스 팝니다": "액세서리", "에어팟 프로3 이어팁": "액세서리",
    "에어팟 프로3 애플워치": "묶음", "차이팟 에어팟 프로3": "가짜", "에어팟 프로3 미개봉": "새것", "에어팟 3세대": "다른 모델",
  });
});

test("화면 하나를 통째로 정리한다", () => {
  const page = ["하양 풀박스|210,000", "본체|80,000", "검정|190,000", "미개봉|270,000", "파랑|200,000", "초록|180,000", "노랑|230,000"]
    .map((x) => x.split("|")).map(([title, price]) => `에어팟 프로3 ${title}\n${price}\n원`).join("\n\n");
  const { all, kept, price, list } = tidy(page, earphones, "pro3");
  assert.deepEqual([all, kept, price], [7, 5, 200000]);
  assert.equal(list[1].why, "낱개");
});

test("devices.js에 적어 둔 값이 빠짐없다", () => {
  for (const device of [switch1, earphones]) {
    assert.equal(device.state.length, 3);
    for (const id of device.unsure.models) assert.ok(device.models[id], id);
    for (const [id, m] of Object.entries(device.models)) {
      assert.ok(m.name && m.hint && m.search && m.page && m.most > 0 && m.all >= m.kept, id);
      assert.equal(m.price === null, m.kept < 5, id); // 다섯 개가 안 되면 모름
    }
  }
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
