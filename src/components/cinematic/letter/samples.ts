/**
 * F001 prototype sample copy. Local-only data: no store, API or persistence.
 * The English and Burmese letters are original samples tuned to test
 * punctuation pauses, Myanmar shaping and long-text scrolling on mobile.
 */

export type LetterLocale = "en" | "my";

export type LetterBlockKind =
  | "salutation"
  | "body"
  | "closing"
  | "signature";

export interface LetterBlock {
  kind: LetterBlockKind;
  text: string;
}

export interface LetterSample {
  lang: LetterLocale;
  documentTitle: string;
  letterLabel: string;
  languageGroup: string;
  scrollHint: string;
  skip: string;
  replay: string;
  back?: string;
  next?: string;
  blocks: LetterBlock[];
}

export interface LanguageOption {
  code: LetterLocale;
  label: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: "en", label: "English" },
  { code: "my", label: "မြန်မာ" },
];

export const LETTER_SAMPLES: Record<LetterLocale, LetterSample> = {
  en: {
    lang: "en",
    documentTitle: "A birthday letter for Sofia",
    letterLabel: "Birthday letter for Sofia",
    languageGroup: "Letter language",
    scrollHint: "More below — scroll",
    skip: "Skip animation",
    replay: "Replay letter",
    blocks: [
      { kind: "salutation", text: "My dearest Sofia," },
      {
        kind: "body",
        text: "Happy birthday, my love. Another year of you — and I still get butterflies every single time you smile.",
      },
      {
        kind: "body",
        text: "Thank you for the quiet mornings, the loud laughs, and the way you make ordinary days feel like home. I hope this year brings you everything your heart has been quietly wishing for... and a little more.",
      },
      { kind: "closing", text: "With all my love, today and always," },
      { kind: "signature", text: "Alex" },
    ],
  },
  my: {
    lang: "my",
    documentTitle: "မြတ်နိုးအတွက် မွေးနေ့စာ",
    letterLabel: "မြတ်နိုးအတွက် မွေးနေ့စာ",
    languageGroup: "စာ၏ ဘာသာစကား",
    scrollHint: "ဆက်ဖတ်ရန် အောက်သို့ ရွှေ့ပါ",
    skip: "ကျော်ရန်",
    replay: "ထပ်ကြည့်ရန်",
    blocks: [
      { kind: "salutation", text: "ချစ်ရတဲ့ မြတ်နိုးရေ၊" },
      {
        kind: "body",
        text: "မွေးနေ့ မင်္ဂလာပါ ချစ်သူရေ။ ဒီနေ့လေးက မင်းအတွက်ပဲ — မင်းရဲ့ အပြုံး၊ မင်းရဲ့ ရယ်သံ၊ မင်းကို မင်းဖြစ်စေတဲ့ အရာအားလုံးအတွက်။",
      },
      {
        kind: "body",
        text: "မင်းရဲ့ စိတ်ရှည်မှု၊ နွေးထွေးမှုနဲ့ ငါ့ကို အိမ်လို ခံစားရစေတဲ့ မင်းရဲ့ နည်းလမ်းတွေအတွက် ကျေးဇူးတင်တယ်။ ဒီနှစ်မှာ မင်း တိတ်တဆိတ် ဆုတောင်းခဲ့တဲ့ အရာအားလုံး ပြည့်စုံပါစေ... မင်းကို နေ့တိုင်း ချစ်နေမယ်။",
      },
      { kind: "closing", text: "အမြဲတမ်း ချစ်တဲ့၊" },
      { kind: "signature", text: "အဲလက်စ်" },
    ],
  },
};
