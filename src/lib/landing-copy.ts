import type { Locale } from "./types";

export interface LandingStep {
  title: string;
  body: string;
}

export interface LandingNote {
  title: string;
  body: string;
}

export interface LandingFaq {
  question: string;
  answer: string;
}

/** All visible strings on the studio landing page. */
export interface LandingCopy {
  appName: string;
  nav: {
    createCta: string;
    createCtaCompact: string;
    myWishes: string;
    languageLabel: string;
    languageEnglish: string;
    languageBurmese: string;
  };
  hero: {
    eyebrow: string;
    headlineLead: string;
    headlineAccent: string;
    subcopy: string;
    primaryCta: string;
    boothCta: string;
    liveExampleCta: string;
    footnote: string;
    visualAlt: string;
    visualTag: string;
  };
  how: {
    eyebrow: string;
    heading: string;
    subcopy: string;
    steps: LandingStep[];
  };
  vibes: {
    eyebrow: string;
    heading: string;
    subcopy: string;
    starterLabel: string;
    swatchesLabel: string;
    cardLinkLabel: string;
    cardAffordance: string;
  };
  trust: {
    heading: string;
    notes: LandingNote[];
  };
  faq: {
    eyebrow: string;
    heading: string;
    items: LandingFaq[];
  };
  finalCta: {
    heading: string;
    body: string;
    button: string;
  };
  footer: {
    madeWith: string;
    tagline: string;
  };
}

const EN_LANDING_COPY: LandingCopy = {
  appName: "WishBooth",
  nav: {
    createCta: "Create a wish",
    createCtaCompact: "Create a wish",
    myWishes: "My wishes",
    languageLabel: "Studio language",
    languageEnglish: "EN",
    languageBurmese: "မြန်မာ",
  },
  hero: {
    eyebrow: "A little studio for big feelings",
    headlineLead: "Make a birthday wish",
    headlineAccent: "they'll never forget",
    subcopy:
      "Photos, a heartfelt letter, a song and a blooming surprise — wrapped in one private link you can send on Messenger in about a minute.",
    primaryCta: "Create a wish",
    boothCta: "Make a photo strip",
    liveExampleCta: "See live example",
    footnote: "No account needed · Free · Made for phones",
    visualAlt:
      "Coral Happy Birthday lettering above a cream envelope, a lily and keepsake photos",
    visualTag: "for you ♥",
  },
  how: {
    eyebrow: "How it works",
    heading: "Three little steps to a big surprise",
    subcopy:
      "No design skills, no downloads, no sign-up. Just your favourite moments and a few words from the heart.",
    steps: [
      {
        title: "Add photos & a message",
        body: "Pick 2 to 6 photos and write a letter, or start from a ready-made note and make it yours.",
      },
      {
        title: "Pick a vibe & a song",
        body: "Choose Romantic or Bestie, English or Burmese, and add a built-in tune — or keep it quiet.",
      },
      {
        title: "Share the link",
        body: "Get an unlisted link for them and a secret link for edits. Send it over and watch them open it on their phone.",
      },
    ],
  },
  vibes: {
    eyebrow: "Two ways to say it",
    heading: "Pick the feeling that fits them",
    subcopy:
      "Every wish is a gentle, animated journey — the colours, flower and words simply match the mood you choose.",
    starterLabel: "A starter note",
    swatchesLabel: "Vibe palette",
    cardLinkLabel: "Open the wizard with {vibe} preselected",
    cardAffordance: "Start with {vibe} →",
  },
  trust: {
    heading: "Made for sharing, not for showing off",
    notes: [
      {
        title: "No signup",
        body: "Open the studio and start right away. Nothing to install, no account to remember.",
      },
      {
        title: "Just for them",
        body: "Your wish lives at a random, unlisted link. Only people you send it to can open it — it is never listed or searchable.",
      },
      {
        title: "Completely free",
        body: "Everything you need for a lovely birthday surprise is free, with no hidden extras.",
      },
    ],
  },
  faq: {
    eyebrow: "Good to know",
    heading: "A few quick answers",
    items: [
      {
        question: "What is WishBooth?",
        answer:
          "A small birthday wish studio. You put together a personal animated page with photos, a letter, an optional short clip and a song, then share one link with the person celebrating.",
      },
      {
        question: "Is it free?",
        answer: "Yes — making and sharing a wish is free. No account, no payment, no watermark.",
      },
      {
        question: "Who can see my wish?",
        answer:
          "Only people with the link. Wish pages are unlisted and set not to be indexed by search engines, so they will not appear in searches or a public gallery.",
      },
      {
        question: "Can I edit or delete it later?",
        answer:
          "Yes. When you publish, you get a secret manage link. Save it somewhere safe — it lets you change the message, photos or song, or delete the wish for good.",
      },
    ],
  },
  finalCta: {
    heading: "Someone's birthday is coming up ♥",
    body: "Give them something that opens like a letter and stays in their heart.",
    button: "Start your wish",
  },
  footer: {
    madeWith: "Made with ♥ — WishBooth",
    tagline: "Little wishes, big smiles.",
  },
};

