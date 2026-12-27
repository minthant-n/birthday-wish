import type { PhotoExperienceChoice } from "./create-query";
import type { Locale, Occasion, VibeId } from "./types";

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

export interface LandingOccasion {
  id: Occasion;
  title: string;
  subtitle: string;
  action: string;
  featured?: boolean;
}

export interface LandingExperience {
  id: PhotoExperienceChoice;
  title: string;
  /** Desktop card copy. */
  description: string;
  cta: string;
  /** Shorter copy shown in the compact mobile card. */
  descriptionCompact: string;
  ctaCompact: string;
}

/** Decorative English lettering drawn inside the illustration frames. */
export interface LandingDecor {
  heroWish: string;
  heroForYou: string;
  memories: string;
  boothAlways: string;
  boothTicket: string;
  boothVintage: string;
  sweetMoments: string;
  littleMoments: string;
  happyDay: string;
}

/** All visible strings on the studio landing page. */
export interface LandingCopy {
  appName: string;
  nav: {
    createCta: string;
    createCtaCompact: string;
    photoBooth: string;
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
  };
  occasions: {
    eyebrow: string;
    heading: string;
    subcopy: string;
    items: LandingOccasion[];
  };
  how: {
    eyebrow: string;
    heading: string;
    subcopy: string;
    steps: LandingStep[];
  };
  experiences: {
    eyebrow: string;
    heading: string;
    subcopy: string;
    pill: string;
    pillCompact: string;
    note: string;
    boothCta: string;
    items: LandingExperience[];
  };
  vibes: {
    eyebrow: string;
    heading: string;
    subcopy: string;
    starterLabel: string;
    swatchesLabel: string;
    cardLinkLabel: string;
    cardAffordance: string;
    starterNotes: Record<VibeId, string>;
    notes: Record<VibeId, { full: string; compact: string }>;
  };
  trust: {
    heading: string;
    notes: LandingNote[];
  };
  faq: {
    eyebrow: string;
    heading: string;
    subcopy: string;
    helperNote: string;
    items: LandingFaq[];
  };
  finalCta: {
    nudge: string;
    heading: string;
    body: string;
    button: string;
    microcopy: string;
  };
  footer: {
    madeWith: string;
    madeWithShort: string;
    links: {
      createWish: string;
      photoBooth: string;
      myWishes: string;
      liveExample: string;
    };
    tagline: string;
  };
  decor: LandingDecor;
}

const DECOR: LandingDecor = {
  heroWish: "make a wish",
  heroForYou: "for you ♥",
  memories: "our memories",
  boothAlways: "us, always",
  boothTicket: "ADMIT 3",
  boothVintage: "VINTAGE",
  sweetMoments: "sweet moments",
  littleMoments: "our little moments ♥",
  happyDay: "happy day ♥",
};

