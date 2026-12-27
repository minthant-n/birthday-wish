import { OCCASION_COPY, OCCASION_DEFAULT_MESSAGES } from "./occasions";
import type { Locale, Occasion, VibeId } from "./types";

export interface VibeCopy {
  introTitle: string;
  introSubtitle: string;
  introFrom: string;
  envelopeWord: string;
  openButton: string;
  openingButton: string;
  openAria: string;
  memoriesUnit: string;
  memoriesComplete: string;
  letterWord: string;
  friendsProgress: string;
  almostThere: string;
  tapToOpen: string;
  tapHint: string;
  readLetter: string;
  continueReading: string;
  seeFriendsWishes: string;
  oneMoreThing: string;
  somethingSpecial: string;
  photoAlt: string;
  photoLabels: string[];
  friendsHeading: string;
  wishesCount: string;
  tapForNextWish: string;
  nextWish: string;
  continueToSurprise: string;
  friendsFooter: string;
  lastWish: string;
  back: string;
  next: string;
  replay: string;
  closingTitle: string;
  closingLines: string[];
  backToWish: string;
  songTitle: string;
  songSubtitle: string;
  sentimentalLines: string[];
  backToWishes: string;
  metaDescription: string;
}

export interface VibeColors {
  cream: string;
  blush: string;
  rose: string;
  gold: string;
  mutedRose: string;
  /** Soft bottom gradient tint (was #faf0e6). */
  pageGradientEnd: string;
  confetti: string[];
  particles: string[];
  flower: {
    /** 6 petal colors. */
    petals: string[];
    petalStroke: string;
    stem: string;
    leaf: string;
    centerOuter: string;
    centerInner: string;
    stamen: string;
    stamenTip: string;
  };
}

export interface Vibe {
  id: VibeId;
  name: Record<Locale, string>;
  tagline: Record<Locale, string>;
  colors: VibeColors;
  copy: Record<Locale, VibeCopy>;
  /** 3 starter messages per locale. */
  defaultMessages: Record<Locale, string[]>;
}

export const VIBE_IDS = ["romantic", "bestie"] as const;

/** Romantic English copy — identical to the original site (T1 baseline). */
export const ROMANTIC_EN_COPY: VibeCopy = {
  introTitle: "A Letter",
  introSubtitle: "For you ♥",
  introFrom: "from {name}",
  envelopeWord: "For you",
  openButton: "Click here...",
  openingButton: "Opening...",
  openAria: "Open letter",
  memoriesUnit: "memories",
  memoriesComplete: "Memories complete ♥",
  letterWord: "Letter",
  friendsProgress: "Friends' wishes ♥",
  almostThere: "Almost there...",
  tapToOpen: "Tap to open",
  tapHint: "♥",
  readLetter: "Read the letter ♥",
  continueReading: "Continue reading →",
  seeFriendsWishes: "See friends' wishes ♥",
  oneMoreThing: "One more thing ♥",
  somethingSpecial: "Something Special...",
  photoAlt: "Memory {n}",
  photoLabels: ["our memory", "sweet moments", "nostalgic"],
  friendsHeading: "Friends' Wishes for You",
  wishesCount: "{shown} / {total} wishes ♥",
  tapForNextWish: "Tap for the next wish ✿",
  nextWish: "Next wish ({shown}/{total}) →",
  continueToSurprise: "Continue to surprise →",
  friendsFooter: "So many people love you ♥",
  lastWish: "Last Wish ♥",
  back: "← Back",
  next: "Next →",
  replay: "Replay ♥",
  closingTitle: "Happy Birthday, {name} ♥",
  closingLines: [
    "Wishing you a day as lovely as you are.",
    "With all my love, today and always.",
  ],
  backToWish: "← Back to Wish",
  songTitle: "Memory of You",
  songSubtitle: "A special song for you ♥",
  sentimentalLines: [
    "Every time I hear this song,",
    "I miss you again and again ...",
    "This is last time I'm going to say this, you're always in my thoughts,",
    "Enjoy your special day! {name}!",
  ],
  backToWishes: "Go Back to Wishes",
  metaDescription: "A birthday letter made for you ♥",
};

