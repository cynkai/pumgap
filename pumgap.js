// 품값: 직접 팔아 더 받는 돈이, 더 드는 시간의 값을 하는가.

// 내 품값. 한 시간을 더 쓰면 적어도 이만큼은 더 받아야 직접 판다.
const MY_HOUR = 20000;

// 업체에 물어보는 것도 일이다. 물어봐서 이보다 더 벌 수 없으면 묻지 않고 직접 판다.
const WORTH_ASKING = 10000;

// 그 시간의 품값. 어림이라서 천 원 단위로만 말한다.
function pumgap(minutes) {
  return roundTo(1000, (MY_HOUR * minutes) / 60);
}

// 직접 팔까(direct), 업체에 넘길까(shop), 업체에 물어볼까(ask).
// 모르는 값은 0이 아니라 null이다. 업체 값(shop)을 모르면 업체가 적어 둔 최고가(most)로 따져 본다.
function decide(direct, shop, most, minutes) {
  if (direct === null || minutes === null) return { side: null };
  const limit = direct - pumgap(minutes); // 업체에서 이보다 더 받아야 업체가 낫다
  if (limit < 0) return { side: "shop", limit };
  if (shop !== null) return { side: shop > limit ? "shop" : "direct", limit };
  const gain = most - limit; // 물어봐서 더 벌 수 있는 돈은 많아야 이만큼
  return { side: gain > WORTH_ASKING ? "ask" : "direct", limit, gain };
}

// 흥정할 때 받아야 하는 가장 낮은 값. 사진과 채팅은 이미 한 일이라 남은 만남만 친다.
function lowest(direct, shop, most, meeting) {
  return Math.min(direct, (shop ?? most) + pumgap(meeting));
}

// 스위치1은 네 가지다. word는 판매 글 제목에서 그 모델을 알아보는 말,
// price는 START_DAY에 아래 규칙으로 계산한 값, most는 그날 한 업체가 흠 없는 물건에 적어 둔 최고가.
const START_DAY = "2027-01-01";
const MODELS = {
  oled: {
    name: "OLED", word: /oled|올레드/i, hint: "뒤쪽 스탠드를 열면 HEG-001",
    search: "닌텐도스위치 oled", price: 225000, kept: 7, all: 20, most: 220000,
  },
  v2: {
    name: "개선판", word: /개선/, hint: "본체 뒷면에 HAC-001(-01)",
    search: "닌텐도스위치 배터리개선판", price: 180000, kept: 10, all: 20, most: 150000,
  },
  v1: {
    name: "초기형", word: /구형|초기형/, hint: "본체 뒷면에 HAC-001, 뒤에 (-01)이 없음",
    search: "닌텐도스위치 구형", price: 145000, kept: 10, all: 20, most: 100000,
  },
  lite: {
    name: "라이트", word: /라이트|lite/i, hint: "본체 뒷면에 HDH-001",
    search: "닌텐도스위치 라이트", price: 150000, kept: 11, all: 20, most: 110000,
  },
};
const SWITCH2 = /스위치 ?2(?!\d)/;

// 값이 크게 다른 매물은 뺀다. 위에서부터 처음 걸린 말이 이유가 된다.
const LEAVE_OUT = [
  ["사는 글", /삽니다|구해요|구합니다|매입/],
  ["고장·부품용", /부품|파손|고장(?! ?없)|(?<!무)하자(?! ?없)/],
  ["개조", /개조|피코|(커펌|ㅋㅍ)(?! ?가능)/],
  ["새것", /미개봉|(새상품|새제품)(?!급)/],
  ["빠진 구성", /본체만|기기만|단품|(조이콘|독|충전기) ?없/],
  ["한정판", /에디션|한정판/],
  ["액세서리", /그립|핸들|(조이콘|독|충전기|케이스|박스)만(?! ?없)/],
  ["묶음", /게임(?!기)|타이틀|칩|프로콘|링피트|젤다|포켓몬|마리오|모동숲|동물의 ?숲|sd ?\d|\d ?(gb|tb|기가|테라)/i],
];

// 복사한 시세 화면에서 제목과 값을 짝짓는다. 값 바로 윗줄이 제목이고, "원"은 다음 줄에 있을 수도 있다.
function readListings(text) {
  const lines = text.replace(/\s*\n\s*원(?=\s|$)/g, "원").split("\n").map((s) => s.trim()).filter(Boolean);
  const list = [];
  lines.forEach((line, i) => {
    const money = line.match(/^([\d,]+) ?원$/);
    if (!money || i === 0) return;
    const title = lines[i - 1], price = Number(money[1].replaceAll(",", ""));
    const summary = /^(시세금액|평균 가격|가장 (높은|낮은) 가격)$/.test(title);
    if (!summary && price > 0) list.push({ title, price });
  });
  return list;
}

// 제목에 가장 먼저 나온 모델 이름을 그 물건의 모델로 본다. ("구형, 라이트보다 좋아요"는 초기형)
function modelOf(title) {
  let first = null, at = Infinity;
  for (const [id, word] of [...Object.entries(MODELS).map(([id, m]) => [id, m.word]), ["switch2", SWITCH2]]) {
    const i = title.search(word);
    if (i >= 0 && i < at) [first, at] = [id, i];
  }
  return first;
}

// 계산에서 빼는 이유. 쓸 매물이면 null.
function whyNot(title, model) {
  const is = modelOf(title);
  if (is === null) return "모델을 알 수 없음";
  if (is !== model) return "다른 모델";
  const hit = LEAVE_OUT.find(([, word]) => word.test(title));
  return hit ? hit[0] : null;
}

// 가운데 값. 쓸 매물이 다섯 개가 안 되면 모른다고 하고, 어림이라서 5천 원 단위로만 말한다.
const ENOUGH = 5;
function middle(prices) {
  if (prices.length < ENOUGH) return null;
  const p = [...prices].sort((a, b) => a - b), half = p.length >> 1;
  return roundTo(5000, p.length % 2 ? p[half] : (p[half - 1] + p[half]) / 2);
}

function roundTo(unit, n) {
  return Math.round(n / unit) * unit;
}

// 180000 → "18만 원", 145000 → "14만 5천 원", 27500 → "2만 7,500원"
function won(n) {
  const man = Math.floor(n / 10000), rest = n % 10000;
  if (rest === 0) return man ? `${man}만 원` : "0원";
  const small = rest % 1000 ? `${rest.toLocaleString("ko-KR")}원` : `${rest / 1000}천 원`;
  return man ? `${man}만 ${small}` : small;
}

// 화면에서는 만 원 단위로 적는다. "15" → 150000. 1000부터는 원으로 본다. 빈칸이나 글자는 모름(null).
function readWon(text) {
  const s = text.replace(/[,\s]/g, "").replace(/만원?$/, "");
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  return Math.round(Number(s) < 1000 ? Number(s) * 10000 : Number(s));
}

if (typeof module !== "undefined") {
  module.exports = { pumgap, decide, lowest, readListings, modelOf, whyNot, middle, won, readWon };
}
