import type { BoothExperience, Locale } from "../types";

export interface BoothCopy {
  title: string;
  subtitle: string;
  hint: string;
  counting: string;
  smile: string;
  busy: string;
  pullHint: string;
  pull: string;
  pullAria: string;
  ready: string;
  start: string;
  again: string;
  reset: string;
  stripLabel: string;
  loading: string;
  loadError: string;
  retry: string;
  download: string;
  downloadError: string;
  polaroidTitle: string;
  polaroidSubtitle: string;
  polaroidHint: string;
  polaroidShutter: string;
  polaroidDeveloping: string;
  polaroidDone: string;
  polaroidAgain: string;
  polaroidPhotoAlt: string;
  scrapbookTitle: string;
  scrapbookSubtitle: string;
  scrapbookCoverTitle: string;
  scrapbookHint: string;
  scrapbookOpen: string;
  scrapbookNext: string;
  scrapbookFinish: string;
  scrapbookDone: string;
  scrapbookAgain: string;
  scrapbookPage: string;
  scrapbookPhotoAlt: string;
}

const en: BoothCopy = {
  title: "Vintage photo booth",
  subtitle:
    "Step behind the curtain, smile for the countdown, then pull your printed strip.",
  hint: "Three photos · one keepsake strip",
  counting: "Look at the lens… {n}",
  smile: "Smile!",
  busy: "Hold still…",
  pullHint: "Tap the strip or pull it down",
  pull: "Pull out the strip",
  pullAria: "Pull out the photo strip",
  ready: "Your strip is ready",
  start: "Start the booth",
  again: "Take another strip",
  reset: "Reset",
  stripLabel: "Printed photo strip",
  loading: "Preparing your photo strip…",
  loadError: "Couldn't load your photos. Check your connection and try again.",
  retry: "Try again",
  download: "Save strip PNG",
  downloadError: "Couldn't save the strip. Please try again.",
  polaroidTitle: "Polaroid camera",
  polaroidSubtitle:
    "Take three instant photos. Each print slides out, then slowly comes to life.",
  polaroidHint: "Shots left: {n}",
  polaroidShutter: "Take photo {n}",
  polaroidDeveloping: "Developing photo {n}…",
  polaroidDone: "Your instant photos are ready",
  polaroidAgain: "Take another roll",
  polaroidPhotoAlt: "Instant photo {n}",
  scrapbookTitle: "Memory scrapbook",
  scrapbookSubtitle:
    "Open the album and turn each page to reveal a memory.",
  scrapbookCoverTitle: "Our memories ♥",
  scrapbookHint: "Three pages · one keepsake album",
  scrapbookOpen: "Open the scrapbook",
  scrapbookNext: "Turn the page",
  scrapbookFinish: "Finish scrapbook",
  scrapbookDone: "Your scrapbook is ready",
  scrapbookAgain: "Flip through it again",
  scrapbookPage: "Page {n} of 3",
  scrapbookPhotoAlt: "Scrapbook photo {n}",
};