export const ROMANTIC_MY_COPY: VibeCopy = {
  introTitle: "စာတစ်စောင်",
  introSubtitle: "မင်းအတွက်ပါ ♥",
  introFrom: "{name} ထံမှ",
  envelopeWord: "မင်းအတွက်",
  openButton: "ဒီနေရာကို နှိပ်ပါ...",
  openingButton: "ဖွင့်နေပါတယ်...",
  openAria: "စာကို ဖွင့်ပါ",
  memoriesUnit: "အမှတ်တရများ",
  memoriesComplete: "အမှတ်တရများ ပြည့်စုံပါပြီ ♥",
  letterWord: "စာ",
  friendsProgress: "သူငယ်ချင်းတွေရဲ့ ဆုတောင်း ♥",
  almostThere: "နီးပါပြီ...",
  tapToOpen: "ဖွင့်ဖို့ နှိပ်ပါ",
  tapHint: "♥",
  readLetter: "စာကို ဖတ်ပါ ♥",
  continueReading: "ဆက်ဖတ်ရန် →",
  seeFriendsWishes: "သူငယ်ချင်းတွေရဲ့ ဆုတောင်းကို ကြည့်ပါ ♥",
  oneMoreThing: "နောက်ထပ် တစ်ခု ရှိသေးတယ် ♥",
  somethingSpecial: "အထူးအဆန်း တစ်ခုခု...",
  photoAlt: "အမှတ်တရ {n}",
  photoLabels: ["ငါတို့ရဲ့ အမှတ်တရ", "ချိုမြိန်တဲ့ အချိန်လေးများ", "လွမ်းစရာ အမှတ်တရ"],
  friendsHeading: "မင်းအတွက် သူငယ်ချင်းတွေရဲ့ ဆုတောင်း",
  wishesCount: "{shown} / {total} ဆုတောင်း ♥",
  tapForNextWish: "နောက်ဆုတောင်းအတွက် နှိပ်ပါ ✿",
  nextWish: "နောက်ဆုတောင်း ({shown}/{total}) →",
  continueToSurprise: "အံ့အားသင့်စရာကို ဆက်ကြည့်ရန် →",
  friendsFooter: "မင်းကို ချစ်ခင်နေကြတဲ့ လူတွေ အများကြီးပါ ♥",
  lastWish: "နောက်ဆုံးဆုတောင်း ♥",
  back: "← နောက်သို့",
  next: "ရှေ့သို့ →",
  replay: "အစကနေ ထပ်ကြည့်ရန် ♥",
  closingTitle: "မွေးနေ့ မင်္ဂလာပါ {name} ♥",
  closingLines: [
    "မင်းလို လှပတဲ့ နေ့လေးဖြစ်ပါစေ။",
    "ဒီနေ့နဲ့ နောက်နေ့တိုင်းမှာ မင်းကို ချစ်နေမယ်။",
  ],
  backToWish: "← မူလဆုတောင်းသို့ ပြန်သွားရန်",
  songTitle: "မင်းရဲ့ အမှတ်တရ",
  songSubtitle: "မင်းအတွက် အထူးသီချင်းလေး ♥",
  sentimentalLines: [
    "ဒီသီချင်းကို ကြားတိုင်း၊",
    "မင်းကို ထပ်ခါထပ်ခါ လွမ်းမိပါတယ် ...",
    "ဒါက နောက်ဆုံးအကြိမ် ပြောမှာပါ၊ မင်းက အမြဲတမ်း ငါ့အတွေးထဲမှာပါ၊",
    "မင်းရဲ့ အထူးနေ့လေးကို ပျော်ပျော်ရွှင်ရွှင် ဖြတ်သန်းပါ {name}!",
  ],
  backToWishes: "ဆုတောင်းများဆီ ပြန်သွားရန်",
  metaDescription: "မင်းအတွက် ဖန်တီးထားတဲ့ မွေးနေ့စာတစ်စောင် ♥",
};

