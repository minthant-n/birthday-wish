import type { Locale, Occasion, VibeId } from "./types";
import type { VibeCopy } from "./vibes";

export const OCCASION_IDS = ["birthday", "anniversary"] as const;
export const DEFAULT_OCCASION: Occasion = "birthday";

export function isOccasion(value: unknown): value is Occasion {
  return value === "birthday" || value === "anniversary";
}

/** Missing or unknown stored values (legacy rows, seeds) count as birthday. */
export function normalizeOccasion(value: unknown): Occasion {
  return value === "anniversary" ? "anniversary" : "birthday";
}

const WISH_TITLE_PREFIX: Record<Occasion, string> = {
  birthday: "Happy Birthday",
  anniversary: "Happy Anniversary",
};

export function getWishTitle(
  occasion: Occasion,
  recipientName: string,
): string {
  return `${WISH_TITLE_PREFIX[occasion]} ${recipientName} ♥`;
}

export function getOgFallbackText(occasion: Occasion): string {
  return `${WISH_TITLE_PREFIX[occasion]} ♥`;
}

export type OccasionVibeCopy = Pick<
  VibeCopy,
  | "introTitle"
  | "introSubtitle"
  | "letterWord"
  | "readLetter"
  | "closingTitle"
  | "closingLines"
  | "sentimentalLines"
  | "metaDescription"
>;

export const ANNIVERSARY_COPY: Record<
  VibeId,
  Record<Locale, OccasionVibeCopy>
> = {
  romantic: {
    en: {
      introTitle: "An Anniversary Letter",
      introSubtitle: "For you, always ♥",
      letterWord: "Anniversary letter",
      readLetter: "Read my anniversary letter ♥",
      closingTitle: "Happy Anniversary, {name} ♥",
      closingLines: [
        "Every moment with you is a gift I never take for granted.",
        "Here's to us — today and for all the years to come.",
      ],
      sentimentalLines: [
        "Every time I hear this song,",
        "I fall in love with you all over again ...",
        "It's my little way of saying you're always in my thoughts,",
        "Happy Anniversary, {name}! ♥",
      ],
      metaDescription: "An anniversary letter made for you ♥",
    },
    my: {
      introTitle: "နှစ်ပတ်လည် စာတစ်စောင်",
      introSubtitle: "အမြဲတမ်း မင်းအတွက်ပါ ♥",
      letterWord: "နှစ်ပတ်လည်စာ",
      readLetter: "နှစ်ပတ်လည်စာလေး ဖတ်ပါ ♥",
      closingTitle: "နှစ်ပတ်လည် မင်္ဂလာပါ {name} ♥",
      closingLines: [
        "မင်းနဲ့ ဖြတ်သန်းရတဲ့ နေ့တိုင်းက ငါ့အတွက် အဖိုးတန်ဆုံး လက်ဆောင်ပဲ။",
        "ဒီနေ့နဲ့ နောက်နှစ်တွေအားလုံးမှာ မင်းနဲ့အတူ ရှိနေချင်တယ်။",
      ],
      sentimentalLines: [
        "ဒီသီချင်းကို ကြားတိုင်း၊",
        "မင်းကို အစအဆုံး ထပ်ခါထပ်ခါ ချစ်မိသွားပါတယ် ...",
        "ဒါက မင်းက အမြဲတမ်း ငါ့အတွေးထဲမှာပါဆိုတာ ပြောတဲ့ ငါ့ရဲ့ နည်းလမ်းလေးပါ၊",
        "နှစ်ပတ်လည် မင်္ဂလာပါ {name}! ♥",
      ],
      metaDescription:
        "မင်းအတွက် ဖန်တီးထားတဲ့ နှစ်ပတ်လည်စာတစ်စောင် ♥",
    },
  },
  bestie: {
    en: {
      introTitle: "Happy Anniversary!",
      introSubtitle: "Another year of us, partner in crime ♥",
      letterWord: "Anniversary note",
      readLetter: "Read my anniversary note ♥",
      closingTitle: "Happy Anniversary, {name}! ♥",
      closingLines: [
        "Another year of questionable decisions and unbeatable memories.",
        "Here's to many more adventures — love ya, always!",
      ],
      sentimentalLines: [
        "Every time this song plays,",
        "I laugh all over again about our chaos ...",
        "Here's to more adventures, more inside jokes, and more us —",
        "Happy Anniversary, {name}!",
      ],
      metaDescription: "An anniversary surprise made for you ♥",
    },
    my: {
      introTitle: "နှစ်ပတ်လည် အံ့အားသင့်စရာလေး",
      introSubtitle: "နောက်ထပ်နှစ်တွေအတွက်လည်း မင်းနဲ့ပဲ ♥",
      letterWord: "နှစ်ပတ်လည်စာ",
      readLetter: "ငါ့နှစ်ပတ်လည်စာလေးကို ဖတ်ပါ ♥",
      closingTitle: "နှစ်ပတ်လည် မင်္ဂလာပါ {name}! ♥",
      closingLines: [
        "ရယ်စရာတွေ၊ မေ့လို့မရတဲ့ အမှတ်တရတွေနဲ့ နောက်ထပ် တစ်နှစ် အတူတူ ဖြတ်သန်းခဲ့ရတာ ပျော်စရာကြီးပါပဲ။",
        "နောက်ထပ် စွန့်စားခန်းတွေ အများကြီး အတူတူ ကြံဖန်ကြရအောင် — အမြဲတမ်း ချစ်တယ်နော်!",
      ],
      sentimentalLines: [
        "ဒီသီချင်းကို ကြားတိုင်း၊",
        "ငါတို့ရဲ့ ရယ်စရာ အဖြစ်အပျက်တွေကို သတိရပြီး ရယ်မိပါတယ် ...",
        "နောက်ထပ် စွန့်စားခန်းတွေ၊ နောက်ထပ် ရယ်စရာတွေ၊ ငါတို့အတွက် အကောင်းဆုံးနေ့တွေ ရောက်လာပါစေ —",
        "နှစ်ပတ်လည် မင်္ဂလာပါ {name}! ♥",
      ],
      metaDescription:
        "မင်းအတွက် ဖန်တီးထားတဲ့ နှစ်ပတ်လည် အံ့အားသင့်စရာလေး ♥",
    },
  },
};