const EN_LANDING_COPY: LandingCopy = {
  appName: "WishBooth",
  nav: {
    createCta: "Create a wish",
    createCtaCompact: "Create a wish",
    photoBooth: "Photo booth",
    myWishes: "My wishes",
    languageLabel: "Studio language",
    languageEnglish: "EN",
    languageBurmese: "မြန်မာ",
  },
  hero: {
    eyebrow: "A little studio for big feelings",
    headlineLead: "Make a wish",
    headlineAccent: "they'll never forget",
    subcopy:
      "Photos, a heartfelt letter, a song and a blooming surprise — wrapped in one private link you can send on Messenger in about a minute.",
    primaryCta: "Create a wish",
    boothCta: "Make a photo strip",
    liveExampleCta: "See live example",
    footnote: "No account needed · Free · Made for phones",
    visualAlt:
      "Coral Happy Birthday lettering above a cream envelope, a lily and keepsake photos",
  },
  occasions: {
    eyebrow: "For every kind of happy",
    heading: "Six occasions. One lovely surprise.",
    subcopy:
      "Birthdays are just the beginning. Pick the moment — we'll help you set the scene with words, flowers and a song.",
    items: [
      {
        id: "birthday",
        title: "Birthday",
        subtitle: "Cake, candles & wishes",
        action: "Start with Birthday",
        featured: true,
      },
      {
        id: "anniversary",
        title: "Anniversary",
        subtitle: "For every year together",
        action: "Start with this",
      },
      {
        id: "valentine",
        title: "Valentine's Day",
        subtitle: "Love notes & petals",
        action: "Start with this",
      },
      {
        id: "graduation",
        title: "Graduation",
        subtitle: "Caps off, dreams on",
        action: "Start with this",
      },
      {
        id: "friendship",
        title: "Friendship",
        subtitle: "For your ride-or-die",
        action: "Start with this",
      },
      {
        id: "just-because",
        title: "Just Because",
        subtitle: "No reason needed",
        action: "Start with this",
      },
    ],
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
        body: "Get an unlisted link for them and a secret link for edits. Send it over and let them open the surprise.",
      },
    ],
  },
  experiences: {
    eyebrow: "More than a slideshow",
    heading: "Choose how your photos come alive",
    subcopy:
      "Add exactly three photos and pick a photo experience — a waterfall of memories, a vintage booth strip, a Polaroid camera roll or a scrapbook page.",
    pill: "Unlocks when you add exactly 3 photos",
    pillCompact: "Unlocks with exactly 3 photos",
    note: "Just want the strip on its own? The photo booth works without a wish, too.",
    boothCta: "Open the photo booth",
    items: [
      {
        id: "waterfall",
        title: "Original waterfall",
        description: "Your memories reveal one by one, like a gentle cascade.",
        descriptionCompact: "Memories reveal one by one, like a gentle cascade.",
        cta: "Try the waterfall",
        ctaCompact: "Try it",
      },
      {
        id: "vintage",
        title: "Vintage photo booth",
        description:
          "Three moments pressed into one nostalgic keepsake strip.",
        descriptionCompact: "Three moments pressed into a nostalgic strip.",
        cta: "Try the photo booth",
        ctaCompact: "Try it",
      },
      {
        id: "polaroid",
        title: "Polaroid camera",
        description:
          "Instant-film frames with handwritten captions, ready to share.",
        descriptionCompact: "Instant-film frames with handwritten captions.",
        cta: "Try the Polaroid camera",
        ctaCompact: "Try it",
      },
      {
        id: "scrapbook",
        title: "Scrapbook",
        description:
          "Taped, tilted snapshots on warm paper — straight from a diary.",
        descriptionCompact: "Taped, tilted snapshots on warm diary paper.",
        cta: "Try the scrapbook",
        ctaCompact: "Try it",
      },
    ],
  },
  vibes: {
    eyebrow: "Two ways to say it",
    heading: "Pick the feeling that fits them",
    subcopy:
      "Every wish is a gentle, animated journey — the colours, flower and words simply match the mood you choose.",
    starterLabel: "A STARTER NOTE",
    swatchesLabel: "Vibe palette",
    cardLinkLabel: "Open the wizard with {vibe} preselected",
    cardAffordance: "Start with {vibe}",
    starterNotes: {
      romantic:
        "“Happy Birthday, my love! Today is all about you — your smile, your laugh, and every little thing that makes you who you are.”",
      bestie:
        "“Happy Birthday, partner in crime! Another year older, another year of questionable decisions and unbeatable memories.”",
    },
    notes: {
      romantic: { full: "Lily bloom · soft rose petals", compact: "Lily bloom" },
      bestie: { full: "Confetti bloom · golden glow", compact: "Golden glow" },
    },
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
        body: "Your wish lives at a random, unlisted link. Only people you send it to can open it — never listed or searchable.",
      },
      {
        title: "Completely free",
        body: "Everything you need for a lovely surprise is free, with no hidden extras or watermarks.",
      },
    ],
  },
  faq: {
    eyebrow: "Good to know",
    heading: "A few quick answers",
    subcopy: "No signup, no gallery, no surprises — except the one you're making.",
    helperNote:
      "You can preview your wish before publishing — nothing is shared until you tap Publish.",
    items: [
      {
        question: "What is WishBooth?",
        answer:
          "A small wish studio. Put together a personal animated page with photos, a letter, an optional short clip and a song, then share one link with the person celebrating.",
      },
      {
        question: "Is it free?",
        answer:
          "Yes — making and sharing a wish is free. No account, no payment, no watermark.",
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
    nudge: "A little nudge",
    heading: "Someone's birthday is coming up ♥",
    body: "Give them something that opens like a letter and stays in their heart.",
    button: "Start your wish",
    microcopy: "Free · No account · About a minute",
  },
  footer: {
    madeWith: "Made with ♥ — WishBooth",
    madeWithShort: "Made with ♥",
    links: {
      createWish: "Create a wish",
      photoBooth: "Photo booth",
      myWishes: "My wishes",
      liveExample: "See live example",
    },
    tagline: "Little wishes, big smiles.",
  },
  decor: DECOR,
};

const MY_LANDING_COPY: LandingCopy = {
  appName: "WishBooth",
  nav: {
    createCta: "မွေးနေ့ ဆန္ဒ ဖန်တီးရန်",
    createCtaCompact: "ဖန်တီးရန်",
    photoBooth: "ဓာတ်ပုံတွဲ",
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
    footnote: "အကောင့်မလို · အခမဲ့ · ဖုန်းအတွက်",
    visualAlt:
      "ခရမ်းရောင် Happy Birthday စာလုံး၊ ခရင်မ်ရောင် စာအိတ်၊ နှင်းပန်းနဲ့ အမှတ်တရ ဓာတ်ပုံလေးတွေ",
  },
  occasions: {
    eyebrow: "အခါအားလုံးအတွက်",
    heading: "အထိမ်းအမှတ်နေ့ ခြောက်မျိုး၊ ဆုတောင်းစာ တစ်ခုတည်း",
    subcopy:
      "မွေးနေ့တစ်ခုတည်း မဟုတ်ပါဘူး။ နှစ်ပတ်လည်နေ့၊ ချစ်သူများနေ့၊ ဘွဲ့နှင်းသဘင်၊ ခင်မင်ရင်းနှီးမှုနဲ့ အကြောင်းမလိုဘဲ ဆုတောင်းစာတွေအထိ — မင်းတို့ရဲ့ အထူးနေ့လေးကို ရွေးလိုက်ပါ။",
    items: [
      {
        id: "birthday",
        title: "မွေးနေ့",
        subtitle: "ကိတ်မုန့်နဲ့ ဖယောင်းတိုင်",
        action: "မွေးနေ့နဲ့ စတင်ပါ",
        featured: true,
      },
      {
        id: "anniversary",
        title: "နှစ်ပတ်လည်နေ့",
        subtitle: "အတူရှိခဲ့တဲ့ နှစ်တွေ",
        action: "ဒီအခါလေးနဲ့ စတင်ပါ",
      },
      {
        id: "valentine",
        title: "ချစ်သူများနေ့",
        subtitle: "အချစ်စာနဲ့ ပန်းလေးတွေ",
        action: "ဒီအခါလေးနဲ့ စတင်ပါ",
      },
      {
        id: "graduation",
        title: "ဘွဲ့နှင်းသဘင်",
        subtitle: "ဘွဲ့ရပြီး ဂုဏ်ယူဖို့",
        action: "ဒီအခါလေးနဲ့ စတင်ပါ",
      },
      {
        id: "friendship",
        title: "ခင်မင်ရင်းနှီးမှု",
        subtitle: "အဖော်တော်အတွက် ဆန္ဒ",
        action: "ဒီအခါလေးနဲ့ စတင်ပါ",
      },
      {
        id: "just-because",
        title: "အကြောင်းမလိုဘဲ",
        subtitle: "အကြောင်းမလိုဘဲ လက်ဆောင်",
        action: "ဒီအခါလေးနဲ့ စတင်ပါ",
      },
    ],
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
  experiences: {
    eyebrow: "ဓာတ်ပုံတွေကို အသက်ဝင်စေပါ",
    heading: "ဓာတ်ပုံလေးတွေ ပြောပြမယ့် ပုံစံလေးတွေ",
    subcopy:
      "ဓာတ်ပုံ ၃ ပုံ တိတိကျကျ ရွေးပြီး မူရင်း ဓာတ်ပုံများ၊ ခေတ်ဟောင်း ဓာတ်ပုံခန်း၊ ပိုလာရွိုက် ကင်မရာ ဒါမှမဟုတ် မှတ်စုစာအုပ်ထဲက တစ်ခုကို ရွေးလိုက်ပါ။",
    pill: "ဓာတ်ပုံ ၃ ပုံ တိတိကျကျ လိုအပ်ပါတယ်",
    pillCompact: "ဓာတ်ပုံ ၃ ပုံ တိတိကျကျ လိုအပ်ပါတယ်",
    note: "ပုံတွဲလေးတစ်ခုတည်း လိုချင်လား? ဆုတောင်းစာမပါဘဲလည်း ဖန်တီးလို့ရပါတယ်။",
    boothCta: "ဓာတ်ပုံတွဲ ဖန်တီးရန်",
    items: [
      {
        id: "waterfall",
        title: "မူရင်း\nဓာတ်ပုံများ",
        description: "အမှတ်တရလေးတွေ တစ်ပုံချင်း ပွင့်လာမယ်",
        descriptionCompact: "အမှတ်တရလေးတွေ တစ်ပုံချင်း ပွင့်လာမယ်",
        cta: "စမ်းကြည့်ရန်",
        ctaCompact: "စမ်းကြည့်ရန်",
      },
      {
        id: "vintage",
        title: "ခေတ်ဟောင်း\nဓာတ်ပုံခန်း",
        description: "ဓာတ်ပုံ ၃ ပုံနဲ့ ခေတ်ဟောင်း ပုံတွဲလေး",
        descriptionCompact: "ဓာတ်ပုံ ၃ ပုံနဲ့ ခေတ်ဟောင်း ပုံတွဲလေး",
        cta: "စမ်းကြည့်ရန်",
        ctaCompact: "စမ်းကြည့်ရန်",
      },
      {
        id: "polaroid",
        title: "ပိုလာရွိုက်\nကင်မရာ",
        description: "လက်ဆွဲပုံရိုက်စက်လို ပုံလေးတွေ",
        descriptionCompact: "လက်ဆွဲပုံရိုက်စက်လို ပုံလေးတွေ",
        cta: "စမ်းကြည့်ရန်",
        ctaCompact: "စမ်းကြည့်ရန်",
      },
      {
        id: "scrapbook",
        title: "မှတ်စုစာအုပ်",
        description: "တိပ်စေးလေးတွေနဲ့ အမှတ်တရ စာအုပ်",
        descriptionCompact: "တိပ်စေးလေးတွေနဲ့ အမှတ်တရ စာအုပ်",
        cta: "စမ်းကြည့်ရန်",
        ctaCompact: "စမ်းကြည့်ရန်",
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
    cardAffordance: "{vibe} နဲ့ စတင်ပါ",
    starterNotes: {
      romantic:
        "“ပျော်ရွှင်ဖွယ် မွေးနေ့ပါ ချစ်သူရေ! ဒီနေ့က မင်းအတွက်ပဲ — မင်းရဲ့ အပြုံး၊ မင်းရဲ့ ရယ်သံ၊ မင်းကို မင်းဖြစ်စေတဲ့ အရာအားလုံးအတွက်။”",
      bestie:
        "“မွေးနေ့ မင်္ဂလာပါ အဖော်တော်! နောက်ထပ် တစ်နှစ် ကြီးလာပြီ၊ ရယ်စရာတွေ၊ မေ့လို့မရတဲ့ အမှတ်တရတွေ နောက်ထပ် တစ်နှစ် ထပ်တိုးလာပြီ။”",
    },
    notes: {
      romantic: {
        full: "နှင်းပန်း နုနုလေး",
        compact: "နှင်းပန်း နုနုလေး",
      },
      bestie: {
        full: "ကွန်ဖက်တီ အရောင်",
        compact: "ကွန်ဖက်တီ အရောင်",
      },
    },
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
    subcopy:
      "အကောင့်မလို၊ ပြခန်းမလို — မင်းဖန်တီးနေတဲ့ အံ့အားသင့်စရာလေးကလွဲလို့ ဘာမှ မရှိပါဘူး။",
    helperNote:
      "ထုတ်ဝေခါနီး ဆုတောင်းစာကို အစမ်းကြည့်လို့ရပါတယ် — Publish နှိပ်မချင်း ဘယ်သူမှ မမြင်ရပါဘူး။",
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
    nudge: "ချစ်တဲ့သူအတွက်",
    heading: "မွေးနေ့တစ်ခု မကြာခင် ရောက်လာတော့မယ် ♥",
    body: "စာအိတ်ဖွင့်ရသလို ဖွင့်ရပြီး နှလုံးထဲမှာ ကြာရှည်ကျန်နေတဲ့ လက်ဆောင်လေး ပေးလိုက်ပါ။",
    button: "စလိုက်ပါ",
    microcopy: "အခမဲ့ · အကောင့်မလို · တစ်မိနစ်လောက်",
  },
  footer: {
    madeWith: "ချစ်ခြင်းနဲ့ ဖန်တီးထားပါတယ် ♥ — WishBooth",
    madeWithShort: "ချစ်ခြင်းနဲ့ ဖန်တီးထားပါတယ် ♥",
    links: {
      createWish: "ဆန္ဒဖန်တီးရန်",
      photoBooth: "ဓာတ်ပုံတဲ",
      myWishes: "ငါ့ဆုတောင်းစာများ",
      liveExample: "လက်တွေ့ နမူနာ",
    },
    tagline: "ဆန္ဒလေးတွေ၊ အပြုံးကြီးတွေ။",
  },
  decor: DECOR,
};

export const LANDING_COPY: Record<Locale, LandingCopy> = {
  en: EN_LANDING_COPY,
  my: MY_LANDING_COPY,
};