export const BESTIE_EN_COPY: VibeCopy = {
  introTitle: "A Little Surprise",
  introSubtitle: "Just for you, bestie ♥",
  introFrom: "from {name}",
  envelopeWord: "For you!",
  openButton: "Tap here...",
  openingButton: "Opening...",
  openAria: "Open your surprise",
  memoriesUnit: "memories",
  memoriesComplete: "Memories unlocked ♥",
  letterWord: "Letter",
  friendsProgress: "Squad wishes ♥",
  almostThere: "Almost there...",
  tapToOpen: "Tap to open",
  tapHint: "♥",
  readLetter: "Read my note ♥",
  continueReading: "Keep reading →",
  seeFriendsWishes: "See squad wishes ♥",
  oneMoreThing: "Wait, one more thing ♥",
  somethingSpecial: "Something Fun...",
  photoAlt: "Memory {n}",
  photoLabels: ["partner in crime", "good times", "chaos & laughs"],
  friendsHeading: "Wishes from Your Squad",
  wishesCount: "{shown} / {total} wishes ♥",
  tapForNextWish: "Tap for the next wish ✿",
  nextWish: "Next wish ({shown}/{total}) →",
  continueToSurprise: "Continue to the fun →",
  friendsFooter: "Your squad loves you ♥",
  lastWish: "Last Wish ♥",
  back: "← Back",
  next: "Next →",
  replay: "Replay ♥",
  closingTitle: "Happy Birthday, {name}! ♥",
  closingLines: [
    "Have the best day ever — you deserve all the cake and confetti.",
    "Love ya, always!",
  ],
  backToWish: "← Back to Wish",
  songTitle: "Our Vibe Song",
  songSubtitle: "A little anthem for you ♥",
  sentimentalLines: [
    "Every time this song plays,",
    "I laugh all over again about our chaos ...",
    "Here's to more adventures, more inside jokes, and more us —",
    "Have the best day ever, {name}!",
  ],
  backToWishes: "Go Back to Wishes",
  metaDescription: "A birthday surprise made for you ♥",
};

export const BESTIE_MY_COPY: VibeCopy = {
  introTitle: "အံ့အားသင့်စရာလေး",
  introSubtitle: "မင်းအတွက်ပဲ သူငယ်ချင်းရေ ♥",
  introFrom: "{name} ထံမှ",
  envelopeWord: "မင်းအတွက်!",
  openButton: "ဒီမှာ နှိပ်လိုက်...",
  openingButton: "ဖွင့်နေတယ်...",
  openAria: "မင်းရဲ့ အံ့အားသင့်စရာကို ဖွင့်ပါ",
  memoriesUnit: "အမှတ်တရများ",
  memoriesComplete: "အမှတ်တရတွေ ပြည့်သွားပြီ ♥",
  letterWord: "စာ",
  friendsProgress: "အုပ်စုရဲ့ ဆုတောင်း ♥",
  almostThere: "နီးပါပြီ...",
  tapToOpen: "ဖွင့်ဖို့ နှိပ်လိုက်",
  tapHint: "♥",
  readLetter: "ငါ့စာလေးကို ဖတ်ပါ ♥",
  continueReading: "ဆက်ဖတ်ရန် →",
  seeFriendsWishes: "အုပ်စုရဲ့ ဆုတောင်းတွေကို ကြည့်ပါ ♥",
  oneMoreThing: "ခဏ၊ နောက်ထပ် တစ်ခု ရှိသေးတယ် ♥",
  somethingSpecial: "ပျော်စရာလေး တစ်ခုခု...",
  photoAlt: "အမှတ်တရ {n}",
  photoLabels: ["လက်တွဲဖော်တော်", "ပျော်စရာ အချိန်တွေ", "ရယ်မောစရာများ"],
  friendsHeading: "မင်းရဲ့ အုပ်စုက ဆုတောင်းတွေ",
  wishesCount: "{shown} / {total} ဆုတောင်း ♥",
  tapForNextWish: "နောက်ဆုတောင်းအတွက် နှိပ်ပါ ✿",
  nextWish: "နောက်ဆုတောင်း ({shown}/{total}) →",
  continueToSurprise: "ပျော်စရာတွေဆီ ဆက်သွားရန် →",
  friendsFooter: "မင်းရဲ့ အုပ်စုက မင်းကို ချစ်တယ် ♥",
  lastWish: "နောက်ဆုံးဆုတောင်း ♥",
  back: "← နောက်သို့",
  next: "ရှေ့သို့ →",
  replay: "အစကနေ ထပ်ကြည့်ရန် ♥",
  closingTitle: "မွေးနေ့ မင်္ဂလာပါ {name}! ♥",
  closingLines: [
    "အကောင်းဆုံးနေ့လေး ဖြစ်ပါစေ — ကိတ်မုန့်နဲ့ ကွန်ဖက်တီ အားလုံး မင်းနဲ့ ထိုက်တန်တယ်။",
    "အမြဲတမ်း ချစ်တယ်နော်!",
  ],
  backToWish: "← မူလဆုတောင်းသို့ ပြန်သွားရန်",
  songTitle: "ငါတို့ရဲ့ သီချင်း",
  songSubtitle: "မင်းအတွက် သီချင်းလေး ♥",
  sentimentalLines: [
    "ဒီသီချင်းကို ကြားတိုင်း၊",
    "ငါတို့ရဲ့ ရယ်စရာ အဖြစ်အပျက်တွေကို သတိရပြီး ရယ်မိပါတယ် ...",
    "နောက်ထပ် စွန့်စားခန်းတွေ၊ နောက်ထပ် ရယ်စရာတွေ၊ ငါတို့အတွက် အကောင်းဆုံးနေ့တွေ ရောက်လာပါစေ —",
    "မင်းရဲ့ မွေးနေ့ကို အကောင်းဆုံး ပျော်ပျော်ရွှင်ရွှင် ဖြတ်သန်းပါ {name}!",
  ],
  backToWishes: "ဆုတောင်းများဆီ ပြန်သွားရန်",
  metaDescription: "မင်းအတွက် ဖန်တီးထားတဲ့ မွေးနေ့ အံ့အားသင့်စရာလေး ♥",
};