const MY_LANDING_COPY: LandingCopy = {
  appName: "WishBooth",
  nav: {
    createCta: "မွေးနေ့ ဆန္ဒ ဖန်တီးရန်",
    createCtaCompact: "ဖန်တီးရန်",
    myWishes: "ငါ့ဆုတောင်းစာများ",
    languageLabel: "စတူဒီယို ဘာသာစကား",
    languageEnglish: "EN",
    languageBurmese: "မြန်မာ",
  },
  hero: {
    eyebrow: "ချစ်စရာ အချိန်လေးတွေအတွက် သေးငယ်တဲ့ စတူဒီယို",
    headlineLead: "မွေးနေ့ ဆန္ဒလေး ဖန်တီးပါ",
    headlineAccent: "တစ်သက်တာ မမေ့နိုင်အောင်",
    subcopy:
      "ဓာတ်ပုံလေးတွေ၊ ရင်ထဲက စာလေး၊ သီချင်းလေးနဲ့ ပွင့်လန်းလာတဲ့ အံ့အားသင့်စရာတွေကို Messenger ကနေ တစ်မိနစ်လောက်နဲ့ ပို့လို့ရတဲ့ သီးသန့် လင့်ခ်တစ်ခုအဖြစ် စီစဉ်ပေးပါတယ်။",
    primaryCta: "မွေးနေ့ ဆန္ဒ ဖန်တီးရန်",
    boothCta: "ဓာတ်ပုံတွဲ ဖန်တီးရန်",
    liveExampleCta: "လက်တွေ့ နမူနာ ကြည့်ပါ",
    footnote: "အကောင့်ဖွဲ့စရာ မလို · အခမဲ့ · ဖုန်းမှာ လှပလှပ ကြည့်ရပါတယ်",
    visualAlt:
      "ခရမ်းရောင် Happy Birthday စာလုံး၊ ခရင်မ်ရောင် စာအိတ်၊ နှင်းပန်းနဲ့ အမှတ်တရ ဓာတ်ပုံလေးတွေ",
    visualTag: "မင်းအတွက် ♥",
  },
  how: {
    eyebrow: "ဘယ်လို လုပ်ရမလဲ",
    heading: "အဆင့်သုံးဆင့်လေးနဲ့ အံ့အားသင့်စရာကြီးတစ်ခု",
    subcopy:
      "ဒီဇိုင်းတတ်စရာ မလို၊ အက်ပ်ထည့်စရာ မလို၊ အကောင့်လည်း မလိုပါဘူး။ မင်းရဲ့ အမှတ်တရလေးတွေနဲ့ ရင်ထဲက စကားလေးပဲ လိုပါတယ်။",
    steps: [
      {
        title: "ဓာတ်ပုံနဲ့ စာလေး ထည့်ပါ",
        body: "ဓာတ်ပုံ ၂ ပုံကနေ ၆ ပုံ ရွေးပြီး စာလေး ရေးပါ — ဒါမှမဟုတ် အဆင်သင့် စာစမ်းလေးကနေ စပြီး မင်းစိတ်ကြိုက် ပြင်လို့ရပါတယ်။",
      },
      {
        title: "အပျော်အမျိုးအစားနဲ့ သီချင်း ရွေးပါ",
        body: "ရိုမန်တစ် ဒါမှမဟုတ် သူငယ်ချင်း၊ မြန်မာ ဒါမှမဟုတ် အင်္ဂလိပ် ရွေးပြီး ရှိပြီးသား သီချင်းလေး ထည့်ပါ၊ ဒါမှမဟုတ် တိတ်တိတ်လေး ထားလို့လည်း ရပါတယ်။",
      },
      {
        title: "လင့်ခ်လေး ပို့လိုက်ပါ",
        body: "သူအတွက် သီးသန့် လင့်ခ်တစ်ခုနဲ့ ပြင်ဆင်ဖို့ လျှို့ဝှက်လင့်ခ်တစ်ခု ရပါမယ်။ ဆန္ဒလင့်ခ်လေး ပို့လိုက်ရင် သူ့ဖုန်းထဲမှာ ဖွင့်ကြည့်ရပါလိမ့်မယ်။",
      },
    ],
  },
  vibes: {
    eyebrow: "ခံစားချက် နှစ်မျိုး",
    heading: "သူနဲ့ အသင့်တော်ဆုံးကို ရွေးလိုက်ပါ",
    subcopy:
      "ဆန္ဒတိုင်းက ညင်သာပြီး ရွေ့လျားတဲ့ အတွေ့အကြုံလေးပါ။ အရောင်၊ ပန်းပွင့်နဲ့ စကားလုံးတွေက မင်းရွေးတဲ့ ခံစားချက်နဲ့ ကိုက်ညီသွားပါတယ်။",
    starterLabel: "စာစမ်းလေး",
    swatchesLabel: "အရောင်စုံလေးတွေ",
    cardLinkLabel: "{vibe} ကို ကြိုတင်ရွေးထားပြီး ဆန္ဒဖန်တီးတဲ့ စတင်မျက်နှာပြင်ကို ဖွင့်ပါ",
    cardAffordance: "{vibe} နဲ့ စတင်ပါ →",
  },
  trust: {
    heading: "မျှဝေဖို့သာ၊ ပြသဖို့ မဟုတ်ပါ",
    notes: [
      {
        title: "အကောင့် မလိုပါ",
        body: "စတူဒီယိုကို ဖွင့်ပြီး ချက်ချင်း စလို့ရပါတယ်။ ထည့်သွင်းစရာ၊ မှတ်သားစရာ အကောင့် မရှိပါဘူး။",
      },
      {
        title: "သူတစ်ယောက်တည်းအတွက်",
        body: "မင်းရဲ့ ဆန္ဒက သီးသန့် လင့်ခ်တစ်ခုမှာ ရှိပါတယ်။ လင့်ခ်ပို့ထားတဲ့သူတွေပဲ ဖွင့်ကြည့်နိုင်ပါတယ်။ အများပြည်သူ့ စာရင်းမှာ မပါ၊ ရှာဖွေရလည်း မတွေ့ပါဘူး။",
      },
      {
        title: "အခမဲ့ပါ",
        body: "လှပတဲ့ မွေးနေ့ အံ့အားသင့်စရာအတွက် လိုအပ်တာ အားလုံး အခမဲ့ပါ။ နောက်ထပ် အခကြေးငွေ မရှိပါဘူး။",
      },
    ],
  },
  faq: {
    eyebrow: "သိထားသင့်တာလေးတွေ",
    heading: "အမေးများတဲ့ မေးခွန်းလေးတွေ",
    items: [
      {
        question: "WishBooth ဆိုတာ ဘာလဲ?",
        answer:
          "မွေးနေ့ အံ့အားသင့်စရာ စတူဒီယိုလေးပါ။ ဓာတ်ပုံ၊ စာလေး၊ အတိုလေး ဗီဒီယိုနဲ့ သီချင်းလေး ထည့်ပြီး ကိုယ်တိုင်ရေး ရွေ့လျားတဲ့ စာမျက်နှာလေး ဖန်တီးကာ မွေးနေ့ဂုဏ်ပြုခံရသူကို လင့်ခ်တစ်ခု ပို့ပေးလို့ရပါတယ်။",
      },
      {
        question: "အခမဲ့လား?",
        answer:
          "ဟုတ်ပါတယ် — ဖန်တီးတာရယ်၊ မျှဝေတာရယ် အခမဲ့ပါ။ အကောင့်ဖွဲ့စရာ၊ ငွေပေးစရာ မလိုပါဘူး။",
      },
      {
        question: "ဘယ်သူတွေ မြင်နိုင်မလဲ?",
        answer:
          "လင့်ခ်ရထားသူတွေပဲ မြင်နိုင်ပါတယ်။ ဆန္ဒစာမျက်နှာတွေကို သီးသန့်ထားပြီး အင်တာနက် ရှာဖွေရေးစနစ်တွေမှာ အညွှန်းမတင်အောင် သတ်မှတ်ထားတာမို့ ရှာဖွေရာမှာရော အများပြည်သူ့ ပြခန်းမှာပါ မပေါ်ပါဘူး။",
      },
      {
        question: "နောက်မှ ပြင်လို့ ဒါမှမဟုတ် ဖျက်လို့ရမလား?",
        answer:
          "ရပါတယ်။ ထုတ်ဝေပြီးတာနဲ့ လျှို့ဝှက် စီမံခန့်ခွဲမယ့် လင့်ခ်တစ်ခု ရပါမယ်။ လုံခြုံတဲ့ နေရာမှာ သိမ်းထားပါ — စာသား၊ ဓာတ်ပုံ၊ သီချင်းတွေ ပြင်ဖို့ ဒါမှမဟုတ် ဆန္ဒကို အပြီးတိုင် ဖျက်ဖို့ ဒီလင့်ခ်နဲ့ လုပ်နိုင်ပါတယ်။",
      },
    ],
  },
  finalCta: {
    heading: "မွေးနေ့တစ်ခု မကြာခင် ရောက်လာတော့မယ် ♥",
    body: "စာအိတ်ဖွင့်ရသလို ဖွင့်ရပြီး နှလုံးထဲမှာ ကြာရှည်ကျန်နေတဲ့ လက်ဆောင်လေး ပေးလိုက်ပါ။",
    button: "စလိုက်ပါ",
  },
  footer: {
    madeWith: "ချစ်ခြင်းနဲ့ ဖန်တီးထားပါတယ် ♥ — WishBooth",
    tagline: "ဆန္ဒလေးတွေ၊ အပြုံးကြီးတွေ။",
  },
};

export const LANDING_COPY: Record<Locale, LandingCopy> = {
  en: EN_LANDING_COPY,
  my: MY_LANDING_COPY,
};
