import type { Locale, Occasion, VibeId } from "./types";
import type { VibeCopy } from "./vibes";

export const OCCASION_IDS = [
  "birthday",
  "anniversary",
  "valentine",
  "graduation",
  "friendship",
  "just-because",
] as const;
export const DEFAULT_OCCASION: Occasion = "birthday";

type NonBirthdayOccasion = Exclude<Occasion, "birthday">;

export function isOccasion(value: unknown): value is Occasion {
  return (
    typeof value === "string" &&
    (OCCASION_IDS as readonly string[]).includes(value)
  );
}

/** Missing or unknown stored values (legacy rows, seeds) count as birthday. */
export function normalizeOccasion(value: unknown): Occasion {
  return isOccasion(value) ? value : "birthday";
}

const WISH_TITLE_PREFIX: Record<Occasion, string> = {
  birthday: "Happy Birthday",
  anniversary: "Happy Anniversary",
  valentine: "Happy Valentine's Day",
  graduation: "Happy Graduation",
  friendship: "Happy Friendship Day",
  "just-because": "Just Because",
};

export function getWishTitle(
  occasion: Occasion,
  recipientName: string,
): string {
  const prefix = WISH_TITLE_PREFIX[occasion];
  return occasion === "just-because"
    ? `${prefix}, ${recipientName} ♥`
    : `${prefix} ${recipientName} ♥`;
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

export const OCCASION_COPY: Record<
  NonBirthdayOccasion,
  Record<VibeId, Record<Locale, OccasionVibeCopy>>
> = {
  anniversary: {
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
  },
  valentine: {
    romantic: {
      en: {
        introTitle: "A Valentine Letter",
        introSubtitle: "For you, my love ♥",
        letterWord: "Valentine letter",
        readLetter: "Read my valentine letter ♥",
        closingTitle: "Happy Valentine's Day, {name} ♥",
        closingLines: [
          "You are my favorite part of every single day.",
          "With all my heart, today and always.",
        ],
        sentimentalLines: [
          "Every time I hear this song,",
          "I fall for you all over again ...",
          "It's my little way of saying you're always in my heart,",
          "Happy Valentine's Day, {name}! ♥",
        ],
        metaDescription: "A Valentine's Day letter made for you ♥",
      },
      my: {
        introTitle: "ချစ်သူများနေ့ စာတစ်စောင်",
        introSubtitle: "မင်းအတွက်ပါ ချစ်သူရေ ♥",
        letterWord: "ချစ်သူများနေ့စာ",
        readLetter: "ချစ်သူများနေ့စာလေး ဖတ်ပါ ♥",
        closingTitle: "ချစ်သူများနေ့ မင်္ဂလာပါ {name} ♥",
        closingLines: [
          "မင်းက ငါ့ရဲ့ နေ့တိုင်းရဲ့ အချစ်ဆုံးအပိုင်းပဲ။",
          "ဒီနေ့ရော နောက်နေ့တွေမှာပါ ငါ့နှလုံးသားလုံးနဲ့ မင်းကို ချစ်တယ်။",
        ],
        sentimentalLines: [
          "ဒီသီချင်းကို ကြားတိုင်း၊",
          "မင်းကို အစအဆုံး ထပ်ခါထပ်ခါ ချစ်မိသွားပါတယ် ...",
          "ဒါက မင်းက အမြဲတမ်း ငါ့နှလုံးသားထဲမှာပါဆိုတာ ပြောတဲ့ ငါ့ရဲ့ နည်းလမ်းလေးပါ၊",
          "ချစ်သူများနေ့ မင်္ဂလာပါ {name}! ♥",
        ],
        metaDescription:
          "မင်းအတွက် ဖန်တီးထားတဲ့ ချစ်သူများနေ့စာတစ်စောင် ♥",
      },
    },
    bestie: {
      en: {
        introTitle: "Happy Valentine's, Bestie!",
        introSubtitle: "A little love for you ♥",
        letterWord: "Valentine note",
        readLetter: "Read my valentine note ♥",
        closingTitle: "Happy Valentine's Day, {name}! ♥",
        closingLines: [
          "You make life sweeter just by being in it.",
          "Sending you all the love and chocolate today!",
        ],
        sentimentalLines: [
          "Every time this song plays,",
          "I think of all our best laughs ...",
          "Here's to more adventures, more inside jokes, and more us —",
          "Happy Valentine's Day, {name}! ♥",
        ],
        metaDescription: "A Valentine's Day surprise made for you ♥",
      },
      my: {
        introTitle: "ချစ်သူများနေ့ မင်္ဂလာပါ သူငယ်ချင်းရေ!",
        introSubtitle: "မင်းအတွက် အချစ်လေးတစ်ခု ♥",
        letterWord: "ချစ်သူများနေ့ မှတ်စု",
        readLetter: "ငါ့ချစ်သူများနေ့ မှတ်စုလေး ဖတ်ပါ ♥",
        closingTitle: "ချစ်သူများနေ့ မင်္ဂလာပါ {name}! ♥",
        closingLines: [
          "မင်းရှိတာနဲ့တင် ငါ့ဘဝက ပိုချိုမြိန်နေပါတယ်။",
          "ဒီနေ့ မင်းကို အချစ်တွေနဲ့ ချောကလက်တွေ အကုန်ပေးလိုက်တယ်!",
        ],
        sentimentalLines: [
          "ဒီသီချင်းကို ကြားတိုင်း၊",
          "ငါတို့ရဲ့ အကောင်းဆုံး ရယ်သံတွေကို သတိရပါတယ် ...",
          "နောက်ထပ် စွန့်စားခန်းတွေ၊ နောက်ထပ် ရယ်စရာတွေ၊ ငါတို့အတွက် နောက်ထပ် အမှတ်တရတွေ ရောက်လာပါစေ —",
          "ချစ်သူများနေ့ မင်္ဂလာပါ {name}! ♥",
        ],
        metaDescription:
          "မင်းအတွက် ဖန်တီးထားတဲ့ ချစ်သူများနေ့ အံ့အားသင့်စရာလေး ♥",
      },
    },
  },
  graduation: {
    romantic: {
      en: {
        introTitle: "A Graduation Letter",
        introSubtitle: "So proud of you ♥",
        letterWord: "Graduation letter",
        readLetter: "Read my graduation letter ♥",
        closingTitle: "Happy Graduation, {name} ♥",
        closingLines: [
          "You worked so hard for this — today is yours to celebrate.",
          "Here's to everything you'll dream up next.",
        ],
        sentimentalLines: [
          "Every time I hear this song,",
          "I think of how far you've come ...",
          "It's my little way of saying I'm so proud of you,",
          "Happy Graduation, {name}! ♥",
        ],
        metaDescription: "A graduation letter made for you ♥",
      },
      my: {
        introTitle: "ဘွဲ့နှင်းသဘင် စာတစ်စောင်",
        introSubtitle: "မင်းအတွက် ဂုဏ်ယူနေတယ် ♥",
        letterWord: "ဘွဲ့နှင်းသဘင်စာ",
        readLetter: "ဘွဲ့နှင်းသဘင်စာလေး ဖတ်ပါ ♥",
        closingTitle: "ဘွဲ့နှင်းသဘင် မင်္ဂလာပါ {name} ♥",
        closingLines: [
          "ဒီနေ့အတွက် မင်း အရမ်းကြိုးစားခဲ့တယ် — ဒီနေ့က မင်းရဲ့ ဂုဏ်ယူစရာနေ့ပဲ။",
          "နောက်လာမယ့် အိပ်မက်တွေအားလုံး ဖြစ်လာပါစေ။",
        ],
        sentimentalLines: [
          "ဒီသီချင်းကို ကြားတိုင်း၊",
          "မင်း ဘယ်လောက်ထိ ကြိုးစားခဲ့တာလဲဆိုတာ သတိရပါတယ် ...",
          "ဒါက မင်းအတွက် ငါ အရမ်းဂုဏ်ယူနေတယ်ဆိုတာ ပြောတဲ့ ငါ့ရဲ့ နည်းလမ်းလေးပါ၊",
          "ဘွဲ့နှင်းသဘင် မင်္ဂလာပါ {name}! ♥",
        ],
        metaDescription:
          "မင်းအတွက် ဖန်တီးထားတဲ့ ဘွဲ့နှင်းသဘင်စာတစ်စောင် ♥",
      },
    },
    bestie: {
      en: {
        introTitle: "You Did It, Graduate!",
        introSubtitle: "We're celebrating you ♥",
        letterWord: "Graduation note",
        readLetter: "Read my graduation note ♥",
        closingTitle: "Happy Graduation, {name}! ♥",
        closingLines: [
          "You survived the late nights and the endless assignments — time to celebrate!",
          "So proud of you, graduate. Now let's party!",
        ],
        sentimentalLines: [
          "Every time this song plays,",
          "I think of all the memories we made along the way ...",
          "Here's to more adventures, more inside jokes, and more us —",
          "Happy Graduation, {name}! ♥",
        ],
        metaDescription: "A graduation surprise made for you ♥",
      },
      my: {
        introTitle: "ဘွဲ့ရသွားပြီ သူငယ်ချင်းရေ!",
        introSubtitle: "မင်းရဲ့ ဂုဏ်ယူစရာနေ့လေး ♥",
        letterWord: "ဘွဲ့နှင်းသဘင် မှတ်စု",
        readLetter: "ငါ့ဘွဲ့နှင်းသဘင် မှတ်စုလေး ဖတ်ပါ ♥",
        closingTitle: "ဘွဲ့နှင်းသဘင် မင်္ဂလာပါ {name}! ♥",
        closingLines: [
          "ညအိပ်ရာဝင်ချိန်တွေ၊ စာတွေအများကြီးနဲ့ ရုန်းကန်ခဲ့ရတာတွေ အားလုံး ပြီးသွားပြီ — ပျော်စရာနေ့ပဲ!",
          "မင်းအတွက် အရမ်းဂုဏ်ယူနေတယ် ဘွဲ့ရလူငယ်ရေ။ အခု ပျော်ပျော်ရွှင်ရွှင် ကျင်းပကြရအောင်!",
        ],
        sentimentalLines: [
          "ဒီသီချင်းကို ကြားတိုင်း၊",
          "ငါတို့ အတူဖြတ်သန်းခဲ့တဲ့ အမှတ်တရတွေကို သတိရပါတယ် ...",
          "နောက်ထပ် စွန့်စားခန်းတွေ၊ နောက်ထပ် ရယ်စရာတွေ၊ ငါတို့အတွက် နောက်ထပ် အမှတ်တရတွေ ရောက်လာပါစေ —",
          "ဘွဲ့နှင်းသဘင် မင်္ဂလာပါ {name}! ♥",
        ],
        metaDescription:
          "မင်းအတွက် ဖန်တီးထားတဲ့ ဘွဲ့နှင်းသဘင် အံ့အားသင့်စရာလေး ♥",
      },
    },
  },
  friendship: {
    romantic: {
      en: {
        introTitle: "A Friendship Letter",
        introSubtitle: "For a friend who feels like family ♥",
        letterWord: "Friendship letter",
        readLetter: "Read my friendship letter ♥",
        closingTitle: "Happy Friendship Day, {name} ♥",
        closingLines: [
          "Some people are just meant to stay in your life.",
          "I'm so lucky you're one of them.",
        ],
        sentimentalLines: [
          "Every time I hear this song,",
          "I think of all the years we've shared ...",
          "It's my little way of saying you're always in my heart,",
          "Happy Friendship Day, {name}! ♥",
        ],
        metaDescription: "A friendship letter made for you ♥",
      },
      my: {
        introTitle: "ခင်မင်ရင်းနှီးမှု စာတစ်စောင်",
        introSubtitle: "မိသားစုလိုချစ်ခင်ရတဲ့ သူငယ်ချင်းအတွက် ♥",
        letterWord: "ခင်မင်ရင်းနှီးမှုစာ",
        readLetter: "ခင်မင်ရင်းနှီးမှုစာလေး ဖတ်ပါ ♥",
        closingTitle: "သူငယ်ချင်းများနေ့ မင်္ဂလာပါ {name} ♥",
        closingLines: [
          "တချို့လူတွေက ဘဝမှာ အမြဲရှိနေဖို့ သတ်မှတ်ထားသလိုပဲ။",
          "မင်းလည်း ငါ့ဘဝထဲမှာ ဒီလိုလူမျိုးပဲ ဖြစ်လို့ ငါ အရမ်းကံကောင်းတယ်။",
        ],
        sentimentalLines: [
          "ဒီသီချင်းကို ကြားတိုင်း၊",
          "ငါတို့ အတူဖြတ်သန်းခဲ့တဲ့ နှစ်တွေကို သတိရပါတယ် ...",
          "ဒါက မင်းက အမြဲတမ်း ငါ့နှလုံးသားထဲမှာပါဆိုတာ ပြောတဲ့ ငါ့ရဲ့ နည်းလမ်းလေးပါ၊",
          "သူငယ်ချင်းများနေ့ မင်္ဂလာပါ {name}! ♥",
        ],
        metaDescription:
          "မင်းအတွက် ဖန်တီးထားတဲ့ ခင်မင်ရင်းနှီးမှုစာတစ်စောင် ♥",
      },
    },
    bestie: {
      en: {
        introTitle: "For My Favorite Human",
        introSubtitle: "Friendship goals, forever ♥",
        letterWord: "Friendship note",
        readLetter: "Read my friendship note ♥",
        closingTitle: "Happy Friendship Day, {name}! ♥",
        closingLines: [
          "Life is so much funnier with you in it.",
          "Here's to many more years of us!",
        ],
        sentimentalLines: [
          "Every time this song plays,",
          "I think of all our chaos and laughs ...",
          "Here's to more adventures, more inside jokes, and more us —",
          "Happy Friendship Day, {name}! ♥",
        ],
        metaDescription: "A friendship surprise made for you ♥",
      },
      my: {
        introTitle: "ငါ့အချစ်ဆုံးလူအတွက်",
        introSubtitle: "အမြဲတမ်း သူငယ်ချင်းတွေပါ ♥",
        letterWord: "ခင်မင်ရင်းနှီးမှု မှတ်စု",
        readLetter: "ငါ့ခင်မင်ရင်းနှီးမှု မှတ်စုလေး ဖတ်ပါ ♥",
        closingTitle: "သူငယ်ချင်းများနေ့ မင်္ဂလာပါ {name}! ♥",
        closingLines: [
          "မင်းရှိတဲ့အတွက် ငါ့ဘဝက ပိုပြီး ရယ်စရာကောင်းနေပါတယ်။",
          "ငါတို့ နောက်ထပ် နှစ်တွေအများကြီး အတူတူ ရှိကြရအောင်!",
        ],
        sentimentalLines: [
          "ဒီသီချင်းကို ကြားတိုင်း၊",
          "ငါတို့ရဲ့ ရယ်စရာတွေ၊ ကစားပွဲတွေကို သတိရပါတယ် ...",
          "နောက်ထပ် စွန့်စားခန်းတွေ၊ နောက်ထပ် ရယ်စရာတွေ၊ ငါတို့အတွက် နောက်ထပ် အမှတ်တရတွေ ရောက်လာပါစေ —",
          "သူငယ်ချင်းများနေ့ မင်္ဂလာပါ {name}! ♥",
        ],
        metaDescription:
          "မင်းအတွက် ဖန်တီးထားတဲ့ ခင်မင်ရင်းနှီးမှု အံ့အားသင့်စရာလေး ♥",
      },
    },
  },
  "just-because": {
    romantic: {
      en: {
        introTitle: "Just Because",
        introSubtitle: "No occasion, just you ♥",
        letterWord: "Little note",
        readLetter: "Read my little note ♥",
        closingTitle: "Just Because, {name} ♥",
        closingLines: [
          "No special day needed to celebrate you.",
          "I just wanted you to know you're loved.",
        ],
        sentimentalLines: [
          "Every time I hear this song,",
          "I think of the little things that make you you ...",
          "It's my little way of saying you're always on my mind,",
          "Just because, {name}! ♥",
        ],
        metaDescription: "A little just-because note made for you ♥",
      },
      my: {
        introTitle: "အကြောင်းမလိုဘဲ",
        introSubtitle: "ဘာနေ့မှ မဟုတ်ဘဲ မင်းအတွက်ပဲ ♥",
        letterWord: "စာတိုလေး",
        readLetter: "ငါ့စာတိုလေးကို ဖတ်ပါ ♥",
        closingTitle: "အကြောင်းမလိုဘဲ {name} ♥",
        closingLines: [
          "မင်းကို ဂုဏ်ပြုဖို့ အထူးနေ့တစ်နေ့ မလိုပါဘူး။",
          "မင်းကို ချစ်တယ်ဆိုတာ သိစေချင်ရုံပါပဲ။",
        ],
        sentimentalLines: [
          "ဒီသီချင်းကို ကြားတိုင်း၊",
          "မင်းကို မင်းဖြစ်စေတဲ့ အသေးအမွှားလေးတွေကို သတိရပါတယ် ...",
          "ဒါက မင်းက အမြဲတမ်း ငါ့အတွေးထဲမှာပါဆိုတာ ပြောတဲ့ ငါ့ရဲ့ နည်းလမ်းလေးပါ၊",
          "အကြောင်းမလိုဘဲ {name}! ♥",
        ],
        metaDescription:
          "မင်းအတွက် ဖန်တီးထားတဲ့ အကြောင်းမလိုဘဲ စာတိုလေး ♥",
      },
    },
    bestie: {
      en: {
        introTitle: "Just Because!",
        introSubtitle: "No reason needed, bestie ♥",
        letterWord: "Just-because note",
        readLetter: "Read my just-because note ♥",
        closingTitle: "Just Because, {name}! ♥",
        closingLines: [
          "No special day, no holiday — just a little thank you for being you.",
          "Love ya, always!",
        ],
        sentimentalLines: [
          "Every time this song plays,",
          "I think of all our random adventures ...",
          "Here's to more adventures, more inside jokes, and more us —",
          "Just because, {name}! ♥",
        ],
        metaDescription: "A just-because surprise made for you ♥",
      },
      my: {
        introTitle: "အကြောင်းမလိုဘဲ!",
        introSubtitle: "ဘာအကြောင်းပြချက်မှ မလိုဘဲ သူငယ်ချင်းရေ ♥",
        letterWord: "အကြောင်းမလိုဘဲ မှတ်စု",
        readLetter: "ငါ့အကြောင်းမလိုဘဲ မှတ်စုလေး ဖတ်ပါ ♥",
        closingTitle: "အကြောင်းမလိုဘဲ {name}! ♥",
        closingLines: [
          "အထူးနေ့တစ်နေ့၊ အားလပ်ရက်တစ်ရက် မလိုပါဘူး — မင်းက မင်းဖြစ်နေတာလေးအတွက် ကျေးဇူးတင်စကားလေးပဲ။",
          "အမြဲတမ်း ချစ်တယ်နော်!",
        ],
        sentimentalLines: [
          "ဒီသီချင်းကို ကြားတိုင်း၊",
          "ငါတို့ရဲ့ ရုတ်တရက် စွန့်စားခန်းလေးတွေကို သတိရပါတယ် ...",
          "နောက်ထပ် စွန့်စားခန်းတွေ၊ နောက်ထပ် ရယ်စရာတွေ၊ ငါတို့အတွက် နောက်ထပ် အမှတ်တရတွေ ရောက်လာပါစေ —",
          "အကြောင်းမလိုဘဲ {name}! ♥",
        ],
        metaDescription:
          "မင်းအတွက် ဖန်တီးထားတဲ့ အကြောင်းမလိုဘဲ အံ့အားသင့်စရာလေး ♥",
      },
    },
  },
};

export const ANNIVERSARY_COPY = OCCASION_COPY.anniversary;

export const OCCASION_DEFAULT_MESSAGES: Record<
  NonBirthdayOccasion,
  Record<VibeId, Record<Locale, string[]>>
> = {
  anniversary: {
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
  },
  valentine: {
    romantic: {
      en: [
        "Happy Valentine's Day, my love! ♥\n\nYou make every ordinary day feel like a love letter. Thank you for your smile, your patience, and the way you make my world softer.\n\nI'm so lucky to call you mine. Today and always, I love you.",
        "To my favorite person,\n\nHappy Valentine's Day! I still get butterflies whenever you walk into the room. Your laugh is my favorite sound, and your heart is the kindest one I know.\n\nI hope today feels as sweet and special as you are to me.",
        "My Valentine,\n\nAnother Valentine's Day with you feels like winning the lottery all over again. Thank you for loving me in the little ways that matter most.\n\nHere's to us — today, tomorrow, and every day after. ♥",
      ],
      my: [
        "ချစ်သူများနေ့ မင်္ဂလာပါ ချစ်သူရေ! ♥\n\nမင်းက သာမန်နေ့တိုင်းကို အချစ်စာလေးတစ်စောင်လို ဖြစ်စေတယ်။ မင်းရဲ့ အပြုံး၊ စိတ်ရှည်မှုနဲ့ ငါ့ဘဝကို နူးညံ့စေတဲ့ မင်းအတွက် ကျေးဇူးတင်တယ်။\n\nမင်းက ငါ့ရဲ့ ဖြစ်လို့ ငါ အရမ်းကံကောင်းတယ်။ ဒီနေ့ရော အမြဲတမ်းပါ မင်းကို ချစ်တယ်။",
        "ငါ့ရဲ့ အချစ်ဆုံးလူရေ၊\n\nချစ်သူများနေ့ မင်္ဂလာပါ! မင်း အခန်းထဲ ဝင်လာတိုင်း ငါ့နှလုံးသား ခုန်မိဆဲပါပဲ။ မင်းရဲ့ ရယ်သံက ငါ့အကြိုက်ဆုံးအသံ၊ မင်းရဲ့ နှလုံးသားက ငါသိသလောက် အကြင်နာဆုံးပဲ။\n\nဒီနေ့လေး မင်းလို ချိုမြိန်ပြီး အထူးအဆန်းဖြစ်ပါစေ။",
        "ငါ့ရဲ့ ချစ်သူ၊\n\nမင်းနဲ့ နောက်ထပ် ချစ်သူများနေ့တစ်ခု ကျင်းပရတာ ထီပေါက်သလို ခံစားရပါတယ်။ အသေးအမွှားလေးတွေထဲမှာ မင်း ငါ့ကို ချစ်ပေးတဲ့အတွက် ကျေးဇူးတင်တယ်။\n\nငါတို့အတွက် — ဒီနေ့၊ မနက်ဖြန်၊ ပြီးတော့ နောက်နေ့တိုင်းမှာ။ ♥",
      ],
    },
    bestie: {
      en: [
        "Happy Valentine's Day, bestie! ♥\n\nWho needs romance when I have a friend like you? Thank you for the laughs, the late-night talks, and always showing up when it matters.\n\nSending you all the chocolate and love today — you deserve it.",
        "To my favorite partner in crime,\n\nHappy Valentine's Day! You make every boring day hilarious and every hard day lighter just by being there.\n\nHere's to more adventures, more inside jokes, and more us. Love ya!",
        "Hey superstar! ♥\n\nToday is about love, so I'm celebrating you — my ride-or-die, my 2 a.m. call, my favorite human.\n\nHope your day is full of sweet treats and people who adore you as much as I do.",
      ],
      my: [
        "ချစ်သူများနေ့ မင်္ဂလာပါ သူငယ်ချင်းရေ! ♥\n\nငါ့ဆီမှာ မင်းလို သူငယ်ချင်းတစ်ယောက် ရှိနေတာနဲ့တင် လုံလောက်နေပြီ။ ရယ်သံတွေ၊ ညသန်းခေါင် စကားလက်ဆုံကျတာတွေနဲ့ လိုအပ်ချိန်တိုင်း ရှိနေပေးတဲ့အတွက် ကျေးဇူးတင်တယ်။\n\nဒီနေ့ မင်းကို ချောကလက်တွေ၊ အချစ်တွေ အကုန်ပေးလိုက်တယ် — မင်းနဲ့ ထိုက်တန်တယ်။",
        "ငါ့ရဲ့ အဖော်တော်ဆီ၊\n\nချစ်သူများနေ့ မင်္ဂလာပါ! မင်းရှိတဲ့အတွက် ပျင်းစရာနေ့တိုင်းက ရယ်စရာဖြစ်သွားပြီး ခက်ခဲတဲ့နေ့တိုင်းက ပိုပေါ့ပါးသွားတယ်။\n\nနောက်ထပ် စွန့်စားခန်းတွေ၊ နောက်ထပ် အတွင်းရေး ဟာသတွေ၊ ငါတို့အတွက် နောက်ထပ် အမှတ်တရတွေ ရောက်လာပါစေ။ ချစ်တယ်နော်!",
        "ဟေ့ ကြယ်ပွင့်ရေ! ♥\n\nဒီနေ့က အချစ်နေ့ဆိုတော့ ငါ မင်းကို ဂုဏ်ပြုချင်တာပဲ — ငါ့ရဲ့ အဖော်တော်၊ ညသန်းခေါင် ဖုန်းဆက်ရမယ့်သူ၊ ငါ့ရဲ့ အချစ်ဆုံးလူ။\n\nမင်းရဲ့ဒီနေ့လေး ချိုမြိန်တဲ့ အရသာတွေနဲ့ မင်းကို ငါလောက်ချစ်တဲ့ လူတွေနဲ့ ပြည့်စုံပါစေ။",
      ],
    },
  },
  graduation: {
    romantic: {
      en: [
        "Happy Graduation, my love! ♥\n\nYou worked so hard for this moment, and I watched you push through every late night and every doubt. I am so proud of you.\n\nHere's to the next chapter — I can't wait to watch you shine.",
        "To my favorite graduate,\n\nCongratulations! All those hours of studying and planning finally paid off. Your dedication inspires me every single day.\n\nTake a moment today to celebrate how far you've come. You deserve it.",
        "My love, you did it! ♥\n\nThis milestone belongs to you — your patience, your courage, and your late-night coffee runs all led here.\n\nThe future is wide open, and I'm so happy I get to be by your side as you step into it.",
      ],
      my: [
        "ဘွဲ့နှင်းသဘင် မင်္ဂလာပါ ချစ်သူရေ! ♥\n\nဒီအခိုက်အတန့်အတွက် မင်း အရမ်းကြိုးစားခဲ့တယ်။ ညအိပ်ရာဝင်ချိန်တွေ၊ သံသယတွေကို ဖြတ်ကျော်လာတဲ့ မင်းကို ကြည့်ပြီး ငါ အရမ်းဂုဏ်ယူနေတယ်။\n\nနောက်ထပ် အခန်းသစ်အတွက် — မင်း လင်းလက်နေတာကို ကြည့်ဖို့ ငါ စောင့်မနေနိုင်တော့ဘူး။",
        "ငါ့ရဲ့ အချစ်ဆုံး ဘွဲ့ရလူငယ်ဆီ၊\n\nဂုဏ်ယူပါတယ်! စာတွေကျက်ခဲ့တဲ့၊ စီမံခဲ့တဲ့ နာရီတွေအားလုံး အောင်မြင်သွားပြီ။ မင်းရဲ့ ဇွဲလုံ့လက ငါ့ကို နေ့တိုင်း စေ့ဆော်ပေးတယ်။\n\nဒီနေ့လေး မင်း ဘယ်လောက်ထိ ရောက်လာပြီလဲဆိုတာ ဂုဏ်ပြုဖို့ အချိန်ယူလိုက်ပါ။ မင်းနဲ့ ထိုက်တန်တယ်။",
        "ငါ့ချစ်သူ မင်း အောင်မြင်သွားပြီ! ♥\n\nဒီမှတ်တိုင်က မင်းရဲ့ပဲ — မင်းရဲ့ စိတ်ရှည်မှု၊ ရဲစွမ်းသတ္တိနဲ့ ညသန်းခေါင် ကော်ဖီသောက်ခဲ့တာတွေအားလုံး ဒီကို ရောက်လာစေခဲ့တယ်။\n\nအနာဂတ်က ကျယ်ပြန့်စွာ ဖွင့်ထားပြီး မင်းရဲ့ဘေးမှာ ရှိနိုင်တဲ့အတွက် ငါ အရမ်းပျော်တယ်။",
      ],
    },
    bestie: {
      en: [
        "Happy Graduation, graduate! ♥\n\nYou actually did it! All those late nights, group projects, and coffee runs finally paid off.\n\nSo proud of you. Now go celebrate — you've earned every bit of it!",
        "To my favorite graduate,\n\nCongratulations! Watching you survive deadlines and still keep your sense of humor was honestly inspiring.\n\nHere's to the next chapter and many more adventures together. Love ya!",
        "You did it, superstar! ♥\n\nNo more exams, no more all-nighters — just a whole new chapter waiting for you.\n\nI'm so happy I get to cheer you on. Happy Graduation!",
      ],
      my: [
        "ဘွဲ့နှင်းသဘင် မင်္ဂလာပါ ဘွဲ့ရလူငယ်ရေ! ♥\n\nမင်း တကယ်လုပ်နိုင်ခဲ့တာပဲ! ညအိပ်ရာဝင်ချိန်တွေ၊ အဖွဲ့လုပ်ငန်းတွေ၊ ကော်ဖီသောက်ခဲ့တာတွေအားလုံး အောင်မြင်သွားပြီ။\n\nမင်းအတွက် အရမ်းဂုဏ်ယူနေတယ်။ အခု ပျော်ပျော်ရွှင်ရွှင် ကျင်းပလိုက်ပါ — အားလုံး မင်းနဲ့ ထိုက်တန်တယ်!",
        "ငါ့ရဲ့ အချစ်ဆုံး ဘွဲ့ရလူငယ်ဆီ၊\n\nဂုဏ်ယူပါတယ်! သတ်မှတ်ရက်တွေကို ဖြတ်ကျော်ပြီး ရယ်စရာစိတ်ဓာတ်ကို မပျောက်စေခဲ့တာကို ကြည့်ရတာ တကယ်ကို စေ့ဆော်မှုရှိတယ်။\n\nနောက်ထပ် အခန်းသစ်နဲ့ ငါတို့အတူ စွန့်စားခန်းတွေအများကြီးအတွက် — ချစ်တယ်နော်!",
        "မင်း အောင်မြင်သွားပြီ ကြယ်ပွင့်ရေ! ♥\n\nစာမေးပွဲတွေ မရှိတော့ဘူး၊ ညလုံးပေါက် စာကျက်စရာတွေလည်း မရှိတော့ဘူး — မင်းအတွက် အခန်းသစ်တစ်ခုပဲ စောင့်နေတော့တယ်။\n\nမင်းကို အားပေးခွင့်ရတာနဲ့ ငါ အရမ်းပျော်တယ်။ ဘွဲ့နှင်းသဘင် မင်္ဂလာပါ!",
      ],
    },
  },
  friendship: {
    romantic: {
      en: [
        "Happy Friendship Day! ♥\n\nSome friendships fade with time, but ours only seems to get stronger. Thank you for being someone I can always count on.\n\nI'm so grateful for every laugh, every talk, and every memory we've made.",
        "To a friend who feels like family,\n\nI don't say it often enough, but your kindness and loyalty mean the world to me. You've been there through the good days and the hard ones.\n\nHere's to many more years of our friendship.",
        "Dear friend,\n\nToday is a lovely excuse to tell you something I already know: you're one of the best people in my life.\n\nThank you for being you. Happy Friendship Day! ♥",
      ],
      my: [
        "သူငယ်ချင်းများနေ့ မင်္ဂလာပါ! ♥\n\nတချို့သူငယ်ချင်းတွေက အချိန်နဲ့အတူ ပျောက်ကွယ်သွားတတ်ပေမယ့် ငါတို့ရဲ့ ချစ်ခြင်းကတော့ ပိုရင်းနှီးလာတာပဲ။ အမြဲအားကိုးရတဲ့ သူဖြစ်ပေးတဲ့အတွက် ကျေးဇူးတင်တယ်။\n\nငါတို့ အတူရယ်ခဲ့တဲ့အချိန်တိုင်း၊ စကားလက်ဆုံကျခဲ့တဲ့အချိန်တိုင်း၊ အမှတ်တရတိုင်းအတွက် ကျေးဇူးတင်တယ်။",
        "မိသားစုလိုချစ်ခင်ရတဲ့ သူငယ်ချင်းဆီ၊\n\nမကြာခဏတော့ မပြောဖြစ်ပေမယ့် မင်းရဲ့ ကြင်နာမှုနဲ့ သစ္စာရှိမှုက ငါ့အတွက် အရာအားလုံးပဲ။ ကောင်းတဲ့နေ့တွေရော ခက်ခဲတဲ့နေ့တွေမှာပါ မင်း ငါ့ဘေးမှာ ရှိခဲ့တယ်။\n\nငါတို့ရဲ့ သူငယ်ချင်းစိတ်ဓာတ် နောက်ထပ် နှစ်တွေအများကြီး တည်မြဲပါစေ။",
        "ချစ်ရတဲ့ သူငယ်ချင်းရေ၊\n\nဒီနေ့လေးက ငါ သိပြီးသားအကြောင်းတစ်ခုကို ပြောဖို့ ချိုမြိန်တဲ့ အကြောင်းပြချက်လေးပဲ: မင်းက ငါ့ဘဝရဲ့ အကောင်းဆုံးလူတွေထဲက တစ်ယောက်ပါ။\n\nမင်းက မင်းဖြစ်နေတဲ့အတွက် ကျေးဇူးတင်တယ်။ သူငယ်ချင်းများနေ့ မင်္ဂလာပါ! ♥",
      ],
    },
    bestie: {
      en: [
        "Happy Friendship Day, partner in crime! ♥\n\nWe've survived so much together — questionable decisions, inside jokes, and way too many snacks. I wouldn't trade our friendship for anything.\n\nHere's to many more years of chaos and laughs. Love ya!",
        "To my ride-or-die,\n\nYou're my 2 a.m. call, my emergency contact, and the person who makes every boring day hilarious.\n\nThanks for always having my back. Happy Friendship Day! ♥",
        "Hey bestie!\n\nNo special reason needed to celebrate a friendship like ours — but today is a great excuse anyway.\n\nThank you for the laughs, the pep talks, and for being you. Here's to us! ♥",
      ],
      my: [
        "သူငယ်ချင်းများနေ့ မင်္ဂလာပါ အဖော်တော်! ♥\n\nငါတို့ အတူတူ အများကြီး ဖြတ်ကျော်ခဲ့ကြပြီ — ရယ်စရာဆုံးဖြတ်ချက်တွေ၊ အတွင်းရေး ဟာသတွေ၊ အစားအသောက်တွေ အလွန်အကျွံစားခဲ့တာတွေ။ ငါတို့ရဲ့ သူငယ်ချင်းစိတ်ကို ဘာအတွက်မှ လဲလို့မရပါဘူး။\n\nနောက်ထပ် ရယ်စရာတွေ၊ ကစားပွဲတွေ နှစ်တွေအများကြီး အတူတူ ရှိကြရအောင်။ ချစ်တယ်နော်!",
        "ငါ့ရဲ့ အဖော်တော်ဆီ၊\n\nမင်းက ညသန်းခေါင် ဖုန်းဆက်ရမယ့်သူ၊ ဒုက္ခရောက်ရင် အရင်လှမ်းခေါ်ရမယ့်သူ၊ ပျင်းစရာ နေ့တွေကို ရယ်စရာဖြစ်စေတဲ့ လူပဲ။\n\nအမြဲတမ်း ငါ့ဘေးမှာ ရှိပေးတဲ့အတွက် ကျေးဇူးတင်တယ်။ သူငယ်ချင်းများနေ့ မင်္ဂလာပါ! ♥",
        "ဟေ့ သူငယ်ချင်းရေ!\n\nငါတို့လို သူငယ်ချင်းစိတ်ကို ဂုဏ်ပြုဖို့ အထူးအကြောင်းပြချက် မလိုပေမယ့် ဒီနေ့လေးက ကောင်းတဲ့ အကြောင်းပြချက်တစ်ခုပဲ။\n\nရယ်မောမှုတွေ၊ အားပေးစကားတွေနဲ့ မင်း မင်းဖြစ်နေတဲ့အတွက် ကျေးဇူးတင်တယ်။ ငါတို့အတွက်! ♥",
      ],
    },
  },
  "just-because": {
    romantic: {
      en: [
        "Just because ♥\n\nNo special day, no reason — I just wanted to tell you that I'm thinking of you and that I'm so glad you're in my life.\n\nI hope this little surprise makes you smile today.",
        "For no reason at all,\n\nI was thinking about how much you mean to me and decided you deserved a little something. Thank you for being you.\n\nConsider this a small reminder that you are loved.",
        "A little note, just because ♥\n\nYou don't need a holiday for someone to celebrate you. Today I just wanted to say that your smile makes my world brighter.\n\nHave a lovely day — you deserve it.",
      ],
      my: [
        "အကြောင်းမလိုဘဲ ♥\n\nအထူးနေ့လည်း မဟုတ်ဘူး၊ အကြောင်းပြချက်လည်း မရှိဘူး — မင်းကို ငါ သတိရနေတယ်ဆိုတာနဲ့ မင်း ငါ့ဘဝထဲမှာ ရှိနေတဲ့အတွက် အရမ်းပျော်တယ်ဆိုတာ ပြောချင်ရုံပါပဲ။\n\nဒီအံ့အားသင့်စရာလေးက ဒီနေ့ မင်းကို ပြုံးစေနိုင်ပါစေ။",
        "ဘာအကြောင်းပြချက်မှ မရှိဘဲ၊\n\nမင်းက ငါ့အတွက် ဘယ်လောက်အရေးပါလဲဆိုတာ တွေးမိပြီး မင်းအတွက် လက်ဆောင်လေးတစ်ခု ပေးသင့်တယ်လို့ ခံစားရလို့ပါ။ မင်းက မင်းဖြစ်နေတဲ့အတွက် ကျေးဇူးတင်တယ်။\n\nဒါလေးက မင်းကို ချစ်တယ်ဆိုတဲ့ သတိရစရာလေးပဲ။",
        "စာတိုလေး၊ အကြောင်းမလိုဘဲ ♥\n\nမင်းကို ဂုဏ်ပြုဖို့ နေ့ထူးနေ့မြတ် မလိုပါဘူး။ ဒီနေ့ ငါ ပြောချင်တာက မင်းရဲ့အပြုံးက ငါ့ကမ္ဘာကို ပိုလင်းလက်စေတယ်ဆိုတာပဲ။\n\nမင်းရဲ့ဒီနေ့လေး လှပနွေးထွေးပါစေ — မင်းနဲ့ ထိုက်တန်တယ်။",
      ],
    },
    bestie: {
      en: [
        "Just because! ♥\n\nNo occasion, no reason — I just wanted to send a little surprise your way and remind you that you're amazing.\n\nHope this makes you smile today!",
        "Hey bestie,\n\nI was thinking about our last laugh and realized I never said thank you for always being such a great friend.\n\nSo here's a little something, just because. Love ya!",
        "No special day needed ♥\n\nYou make ordinary days better just by being around. Consider this a tiny high-five from me to you.\n\nGo treat yourself today — you deserve it!",
      ],
      my: [
        "အကြောင်းမလိုဘဲ! ♥\n\nအထိမ်းအမှတ်နေ့လည်း မဟုတ်ဘူး၊ အကြောင်းပြချက်လည်း မရှိဘူး — မင်းဆီ အံ့အားသင့်စရာလေးတစ်ခု ပို့ပြီး မင်းက အံ့မခန်းလူတစ်ယောက်ဆိုတာ သတိရစေချင်ရုံပါပဲ။\n\nဒါလေးက ဒီနေ့ မင်းကို ပြုံးစေနိုင်ပါစေ!",
        "ဟေ့ သူငယ်ချင်းရေ၊\n\nငါတို့ရဲ့ နောက်ဆုံးရယ်ခဲ့တာကို ပြန်တွေးမိပြီး မင်းက ငါ့အတွက် အမြဲတမ်း အရမ်းကောင်းတဲ့ သူငယ်ချင်းဖြစ်နေတာကို ကျေးဇူးတင်တယ်လို့ မပြောဖြစ်ခဲ့ဘူးဆိုတာ သတိရမိတယ်။\n\nဒါကြောင့် ဒီလေးက အကြောင်းမလိုဘဲ ပေးလိုက်တာပါ။ ချစ်တယ်နော်!",
        "အထူးနေ့တစ်နေ့ မလိုပါဘူး ♥\n\nမင်းရှိနေတာနဲ့တင် သာမန်နေ့တွေက ပိုကောင်းလာတယ်။ ဒါလေးက ငါ မင်းကို ပေးလိုက်တဲ့ အသေးစား အားပေးစကားလေးပဲ။\n\nဒီနေ့ ကိုယ့်ကိုယ်ကိုယ် အနားပေးလိုက်ပါ — မင်းနဲ့ ထိုက်တန်တယ်!",
      ],
    },
  },
};

export const ANNIVERSARY_DEFAULT_MESSAGES =
  OCCASION_DEFAULT_MESSAGES.anniversary;