type NonBirthdayOccasion = Exclude<Occasion, "birthday">;

const OCCASION_VIBE_COPY = Object.fromEntries(
  (Object.keys(OCCASION_COPY) as NonBirthdayOccasion[]).map((occasion) => [
    occasion,
    {
      romantic: {
        en: { ...ROMANTIC_EN_COPY, ...OCCASION_COPY[occasion].romantic.en },
        my: { ...ROMANTIC_MY_COPY, ...OCCASION_COPY[occasion].romantic.my },
      },
      bestie: {
        en: { ...BESTIE_EN_COPY, ...OCCASION_COPY[occasion].bestie.en },
        my: { ...BESTIE_MY_COPY, ...OCCASION_COPY[occasion].bestie.my },
      },
    },
  ]),
) as Record<NonBirthdayOccasion, Record<VibeId, Record<Locale, VibeCopy>>>;

export const ROMANTIC_COLORS: VibeColors = {
  cream: "#fdf6ee",
  blush: "#e8a4b8",
  rose: "#8b4a5a",
  gold: "#c9a96e",
  mutedRose: "#d4a0b0",
  pageGradientEnd: "#faf0e6",
  confetti: ["#e8a4b8", "#c9a96e", "#8b4a5a", "#d4a0b0", "#fdf6ee"],
  particles: ["#e8a4b8", "#d4a0b0", "#c9a96e", "#fdf6ee", "#ecc5d0"],
  flower: {
    petals: ["#fff0f3", "#ffe4e9", "#ffd6e0", "#ffcad4", "#ffc0cb", "#ffe4e9"],
    petalStroke: "#f8bbd0",
    stem: "#4a704f",
    leaf: "#5d8a66",
    centerOuter: "#f4c38c",
    centerInner: "#c9a96e",
    stamen: "#e8c97a",
    stamenTip: "#d4a040",
  },
};

export const BESTIE_COLORS: VibeColors = {
  cream: "#fff8ee",
  blush: "#ff9f8a",
  rose: "#a1465f",
  gold: "#f2b84b",
  mutedRose: "#f6b9a6",
  pageGradientEnd: "#fff1dc",
  confetti: ["#ff9f8a", "#f2b84b", "#a1465f", "#f6b9a6", "#fff8ee"],
  particles: ["#ff9f8a", "#f6b9a6", "#f2b84b", "#fff8ee", "#ffd59e"],
  flower: {
    petals: ["#fff7d6", "#ffefb3", "#ffe58f", "#ffd9a0", "#ffc98a", "#ffe9a8"],
    petalStroke: "#f2b84b",
    stem: "#4a704f",
    leaf: "#5d8a66",
    centerOuter: "#ffb86b",
    centerInner: "#f2b84b",
    stamen: "#ffcf70",
    stamenTip: "#e2962e",
  },
};

