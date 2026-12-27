import type { Locale } from "../types";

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
};

export const BOOTH_COPY: Record<Locale, BoothCopy> = { en, my };

export function fillBoothCopy(
  template: string,
  value: string | number,
): string {
  return template.replace("{n}", String(value));
}
