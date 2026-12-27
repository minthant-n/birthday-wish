import type { Locale } from "./types";

/** All visible strings on the My wishes dashboard. */
export interface MyWishesCopy {
  title: string;
  subtitle: string;
  privacyNote: string;
  loading: string;
  emptyTitle: string;
  emptyBody: string;
  createCta: string;
  storageUnavailableTitle: string;
  storageUnavailableBody: string;
  storageInvalidTitle: string;
  storageInvalidBody: string;
  openWish: string;
  openWishAria: string;
  copyLink: string;
  copyLinkAria: string;
  copied: string;
  copiedNotice: string;
  copyError: string;
  share: string;
  shareAria: string;
  shareTitle: string;
  from: string;
  createdOn: string;
  publicLinkLabel: string;
  edit: string;
  editAria: string;
  delete: string;
  deleteAria: string;
  deleting: string;
  confirmDelete: string;
  deleteWarning: string;
  deleteError: string;
  deletedNotice: string;
  goneTitle: string;
  goneBody: string;
  removeFromList: string;
  removedNotice: string;
  loadErrorTitle: string;
  loadErrorBody: string;
  retry: string;
}

const EN_MY_WISHES: MyWishesCopy = {
  title: "My wishes",
  subtitle:
    "The wishes you created in this browser. No account needed — they stay only on this device.",
  privacyNote:
    "Only this browser can show this list. Clearing browser data removes it, so keep your private manage link safe.",
  loading: "Loading your wishes...",
  emptyTitle: "No wishes on this device yet",
  emptyBody:
    "Wishes you create in this browser will show up here so you can reopen or share them later.",
  createCta: "Create a wish",
  storageUnavailableTitle: "Saved wishes are unavailable",
  storageUnavailableBody:
    "This browser is blocking local storage, so saved wishes cannot be shown here. You can still create a new wish.",
  storageInvalidTitle: "Saved wishes could not be read",
  storageInvalidBody:
    "The saved list on this device looks damaged, so it cannot be shown here.",
  openWish: "Open wish",
  openWishAria: "Open wish for {name}",
  copyLink: "Copy link",
  copyLinkAria: "Copy public link for {name}",
  copied: "Copied!",
  copiedNotice: "Copied the public link for {name}.",
  copyError: "Couldn't copy the link. Press and hold the link text to copy it.",
  share: "Share",
  shareAria: "Share public link for {name}",
  shareTitle: "A wish for {name} ♥",
  from: "From {name}",
  createdOn: "Created {date}",
  publicLinkLabel: "Public link",
  edit: "Edit",
  editAria: "Edit wish for {name}",
  delete: "Delete",
  deleteAria: "Delete wish for {name}",
  deleting: "Deleting...",
  confirmDelete: "Delete the wish for {name}?",
  deleteWarning: "The shared link and QR code will stop working. This cannot be undone.",
  deleteError: "Couldn't delete this wish. Check your connection and try again.",
  deletedNotice: "Deleted the wish for {name}.",
  goneTitle: "This wish is no longer available",
  goneBody:
    "It may have already been deleted. Remove it from this list to tidy up.",
  removeFromList: "Remove from list",
  removedNotice: "Removed from this list.",
  loadErrorTitle: "Couldn't load this wish",
  loadErrorBody:
    "Check your connection and try again. You can still open its private manage page.",
  retry: "Try again",
};