export const ROMANTIC_DEFAULT_MESSAGES: Record<Locale, string[]> = {
  en: [
    "Happy Birthday, my love! ✨\n\nToday is all about you — your smile, your laugh, and every little thing that makes you who you are.\n\nI hope this year brings you everything your heart has been quietly wishing for. I love you.",
    "To the one who makes ordinary days feel like a celebration,\n\nHappy Birthday! Thank you for your patience, your warmth, and the way you always know how to make me feel at home.\n\nMay this year be as beautiful and bright as you are.",
    "Another year of you — and I'm so lucky I get to celebrate it with you.\n\nMay your day be filled with your favorite people, your favorite food, and a thousand reasons to smile.\n\nHappy Birthday, my heart. ♥",
  ],
  my: [
    "ပျော်ရွှင်ဖွယ် မွေးနေ့ပါ ချစ်သူရေ! ✨\n\nဒီနေ့က မင်းအတွက်ပဲ — မင်းရဲ့ အပြုံး၊ မင်းရဲ့ ရယ်သံ၊ မင်းကို မင်းဖြစ်စေတဲ့ အရာအားလုံးအတွက်။\n\nဒီနှစ်မှာ မင်း တိတ်တဆိတ် ဆုတောင်းခဲ့တဲ့ အရာအားလုံး ပြည့်စုံပါစေ။ မင်းကို ချစ်တယ်။",
    "သာမန်နေ့တွေကို ပွဲတစ်ပွဲလို ဖြစ်စေတဲ့ မင်းအတွက်၊\n\nမွေးနေ့ မင်္ဂလာပါ! မင်းရဲ့ စိတ်ရှည်မှု၊ နွေးထွေးမှုနဲ့ ငါ့ကို အိမ်လို ခံစားရစေတဲ့ မင်းရဲ့ နည်းလမ်းတွေအတွက် ကျေးဇူးတင်တယ်။\n\nဒီနှစ်က မင်းလို လှပြီး လင်းလက်တဲ့ နှစ်တစ်နှစ် ဖြစ်ပါစေ။",
    "မင်းရဲ့ နောက်ထပ် တစ်နှစ် — ဒီနေ့ကို မင်းနဲ့အတူ ကျင်းပခွင့်ရတာ ငါ့အတွက် ကံကောင်းခြင်းပါပဲ။\n\nမင်းရဲ့ ချစ်သူတွေ၊ မင်းရဲ့ အကြိုက်ဆုံး အစားအစာတွေနဲ့ ပြုံးစရာ အကြောင်းတွေ အများကြီးနဲ့ မင်းရဲ့ ဒီနေ့လေး ပြည့်စုံပါစေ။\n\nမွေးနေ့ မင်္ဂလာပါ၊ ငါ့နှလုံးသား ♥",
  ],
};