export const ANNIVERSARY_DEFAULT_MESSAGES: Record<
  VibeId,
  Record<Locale, string[]>
> = {
  romantic: {
    en: [
      "Happy Anniversary, my love! ♥\n\nEvery year with you feels like a new chapter of the best story I have ever known. Thank you for your patience, your laughter, and the quiet way you make every day feel like home.\n\nHere's to us — today and for all the years to come.",
      "To my favorite person on our special day,\n\nHappy Anniversary! Looking back at everything we have shared, I would choose you all over again in every lifetime.\n\nThe years ahead are brighter because you are in them. I love you more than words can say.",
      "Another year together, and I still get butterflies when you smile.\n\nThank you for walking beside me through the ordinary days and the unforgettable ones. You are my calm, my joy, and my favorite hello.\n\nHappy Anniversary, my heart. ♥",
    ],
    my: [
      "နှစ်ပတ်လည် မင်္ဂလာပါ ချစ်သူရေ! ♥\n\nမင်းနဲ့ ဖြတ်သန်းရတဲ့ နှစ်တိုင်းက ငါ့ဘဝရဲ့ အကောင်းဆုံး အခန်းတစ်ခန်းလိုပဲ။ မင်းရဲ့ စိတ်ရှည်မှု၊ ရယ်သံနဲ့ သာမန်နေ့တွေကို နွေးထွေးစေတဲ့ မင်းရဲ့ အပြုံးအတွက် ကျေးဇူးတင်တယ်။\n\nငါတို့ရဲ့ ဒီနေ့နဲ့ နောက်နှစ်တွေအားလုံးမှာ မင်းနဲ့အတူ ရှိနေချင်တယ်။",
      "ငါ့ရဲ့ အချစ်ဆုံးလူရေ၊ ငါတို့ရဲ့ နေ့လေးမှာ မင်းကို နှစ်ပတ်လည် မင်္ဂလာပါလို့ ပြောချင်တယ်။\n\nငါတို့ အတူဖြတ်သန်းခဲ့တဲ့ အမှတ်တရတွေကို ပြန်တွေးကြည့်တိုင်း ဘဝတိုင်းမှာ မင်းကိုပဲ ရွေးချယ်မိမှာပါ။\n\nမင်းရှိလို့ နောက်နှစ်တွေက ပိုလင်းလက်နေပါတယ်။ စကားလုံးတွေနဲ့ မဖော်ပြနိုင်လောက်အောင် မင်းကို ချစ်တယ်။",
      "မင်းနဲ့ အတူနေခဲ့တဲ့ နောက်ထပ် တစ်နှစ် — မင်းပြုံးတိုင်း ငါ့နှလုံးသား ခုန်မိဆဲပါပဲ။\n\nသာမန်နေ့တွေရော မမေ့နိုင်တဲ့နေ့တွေမှာပါ ငါ့ဘေးမှာ လျှောက်ပေးတဲ့အတွက် ကျေးဇူးတင်တယ်။ မင်းက ငါ့ရဲ့ အေးချမ်းမှု၊ ပျော်ရွှင်မှုနဲ့ အချစ်ဆုံးနှုတ်ဆက်စကားပဲ။\n\nနှစ်ပတ်လည် မင်္ဂလာပါ ငါ့နှလုံးသား ♥",
    ],
  },
  bestie: {
    en: [
      "Happy Anniversary, partner in crime! 🎉\n\nAnother year of questionable decisions, inside jokes and memories I would not trade for anything.\n\nThanks for always having my back — here's to many more adventures together. Love ya!",
      "Where do I even start, bestie?\n\nYou're my 2 a.m. call, my emergency contact for chaos, and the person who makes every boring day hilarious — and somehow every year with you gets better.\n\nHappy Anniversary to my favorite human. ♥",
      "Cheers to us, superstar! ✨\n\nThank you for the laughs, the pep talks, and for staying by my side through everything. Another year of friendship is worth celebrating big.\n\nHere's to more adventures, more inside jokes, and more us. Happy Anniversary! ♥",
    ],
    my: [
      "နှစ်ပတ်လည် မင်္ဂလာပါ အဖော်တော်! 🎉\n\nရယ်စရာတွေ၊ အတွင်းရေးဟာသတွေ၊ မေ့လို့မရတဲ့ အမှတ်တရတွေနဲ့ နောက်ထပ် တစ်နှစ် အတူတူ ဖြတ်သန်းခဲ့ရတာ ပျော်စရာကြီးပါပဲ။\n\nအမြဲတမ်း ငါ့ဘေးမှာ ရှိပေးတဲ့အတွက် ကျေးဇူးတင်တယ် — နောက်ထပ် စွန့်စားခန်းတွေကို အတူတူ သွားကြရအောင်။ ချစ်တယ်နော်!",
      "ဘယ်ကနေ စရမလဲ သူငယ်ချင်းရေ?\n\nမင်းက ညသန်းခေါင် ဖုန်းဆက်ရမယ့်သူ၊ ဒုက္ခရောက်ရင် အရင်လှမ်းခေါ်ရမယ့်သူ၊ ပျင်းစရာ နေ့တွေကို ရယ်စရာဖြစ်စေတဲ့ လူပဲ။ မင်းနဲ့ အတူရှိတဲ့ နှစ်တိုင်းက ပိုကောင်းလာတယ်။\n\nငါ့ရဲ့ အချစ်ဆုံးလူကို နှစ်ပတ်လည် မင်္ဂလာပါ! ♥",
      "ငါတို့အတွက် ခွက်ထပ်လိုက်ရအောင် ကြယ်ပွင့်ရေ! ✨\n\nရယ်မောမှုတွေ၊ အားပေးစကားတွေနဲ့ အရာရာမှာ ငါ့ဘေးမှာ ရှိပေးတဲ့အတွက် ကျေးဇူးတင်တယ်။ ဒီနှစ်တွေလည်း ငါတို့ရဲ့ ချစ်ခြင်းကို ကျင်းပဖို့ ထိုက်တန်ပါတယ်။\n\nနောက်ထပ် စွန့်စားခန်းတွေ၊ နောက်ထပ် အတွင်းရေး ဟာသတွေ၊ ငါတို့အတွက် နောက်ထပ် အမှတ်တရတွေ ရောက်လာပါစေ။ နှစ်ပတ်လည် မင်္ဂလာပါ! ♥",
    ],
  },
};