const MY_MY_WISHES: MyWishesCopy = {
  title: "ငါ့ဆုတောင်းစာများ",
  subtitle:
    "ဒီဘရောက်ဇာမှာ မင်းဖန်တီးထားတဲ့ ဆုတောင်းစာတွေပါ။ အကောင့်မလိုပါဘူး — ဒီစက်ပေါ်မှာပဲ သိမ်းထားပါတယ်။",
  privacyNote:
    "ဒီဘရောက်ဇာကနေပဲ ဒီစာရင်းကို မြင်နိုင်ပါတယ်။ ဘရောက်ဇာဒေတာ ရှင်းလိုက်ရင် စာရင်းလည်း ပျောက်သွားနိုင်တာမို့ လျှို့ဝှက် စီမံခန့်ခွဲမှု လင့်ခ်ကို သေချာသိမ်းထားပါ။",
  loading: "ဆုတောင်းစာတွေ ဖွင့်နေပါတယ်...",
  emptyTitle: "ဒီစက်ပေါ်မှာ ဆုတောင်းစာ မရှိသေးပါဘူး",
  emptyBody:
    "ဒီဘရောက်ဇာမှာ ဖန်တီးတဲ့ ဆုတောင်းစာတွေက ဒီမှာ ပေါ်လာမှာမို့ နောက်မှ ပြန်ဖွင့်တာ၊ မျှဝေတာ လုပ်နိုင်ပါတယ်။",
  createCta: "ဆုတောင်းစာ ဖန်တီးပါ",
  storageUnavailableTitle: "သိမ်းထားတဲ့ ဆုတောင်းစာတွေ မရနိုင်ပါဘူး",
  storageUnavailableBody:
    "ဒီဘရောက်ဇာက ဒေတာသိမ်းဆည်းမှုကို ပိတ်ထားတာမို့ သိမ်းထားတဲ့ ဆုတောင်းစာတွေကို ဒီမှာ မပြသနိုင်ပါဘူး။ ဆုတောင်းစာအသစ်တော့ ဆက်ဖန်တီးနိုင်ပါတယ်။",
  storageInvalidTitle: "သိမ်းထားတဲ့ ဆုတောင်းစာတွေကို ဖတ်လို့မရပါဘူး",
  storageInvalidBody:
    "ဒီစက်ပေါ်က သိမ်းထားတဲ့ စာရင်းက ပျက်နေတာမို့ ဒီမှာ မပြသနိုင်ပါဘူး။",
  openWish: "ဆုတောင်းစာ ဖွင့်ပါ",
  openWishAria: "{name} အတွက် ဆုတောင်းစာကို ဖွင့်ပါ",
  copyLink: "လင့်ခ် ကူးယူပါ",
  copyLinkAria: "{name} အတွက် အများမြင်နိုင်သော လင့်ခ်ကို ကူးယူပါ",
  copied: "ကူးယူပြီးပါပြီ!",
  copiedNotice: "{name} အတွက် အများမြင်နိုင်သော လင့်ခ်ကို ကူးယူပြီးပါပြီ။",
  copyError:
    "လင့်ခ်ကို ကူးယူလို့မရပါဘူး။ လင့်ခ်စာသားကို ဖိနှိပ်ထားပြီး ကူးယူနိုင်ပါတယ်။",
  share: "မျှဝေပါ",
  shareAria: "{name} အတွက် အများမြင်နိုင်သော လင့်ခ်ကို မျှဝေပါ",
  shareTitle: "{name} အတွက် ဆုတောင်းစာ ♥",
  from: "{name} ထံမှ",
  createdOn: "ဖန်တီးသည့်ရက် {date}",
  publicLinkLabel: "အများမြင်နိုင်သော လင့်ခ်",
  edit: "ပြင်ဆင်ရန်",
  editAria: "{name} အတွက် ဆုတောင်းစာကို ပြင်ဆင်ပါ",
  delete: "ဖျက်ပါ",
  deleteAria: "{name} အတွက် ဆုတောင်းစာကို ဖျက်ပါ",
  deleting: "ဖျက်နေပါတယ်...",
  confirmDelete: "{name} အတွက် ဆုတောင်းစာကို ဖျက်မှာလား။",
  deleteWarning:
    "မျှဝေထားတဲ့ လင့်ခ်နဲ့ QR ကုဒ်ကို သုံးလို့ရတော့မှာ မဟုတ်ပါဘူး။ ဖျက်ပြီးရင် ပြန်လည်ရယူလို့ မရတော့ပါဘူး။",
  deleteError:
    "ဒီဆုတောင်းစာကို ဖျက်လို့မရပါဘူး။ အင်တာနက်ချိတ်ဆက်မှုကို စစ်ပြီး ထပ်ကြိုးစားကြည့်ပါ။",
  deletedNotice: "{name} အတွက် ဆုတောင်းစာကို ဖျက်ပြီးပါပြီ။",
  goneTitle: "ဒီဆုတောင်းစာကို မရနိုင်တော့ပါဘူး",
  goneBody:
    "အရင်က ဖျက်လိုက်ပြီးသားလည်း ဖြစ်နိုင်ပါတယ်။ စာရင်းကို ရှင်းဖို့ ဒါကို ဖယ်ရှားလိုက်ပါ။",
  removeFromList: "စာရင်းကနေ ဖယ်ရှားပါ",
  removedNotice: "စာရင်းကနေ ဖယ်ရှားပြီးပါပြီ။",
  loadErrorTitle: "ဒီဆုတောင်းစာကို ဖွင့်လို့မရပါဘူး",
  loadErrorBody:
    "အင်တာနက်ချိတ်ဆက်မှုကို စစ်ပြီး ထပ်ကြိုးစားကြည့်ပါ။ လျှို့ဝှက် စီမံခန့်ခွဲမှု စာမျက်နှာကိုတော့ ဆက်ဖွင့်ကြည့်နိုင်ပါတယ်။",
  retry: "ထပ်ကြိုးစားပါ",
};

export const MY_WISHES_COPY: Record<Locale, MyWishesCopy> = {
  en: EN_MY_WISHES,
  my: MY_MY_WISHES,
};