export const BESTIE_DEFAULT_MESSAGES: Record<Locale, string[]> = {
  en: [
    "Happy Birthday, partner in crime! 🎉\n\nAnother year older, another year of questionable decisions and unbeatable memories.\n\nLet's make this one the best one yet — cake first, plans later. Love ya!",
    "Where do I even start, bestie?\n\nYou're my 2 a.m. call, my emergency contact for chaos, and the person who makes every boring day hilarious.\n\nHave the happiest birthday — you deserve all the cake and confetti in the world. 🎂",
    "It's your day, superstar! ✨\n\nThank you for the laughs, the gossip, the pep talks, and for always having my back no matter what.\n\nHere's to more adventures, more inside jokes, and more us. Happy Birthday! ♥",
  ],
  my: [
    "မွေးနေ့ မင်္ဂလာပါ အဖော်တော်! 🎉\n\nနောက်ထပ် တစ်နှစ် ကြီးလာပြီ၊ ရယ်စရာတွေ၊ မေ့လို့မရတဲ့ အမှတ်တရတွေ နောက်ထပ် တစ်နှစ် ထပ်တိုးလာပြီ။\n\nဒီနှစ်ကို အကောင်းဆုံးနှစ် ဖြစ်အောင် လုပ်ကြရအောင် — ကိတ်မုန့် အရင်စား၊ စီမံကိန်းတွေ နောက်မှ စဉ်းစားမယ်။ ချစ်တယ်နော်!",
    "ဘယ်ကနေ စရမလဲ သူငယ်ချင်းရေ?\n\nမင်းက ညသန်းခေါင် ဖုန်းဆက်ရမယ့်သူ၊ ဒုက္ခရောက်ရင် အရင်လှမ်းခေါ်ရမယ့်သူ၊ ပျင်းစရာ နေ့တွေကို ရယ်စရာဖြစ်စေတဲ့ လူပဲ။\n\nမွေးနေ့ကို ပျော်ပျော်ရွှင်ရွှင် ဖြတ်သန်းပါ — ကိတ်မုန့်တွေ၊ ကွန်ဖက်တီတွေ အကုန် မင်းနဲ့ ထိုက်တန်တယ်။ 🎂",
    "ဒီနေ့က မင်းရဲ့နေ့ပဲ ကြယ်ပွင့်ရေ! ✨\n\nရယ်မောမှုတွေ၊ အတင်းအဖျင်းတွေ၊ အားပေးစကားတွေနဲ့ ဘယ်အချိန်မဆို ငါ့ဘေးမှာ ရှိပေးတဲ့အတွက် ကျေးဇူးတင်တယ်။\n\nနောက်ထပ် စွန့်စားခန်းတွေ၊ နောက်ထပ် အတွင်းရေး ဟာသတွေ၊ ငါတို့အတွက် နောက်ထပ် အမှတ်တရတွေ ရောက်လာပါစေ။ မွေးနေ့ မင်္ဂလာပါ! ♥",
  ],
};

export const VIBES: Record<VibeId, Vibe> = {
  romantic: {
    id: "romantic",
    name: { en: "Romantic", my: "ရိုမန်တစ်" },
    tagline: {
      en: "A love letter that blooms like a lily",
      my: "နှင်းပန်းလို ပွင့်လန်းတဲ့ အချစ်စာ",
    },
    colors: ROMANTIC_COLORS,
    copy: { en: ROMANTIC_EN_COPY, my: ROMANTIC_MY_COPY },
    defaultMessages: ROMANTIC_DEFAULT_MESSAGES,
  },
  bestie: {
    id: "bestie",
    name: { en: "Bestie", my: "သူငယ်ချင်း" },
    tagline: {
      en: "Confetti, laughs and your favorite people",
      my: "ကွန်ဖက်တီ၊ ရယ်သံတွေနဲ့ မင်းရဲ့ လူရင်းတွေ",
    },
    colors: BESTIE_COLORS,
    copy: { en: BESTIE_EN_COPY, my: BESTIE_MY_COPY },
    defaultMessages: BESTIE_DEFAULT_MESSAGES,
  },
};

export function getVibe(id: VibeId): Vibe {
  return VIBES[id] ?? VIBES.romantic;
}

/** Copy for a vibe in the wish language; falls back to English if missing. */
export function getVibeCopy(
  vibe: VibeId,
  locale: Locale,
  occasion: Occasion = "birthday",
): VibeCopy {
  const config = VIBES[vibe] ?? VIBES.romantic;
  const copies =
    occasion === "birthday"
      ? config.copy
      : OCCASION_VIBE_COPY[occasion]?.[config.id] ?? config.copy;
  return copies[locale] ?? copies.en;
}

/** Starter messages for a vibe, language and occasion (defaults to birthday). */
export function getStarterMessages(
  vibe: VibeId,
  locale: Locale,
  occasion: Occasion = "birthday",
): string[] {
  const config = VIBES[vibe] ?? VIBES.romantic;
  const messages =
    occasion === "birthday"
      ? undefined
      : OCCASION_DEFAULT_MESSAGES[occasion]?.[config.id];
  const resolved = messages ?? config.defaultMessages;
  return resolved[locale] ?? resolved.en;
}