const my: BoothCopy = {
  title: "ခေတ်ဟောင်း ဓာတ်ပုံခန်း",
  subtitle:
    "ကန့်လန့်ကာနောက်ကို ဝင်ပြီး ရေတွက်တာလေးကို ပြုံးပြပါ။ ပြီးရင် ပုံတွဲလေးကို ဆွဲထုတ်လိုက်ပါ။",
  hint: "ဓာတ်ပုံ ၃ ပုံ · အမှတ်တရ ပုံတွဲတစ်ခု",
  counting: "မှန်ဘီလူးကို ကြည့်ပါ… {n}",
  smile: "ပြုံးလိုက်ပါ!",
  busy: "မလှုပ်ဘဲ နေပါ…",
  pullHint: "ပုံတွဲကို နှိပ်ပါ သို့မဟုတ် အောက်ကို ဆွဲထုတ်ပါ",
  pull: "ပုံတွဲကို ဆွဲထုတ်မည်",
  pullAria: "ဓာတ်ပုံတွဲကို ဆွဲထုတ်ရန်",
  ready: "သင့်ပုံတွဲ အသင့်ဖြစ်ပါပြီ",
  start: "ဓာတ်ပုံခန်း စမည်",
  again: "နောက်တစ်ခု ထပ်ရိုက်မည်",
  reset: "ပြန်စရန်",
  stripLabel: "ရိုက်ထားသော ဓာတ်ပုံတွဲ",
  loading: "သင့်ဓာတ်ပုံတွဲကို ပြင်ဆင်နေပါတယ်…",
  loadError: "ဓာတ်ပုံတွေကို ဖွင့်မရပါဘူး။ အင်တာနက်ချိတ်ဆက်မှုကို စစ်ပြီး ထပ်ကြိုးစားပါ။",
  retry: "ထပ်ကြိုးစားပါ",
  download: "ပုံတွဲ PNG သိမ်းရန်",
  downloadError: "ပုံတွဲကို သိမ်းလို့မရပါ။ ထပ်ကြိုးစားပါ။",
  polaroidTitle: "ပိုလာရွိုက် ကင်မရာ",
  polaroidSubtitle:
    "ဓာတ်ပုံ ၃ ပုံ ရိုက်ပါ။ ပုံတစ်ပုံချင်းစီ ကင်မရာထဲက ထွက်လာပြီး တဖြည်းဖြည်း ပေါ်လာပါမယ်။",
  polaroidHint: "ကျန်ရှိ ဓာတ်ပုံ - {n} ပုံ",
  polaroidShutter: "ဓာတ်ပုံ {n} ရိုက်ပါ",
  polaroidDeveloping: "ဓာတ်ပုံ {n} ပေါ်ထွက်နေပါတယ်…",
  polaroidDone: "သင့် ပိုလာရွိုက် ဓာတ်ပုံတွေ အသင့်ဖြစ်ပါပြီ",
  polaroidAgain: "နောက်တစ်လှည့် ထပ်ရိုက်မည်",
  polaroidPhotoAlt: "ပိုလာရွိုက် ဓာတ်ပုံ {n}",
  scrapbookTitle: "အမှတ်တရ မှတ်စုစာအုပ်",
  scrapbookSubtitle:
    "အယ်လ်ဘမ်ကို ဖွင့်ပြီး စာမျက်နှာတွေကို လှန်ကြည့်ရင်း အမှတ်တရတွေကို ဖော်ပြပါ။",
  scrapbookCoverTitle: "ငါတို့ရဲ့ အမှတ်တရများ ♥",
  scrapbookHint: "စာမျက်နှာ ၃ ခု · အမှတ်တရ အယ်လ်ဘမ်တစ်ခု",
  scrapbookOpen: "မှတ်စုစာအုပ်ကို ဖွင့်မည်",
  scrapbookNext: "စာမျက်နှာ လှန်မည်",
  scrapbookFinish: "မှတ်စုစာအုပ် ပြီးဆုံးမည်",
  scrapbookDone: "သင့် အမှတ်တရ စာအုပ် အသင့်ဖြစ်ပါပြီ",
  scrapbookAgain: "အစကနေ ပြန်လှန်ကြည့်မည်",
  scrapbookPage: "စာမျက်နှာ {n} / 3",
  scrapbookPhotoAlt: "မှတ်စုစာအုပ် ဓာတ်ပုံ {n}",
};

export const BOOTH_COPY: Record<Locale, BoothCopy> = { en, my };

export function fillBoothCopy(
  template: string,
  value: string | number,
): string {
  return template.replace("{n}", String(value));
}

export function boothExperienceTitle(
  copy: BoothCopy,
  experience: BoothExperience = "vintage",
): string {
  if (experience === "polaroid") return copy.polaroidTitle;
  if (experience === "scrapbook") return copy.scrapbookTitle;
  return copy.title;
}
