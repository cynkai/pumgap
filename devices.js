// 기기마다 다른 것만 모았다. 어느 기기에나 같은 계산은 pumgap.js에 있다.
//
// models    고를 수 있는 모델
//   word    판매 글 제목에서 그 모델을 알아보는 말. 여러 개면 모두 있어야 한다
//   hint    손에 든 물건에서 그 모델을 알아보는 법
//   search  중고나라에서 찾을 말
//   price   FOUND_DAY에 그 화면을 정리한 시세. all개 중 kept개를 썼고, 쓸 매물이 적으면 null(모름)
//   most    같은 날 한 업체가 흠 없는 중고에 적어 둔 최고가. page는 그 값이 있는 화면
// unsure    "모르겠어요"를 골랐을 때 함께 따져 볼 모델과, 모델을 알아보는 법
// state     값을 크게 바꾸는 상태. 하나라도 아니면 답하지 않는다
// others    제목에 먼저 나오면 다른 물건인 말
// leaveOut  이 기기에서만 빼야 하는 매물과 그 이유
const FOUND_DAY = "2027-01-01";
const SHOP = "https://www.thekunm.com/bbs/board.php?bo_table=";

const DEVICES = {
  switch1: {
    name: "닌텐도 스위치1",
    models: {
      oled: {
        name: "OLED", word: /oled|올레드/i, hint: "뒤쪽 스탠드를 열면 HEG-001",
        search: "닌텐도스위치 oled", price: 225000, kept: 7, all: 20, most: 220000, page: "nintendo&wr_id=2",
      },
      v2: {
        name: "개선판", chip: "배터리 개선판", word: /개선/, hint: "본체 뒷면에 HAC-001(-01)",
        search: "닌텐도스위치 배터리개선판", price: 180000, kept: 10, all: 20, most: 150000, page: "nintendo&wr_id=4",
      },
      v1: {
        name: "초기형", word: /구형|초기형/, hint: "본체 뒷면에 HAC-001, 뒤에 (-01)이 없음",
        search: "닌텐도스위치 구형", price: 145000, kept: 10, all: 20, most: 100000, page: "nintendo&wr_id=1",
      },
      lite: {
        name: "라이트", word: /라이트|lite/i, hint: "본체 뒷면에 HDH-001", parts: "충전기가 있어요",
        search: "닌텐도스위치 라이트", price: 150000, kept: 11, all: 20, most: 110000, page: "nintendo&wr_id=3",
      },
    },
    unsure: {
      models: ["v2", "v1"], page: "nintendo",
      hint: "본체 뒷면에 HAC-001(-01)이 있으면 개선판, (-01)이 없으면 초기형\n지금 볼 수 없으면 상자로 짐작해요. 배경이 빨간색이면 개선판, 흰색이면 초기형",
    },
    state: ["켜지고 충전돼요", "조이콘 2개, 독, 충전기가 있어요", "스틱과 화면이 정상이에요"],
    others: /스위치 ?2(?!\d)/,
    leaveOut: [
      ["개조", /개조|피코|(커펌|ㅋㅍ)(?! ?가능)/],
      ["빠진 구성", /본체만|기기만|단품|(조이콘|독|충전기) ?없/],
      ["한정판", /에디션|한정판/],
      ["액세서리", /그립|핸들|(조이콘|독|충전기|케이스|박스)만(?! ?없)/],
      ["묶음", /게임(?!기)|타이틀|칩|프로콘|링피트|젤다|포켓몬|마리오|모동숲|동물의 ?숲|sd ?\d|\d ?(gb|tb|기가|테라)/i],
    ],
  },

  earphones: {
    name: "무선 이어폰",
    models: {
      pro3: {
        name: "프로3", word: /에어팟 ?(프로|pro) ?3/i, hint: "에어팟 유닛 밑면에 A3063, A3064, A3065",
        search: "에어팟 프로 3세대", price: 210000, kept: 10, all: 20, most: 160000, page: "purchase_model08&wr_id=7",
      },
      pro2c: {
        name: "프로2 C타입", word: [/에어팟 ?(프로|pro) ?2/i, /[c씨] ?타입|type ?c|usb ?-? ?c/i], hint: "충전 케이스 단자가 C타입. 에어팟 유닛 밑면에 A3047, A3048, A3049",
        search: "에어팟 프로2 C타입", price: 175000, kept: 7, all: 20, most: 120000, page: "purchase_model08&wr_id=4",
      },
      pro2l: {
        name: "프로2 8핀", word: [/에어팟 ?(프로|pro) ?2/i, /8 ?핀|라이트닝/], hint: "충전 케이스 단자가 8핀. 에어팟 유닛 밑면에 A2698, A2699, A2931",
        search: "에어팟 프로2 8핀", price: 120000, kept: 9, all: 20, most: 110000, page: "purchase_model08&wr_id=4",
      },
      pro1: {
        name: "프로1", word: /에어팟 ?(프로|pro) ?1/i, hint: "에어팟 유닛 밑면에 A2083, A2084",
        search: "에어팟 프로 1세대", price: 70000, kept: 8, all: 20, most: 90000, page: "purchase_model08&wr_id=3",
      },
      air4: {
        name: "4세대 노캔", word: [/에어팟 ?4/, /노캔(?! ?x)|노이즈 ?캔슬링|anc/i], hint: "에어팟 유닛 밑면에 A3055, A3056, A3057",
        search: "에어팟 4세대 노캔", price: null, kept: 3, all: 20, most: 90000, page: "purchase_model08&wr_id=6",
      },
      air3: {
        name: "3세대", word: /에어팟 ?3/, hint: "에어팟 유닛 밑면에 A2564, A2565",
        search: "에어팟 3세대", price: null, kept: 4, all: 20, most: 80000, page: "purchase_model08&wr_id=2",
      },
      buds3p: {
        name: "버즈3 프로", word: /버즈 ?3 ?\(?(프로|pro)(?! ?아님)|버즈 ?(프로|pro) ?3/i, hint: "모델 번호가 SM-R630",
        search: "갤럭시 버즈3 프로", price: 145000, kept: 6, all: 20, most: 100000, page: "buds&wr_id=13",
      },
      buds2p: {
        name: "버즈2 프로", word: /버즈 ?2 ?\(?(프로|pro)(?! ?아님)|버즈 ?(프로|pro) ?2/i, hint: "모델 번호가 SM-R510",
        search: "갤럭시 버즈2 프로", price: 85000, kept: 7, all: 16, most: 70000, page: "buds&wr_id=11",
      },
    },
    unsure: {
      models: ["pro3", "pro2c", "pro2l", "pro1", "air4", "air3", "buds3p", "buds2p"], page: "purchase_model08",
      hint: "에어팟은 유닛 밑면에 A로 시작하는 번호가 있어요. 아이폰 설정에서 에어팟 이름을 눌러도 나와요\n버즈는 연결한 폰의 Galaxy Wearable 앱에 모델 이름이 나와요",
    },
    state: ["양쪽 다 소리가 나고 충전돼요", "양쪽 유닛과 충전 케이스가 다 있어요", "정품이고 배터리가 금방 닳지 않아요"],
    leaveOut: [
      ["낱개", /본체|유닛|왼쪽|오른쪽|좌측|우측|한쪽|이어버드|단품|몸통|충전 ?케이스|케이스 ?(8핀|c타입)|[공빈] ?박스/i],
      ["액세서리", /케이스 ?(만|판매|팝니다|팔아)|(?<!(및|와|과|랑|\+) ?)케이스$|이어팁( ?\d|만|$)|폼팁|슈피젠|컴플라이|아즈라/],
      ["묶음", /워치|아이폰|아이패드|맥북|일괄/],
      ["가짜", /차이팟|짝퉁|레플/],
    ],
  },
};

if (typeof module !== "undefined") module.exports = { DEVICES };
