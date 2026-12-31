// 품값: 직접 팔아 더 받는 돈이, 더 드는 시간의 값을 하는가.

// 내 품값. 한 시간을 더 쓰면 적어도 이만큼은 더 받아야 직접 판다.
const MY_HOUR = 20000;

// 업체를 알아보고 보내는 것도 일이다. 많아야 이만큼 더 버는 정도면 그냥 직접 판다.
const SMALL_GAIN = 10000;

// 그 시간의 품값. 어림이라서 천 원 단위로만 말한다.
function pumgap(minutes) {
  return roundTo(1000, (MY_HOUR * minutes) / 60);
}

// 모르는 값은 0이 아니라 null이다.
// 부른 값이 업체가 적어 둔 최고가(most)보다 낮으면 둘 중 하나가 틀린 것이라, 시세를 모르는 것으로 본다.
function trusted(direct, shop, most) {
  return shop === null && direct < most ? null : direct;
}

// 직접 팔까(direct), 업체에 넘길까(shop). 업체 값(shop)을 모르면 업체가 적어 둔 최고가로 따져 본다.
function decide(direct, shop, most, minutes) {
  if (minutes === null) return { side: null };
  const worth = pumgap(minutes);
  if (trusted(direct, shop, most) === null) return { side: null, need: (shop ?? most) + worth }; // 이만큼 받을 수 있으면 직접

  const limit = direct - worth; // 업체에서 이보다 더 받아야 업체가 낫다
  if (limit < 0) return { side: "shop", limit };
  if (shop !== null) return { side: shop > limit ? "shop" : "direct", limit };
  const gain = most - limit; // 업체에 넘겨서 더 벌 수 있는 돈은 많아야 이만큼
  return { side: gain > SMALL_GAIN ? "shop" : "direct", limit, gain };
}

// 흥정할 때 받아야 하는 가장 낮은 값. 사진과 채팅은 이미 한 일이라 남은 만남만 친다.
function lowest(direct, shop, most, meeting) {
  return Math.min(direct, (shop ?? most) + pumgap(meeting));
}

// 어느 기기든 값이 크게 달라서 빼는 매물. 기기마다 더 빼는 것은 devices.js의 leaveOut에 있다.
const LEAVE_OUT = [
  ["사는 글", /삽니다|구해요|구합니다|매입/],
  ["고장·부품용", /부품|파손|침수(?! ?없)|고장(?! ?없)|(?<!무)하자(?! ?없)/],
  ["새것", /미개봉|(새상품|새제품)(?!급)/],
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
function modelOf(title, device) {
  let first = null, at = Infinity;
  const look = (id, words) => {
    const i = words.every((w) => w.test(title)) ? title.search(words[0]) : -1;
    if (i >= 0 && i < at) [first, at] = [id, i];
  };
  for (const [id, m] of Object.entries(device.models)) look(id, [m.word].flat());
  if (device.others) look("others", [device.others]);
  return first;
}

// 계산에서 빼는 이유. 쓸 매물이면 null.
function whyNot(title, device, model) {
  const is = modelOf(title, device);
  if (is === null) return "모델을 알 수 없음";
  if (is !== model) return "다른 모델";
  const hit = [...LEAVE_OUT, ...device.leaveOut].find(([, word]) => word.test(title));
  return hit ? hit[0] : null;
}

// 복사한 화면을 정리한다. 매물마다 뺀 이유(why)를 붙이고, 남은 것의 가운데 값을 낸다.
function tidy(text, device, model) {
  const list = readListings(text).map((x) => ({ ...x, why: whyNot(x.title, device, model) }));
  const kept = list.filter((x) => !x.why);
  return { list, all: list.length, kept: kept.length, price: middle(kept.map((x) => x.price)) };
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
  module.exports = { pumgap, trusted, decide, lowest, readListings, modelOf, whyNot, tidy, middle, won, readWon };
}
