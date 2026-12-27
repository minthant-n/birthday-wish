import type { Locale, Occasion } from "./types";

/** All studio UI copy. Components read from here instead of hardcoding strings. */
export interface UiCopy {
  appName: string;
  createTitle: string;
  createTagline: string;
  uiLanguageLabel: string;
  languageEnglish: string;
  languageBurmese: string;
  stepWho: string;
  stepMessage: string;
  stepPhotos: string;
  stepMusic: string;
  stepReview: string;
  stepCounter: string;
  stepsLabel: string;
  previewRecipientName: string;
  whoHeading: string;
  whoDescription: string;
  recipientLabel: string;
  recipientPlaceholder: string;
  senderLabel: string;
  senderPlaceholder: string;
  senderHint: string;
  occasionLabel: string;
  occasionBirthday: string;
  occasionAnniversary: string;
  occasionValentine: string;
  occasionGraduation: string;
  occasionFriendship: string;
  occasionJustBecause: string;
  vibeLabel: string;
  wishLanguageLabel: string;
  messageHeading: string;
  messageDescription: string;
  messageLabel: string;
  messagePlaceholder: string;
  paragraphCount: string;
  bouquet: string;
  bouquetDefault: string;
  rose: string;
  tulip: string;
  lily: string;
  flowerNote: string;
  starterHeading: string;
  starterButton: string;
  confirmReplace: string;
  confirmReplaceYes: string;
  cancel: string;
  photosHeading: string;
  photosDescription: string;
  photosLabel: string;
  choosePhotos: string;
  addMorePhotos: string;
  photosUploadHint: string;
  compressingPhotos: string;
  photosSelected: string;
  photoCoverLabel: string;
  photoExperienceLabel: string;
  photoExperienceWaterfall: string;
  photoExperienceBooth: string;
  photoExperiencePolaroid: string;
  photoExperienceScrapbook: string;
  boothNeedsThree: string;
  boothStyleLabel: string;
  boothClassic: string;
  boothPolaroid: string;
  boothScrapbook: string;
  boothMinimal: string;
  boothPaperLabel: string;
  boothPaperCream: string;
  boothPaperRose: string;
  boothPaperSage: string;
  boothCaptionLabel: string;
  boothCaptionPlaceholder: string;
  boothPrivacyNote: string;
  boothCropVertical: string;
  boothCropHorizontal: string;
  boothPhotoLabel: string;
  boothCaptionMax: string;
  boothCaptionLong: string;
  remove: string;
  clipLabel: string;
  clipDescription: string;
  clipSelected: string;
  chooseClip: string;
  musicHeading: string;
  musicDescription: string;
  noMusic: string;
  playPreview: string;
  pausePreview: string;
  uploadMusicTitle: string;
  uploadMusicHint: string;
  uploadingMusic: string;
  errorAudioTooLarge: string;
  errorAudioTooLong: string;
  errorUnsupportedAudio: string;
  reviewHeading: string;
  reviewDescription: string;
  summaryRecipient: string;
  summaryFrom: string;
  summaryOccasion: string;
  summaryVibe: string;
  summaryLanguage: string;
  summaryPhotos: string;
  summaryExperience: string;
  summaryClip: string;
  summaryMusic: string;
  yes: string;
  no: string;
  previewWish: string;
  closePreview: string;
  back: string;
  next: string;
  publish: string;
  save: string;
  saving: string;
  delete: string;
  confirmDelete: string;
  publishing: string;
  uploadingPhoto: string;
  uploadingClip: string;
  creatingWish: string;
  retry: string;
  copyLink: string;
  copyManageLink: string;
  copied: string;
  share: string;
  shareTitle: string;
  shareTitleAnniversary: string;
  shareTitleValentine: string;
  shareTitleGraduation: string;
  shareTitleFriendship: string;
  shareTitleJustBecause: string;
  createAnother: string;
  backToHome: string;
  deletedMessage: string;
  deletedCreateLink: string;
  successTitle: string;
  successBody: string;
  savedTitle: string;
  savedBody: string;
  viewWish: string;
  shareBadge: string;
  shareLinkLabel: string;
  shareLinkHelp: string;
  shareQrAlt: string;
  shareQrHelp: string;
  downloadQr: string;
  shareQr: string;
  shareCardHeading: string;
  shareCardHelp: string;
  shareCardFormatLabel: string;
  shareCardStory: string;
  shareCardPortrait: string;
  shareCardPreviewAlt: string;
  shareCardGenerating: string;
  shareCardError: string;
  shareCardDownload: string;
  shareCardShare: string;
  shareCardFallback: string;
  shareCardPhotoFallback: string;
  shareCardEyebrow: string;
  shareCardScan: string;
  manageBadge: string;
  manageLinkLabel: string;
  manageLinkHelp: string;
  manageOpen: string;
  keepManageSafe: string;
  manageTitle: string;
  manageEditing: string;
  manageViewLink: string;
  manageLoading: string;
  manageInvalidTitle: string;
  manageInvalidBody: string;
  manageErrorTitle: string;
  manageErrorBody: string;
  progressHeading: string;
  progressEdit: string;
  peekHeading: string;
  peekFor: string;
  goodToKnow: string;
  tipCover: string;
  tipSong: string;
  reviewPrivacy: string;
  starterHint: string;
  selectedMusic: string;
  errorTitle: string;
  errorRecipientRequired: string;
  errorRecipientTooLong: string;
  errorSenderTooLong: string;
  errorMessageRequired: string;
  errorMessageTooLong: string;
  errorMessageTooManyParagraphs: string;
  errorParagraphTooLong: string;
  errorPhotosMin: string;
  errorPhotosMax: string;
  errorUnsupportedImage: string;
  errorVideoTooLarge: string;
  errorVideoTooLong: string;
  errorUnsupportedVideo: string;
  errorRateLimited: string;
  errorInvalidInput: string;
  errorInvalidCover: string;
  errorStoreUnconfigured: string;
  errorServer: string;
  errorFileTooLarge: string;
  errorUnsupportedType: string;
  errorInvalidUpload: string;
  errorManageNotFound: string;
  errorUploadFailed: string;
  errorUploadUnconfigured: string;
  errorNetwork: string;
  errorGeneric: string;
}

const EN_COPY: UiCopy = {
  appName: "WishBooth",
  createTitle: "Create a wish",
  createTagline: "A few little steps to a big, lovely surprise ♥",
  uiLanguageLabel: "Studio language",
  languageEnglish: "English",
  languageBurmese: "မြန်မာ",
  stepWho: "Who",
  stepMessage: "Message",
  stepPhotos: "Photos & clip",
  stepMusic: "Music",
  stepReview: "Review & publish",
  stepCounter: "Step {current} of {total}",
  stepsLabel: "Wizard steps",
  previewRecipientName: "You",
  whoHeading: "Who is this for?",
  whoDescription: "Start with the name and pick a feel for the surprise.",
  recipientLabel: "Recipient name",
  recipientPlaceholder: "e.g. Myat Noe",
  senderLabel: "From (optional)",
  senderPlaceholder: "e.g. Aung",
  senderHint: "Shown as 'from {name}' on the opening envelope.",
  occasionLabel: "Occasion",
  occasionBirthday: "Birthday",
  occasionAnniversary: "Anniversary",
  occasionValentine: "Valentine's Day",
  occasionGraduation: "Graduation",
  occasionFriendship: "Friendship",
  occasionJustBecause: "Just Because",
  vibeLabel: "Choose a vibe",
  wishLanguageLabel: "Wish language",
  messageHeading: "Write your letter",
  messageDescription: "Separate paragraphs with a blank line. You can start from a template and edit it.",
  messageLabel: "Your message",
  messagePlaceholder: "Write something from the heart...",
  paragraphCount: "{count} / {max} paragraphs",
  bouquet: "Choose a bouquet",
  bouquetDefault: "Original",
  rose: "Rose",
  tulip: "Tulip",
  lily: "Lily",
  flowerNote: "Gift note (optional)",
  starterHeading: "Starter messages",
  starterButton: "Use starter {n}",
  confirmReplace: "Your message already has text. Replace it with this starter?",
  confirmReplaceYes: "Replace message",
  cancel: "Cancel",
  photosHeading: "Add your memories",
  photosDescription: "Choose 2 to 6 photos. They are compressed on your phone before uploading.",
  photosLabel: "Photos",
  choosePhotos: "Choose photos",
  addMorePhotos: "Add more photos",
  photosUploadHint: "JPG, PNG or WebP · tap to choose",
  compressingPhotos: "Preparing photos...",
  photosSelected: "{count} / {max} photos",
  photoCoverLabel: "Cover {n}",
  photoExperienceLabel: "Photo experience",
  photoExperienceWaterfall: "Original waterfall",
  photoExperienceBooth: "Vintage photo booth",
  photoExperiencePolaroid: "Polaroid camera",
  photoExperienceScrapbook: "Scrapbook",
  boothNeedsThree: "Photo experiences work with exactly 3 photos.",
  boothStyleLabel: "Strip style",
  boothClassic: "Classic",
  boothPolaroid: "Polaroid",
  boothScrapbook: "Scrapbook",
  boothMinimal: "Minimal",
  boothPaperLabel: "Paper",
  boothPaperCream: "Cream",
  boothPaperRose: "Rose",
  boothPaperSage: "Sage",
  boothCaptionLabel: "Caption (optional)",
  boothCaptionPlaceholder: "Write a short caption",
  boothPrivacyNote:
    "Saving the PNG stays on this device. Photos upload only when you publish the wish.",
  boothCropVertical: "Vertical crop",
  boothCropHorizontal: "Horizontal crop",
  boothPhotoLabel: "Photo {n}",
  boothCaptionMax: "Caption must be {max} characters or fewer.",
  boothCaptionLong: "Shorten the caption so it fits on the strip.",
  remove: "Remove",
  clipLabel: "Short video clip (optional)",
  clipDescription: "Up to 15 seconds and 20 MB (MP4, WebM or MOV).",
  clipSelected: "Clip ready",
  chooseClip: "Choose a clip",
  musicHeading: "Pick a song",
  musicDescription: "Pick a built-in song, upload your own, or leave it silent.",
  noMusic: "No music",
  playPreview: "Play preview",
  pausePreview: "Pause preview",
  uploadMusicTitle: "Upload your own music",
  uploadMusicHint: "MP3, M4A, WAV or OGG · up to {seconds} seconds and {mb} MB",
  uploadingMusic: "Uploading your music...",
  errorAudioTooLarge: "That audio file is larger than {mb} MB. Please choose a shorter track.",
  errorAudioTooLong: "That track is longer than {seconds} seconds. Please choose a shorter one.",
  errorUnsupportedAudio: "That audio format is not supported. Please choose an MP3, M4A, WAV or OGG file.",
  reviewHeading: "Ready to share?",
  reviewDescription: "Take a peek before you publish your surprise.",
  summaryRecipient: "For",
  summaryFrom: "From",
  summaryOccasion: "Occasion",
  summaryVibe: "Vibe",
  summaryLanguage: "Language",
  summaryPhotos: "Photos",
  summaryExperience: "Photo experience",
  summaryClip: "Video clip",
  summaryMusic: "Music",
  yes: "Yes",
  no: "No",
  previewWish: "Preview wish",
  closePreview: "Close preview",
  back: "Back",
  next: "Next",
  publish: "Publish wish",
  save: "Save changes",
  saving: "Saving...",
  delete: "Delete wish",
  confirmDelete: "Delete this wish permanently? This cannot be undone.",
  publishing: "Publishing...",
  uploadingPhoto: "Uploading photo {current} of {total}...",
  uploadingClip: "Uploading video clip...",
  creatingWish: "Creating your wish...",
  retry: "Try again",
  copyLink: "Copy link",
  copyManageLink: "Copy manage link",
  copied: "Copied!",
  share: "Share",
  shareTitle: "Happy Birthday {name} ♥",
  shareTitleAnniversary: "Happy Anniversary {name} ♥",
  shareTitleValentine: "Happy Valentine's Day {name} ♥",
  shareTitleGraduation: "Happy Graduation {name} ♥",
  shareTitleFriendship: "Happy Friendship Day {name} ♥",
  shareTitleJustBecause: "Just Because, {name} ♥",
  createAnother: "Create another",
  backToHome: "Back to WishBooth home",
  deletedMessage: "Your wish has been deleted.",
  deletedCreateLink: "Create a new wish",
  successTitle: "Your wish is ready! ♥",
  successBody: "Send the share link to {name}. Keep the manage link for yourself.",
  savedTitle: "Your changes are saved ♥",
  savedBody: "Your wish for {name} is updated. The share link has not changed.",
  viewWish: "View wish",
  shareBadge: "Send to {name}",
  shareLinkLabel: "Share link",
  shareLinkHelp:
    "Anyone with this link can open the wish. It is unlisted and not shown publicly.",
  shareQrAlt: "QR code for the wish share link",
  shareQrHelp: "Scan this code with a phone camera to open the wish.",
  downloadQr: "Download QR code",
  shareQr: "Share QR code",
  shareCardHeading: "Share card",
  shareCardHelp:
    "A pretty invitation card with your cover photo and a QR code to the wish. Save it to your phone or share it to your story.",
  shareCardFormatLabel: "Card size",
  shareCardStory: "Story 9:16",
  shareCardPortrait: "Portrait 4:5",
  shareCardPreviewAlt: "Sharing card for {name} with a QR code to the wish",
  shareCardGenerating: "Making your card...",
  shareCardError:
    "Couldn't create the card. You can still share the link or QR code above.",
  shareCardDownload: "Download card",
  shareCardShare: "Share card",
  shareCardFallback:
    "Sharing images isn't available on this browser. Download the card and share it from your photos.",
  shareCardPhotoFallback:
    "The cover photo couldn't be added, so the card uses a decorative background.",
  shareCardEyebrow: "A little surprise for",
  shareCardScan: "Scan to open the wish",
  manageBadge: "Private — for you only",
  manageLinkLabel: "Edit or delete later",
  manageLinkHelp:
    "Use your private manage page to edit or delete this wish later. Don't send it to {name}.",
  manageOpen: "Edit or delete this wish",
  keepManageSafe: "Keep a copy of your private link so you can manage this wish later.",
  manageTitle: "Manage your wish",
  manageEditing: "Editing {name}",
  manageViewLink: "View your wish →",
  manageLoading: "Loading your wish...",
  manageInvalidTitle: "This manage link isn't valid",
  manageInvalidBody:
    "The link may be mistyped, or this wish was deleted. Only the secret link from when the wish was created can open it.",
  manageErrorTitle: "Could not load your wish",
  manageErrorBody: "Something went wrong while loading your wish. Please try again.",
  progressHeading: "Your progress",
  progressEdit: "Edit",
  peekHeading: "A little peek",
  peekFor: "For {name} ♥",
  goodToKnow: "GOOD TO KNOW",
  tipCover: "You can change the cover photo any time before publishing.",
  tipSong: "Your song plays on the last page of the wish.",
  reviewPrivacy: "When you publish, your wish gets a private link that only people you send it to can open.",
  starterHint: "Use a base, then make it yours.",
  selectedMusic: "Selected: {name}",
  errorTitle: "Something went wrong",
  errorRecipientRequired: "Please enter who this wish is for.",
  errorRecipientTooLong: "Recipient name must be 60 characters or fewer.",
  errorSenderTooLong: "Sender name must be 60 characters or fewer.",
  errorMessageRequired: "Please write a message for the letter.",
  errorMessageTooLong: "Your message must be 2000 characters or fewer.",
  errorMessageTooManyParagraphs: "Please use 6 paragraphs or fewer (separate them with a blank line).",
  errorParagraphTooLong: "Each paragraph must be 600 characters or fewer.",
  errorPhotosMin: "Add at least {min} photos to continue.",
  errorPhotosMax: "You can add up to {max} photos.",
  errorUnsupportedImage: "That image could not be read. Please choose a JPEG, PNG or WebP photo.",
  errorVideoTooLarge: "That video is larger than 20 MB. Please choose a shorter clip.",
  errorVideoTooLong: "That video is longer than 15 seconds. Please choose a shorter clip.",
  errorUnsupportedVideo: "That video format is not supported. Please choose an MP4, WebM or MOV clip.",
  errorRateLimited: "Too many wishes were created recently. Please try again later.",
  errorInvalidInput: "Please check your details and try again.",
  errorInvalidCover: "Please choose a cover photo from your uploaded photos.",
  errorStoreUnconfigured: "Publishing is not configured right now. Please try again later.",
  errorServer: "The server had a problem. Please try again.",
  errorFileTooLarge: "That file is too large. Please choose a smaller one.",
  errorUnsupportedType: "That file type is not supported.",
  errorInvalidUpload: "That upload could not be started. Please try again.",
  errorManageNotFound: "This manage link is invalid or the wish was deleted.",
  errorUploadFailed: "Uploading your media failed. Please try again.",
  errorUploadUnconfigured: "Uploads are not configured right now. Please try again later.",
  errorNetwork: "Could not reach the server. Check your connection and try again.",
  errorGeneric: "Something went wrong. Please try again.",
};

/** Complete Burmese studio copy. Placeholders must mirror EN_COPY exactly. */
const MY_COPY: UiCopy = {
  appName: "WishBooth",
  createTitle: "ဆုတောင်းစာ ဖန်တီးပါ",
  createTagline: "အဆင့်လေးအနည်းငယ်နဲ့ ကြီးမားလှပတဲ့ အံ့အားသင့်စရာတစ်ခု ♥",
  uiLanguageLabel: "စတူဒီယို ဘာသာစကား",
  languageEnglish: "English",
  languageBurmese: "မြန်မာ",
  stepWho: "ဘယ်သူအတွက်",
  stepMessage: "စာ",
  stepPhotos: "ဓာတ်ပုံနဲ့ ဗီဒီယို",
  stepMusic: "သီချင်း",
  stepReview: "ပြန်ကြည့်ပြီး ထုတ်ဝေပါ",
  stepCounter: "အဆင့် {total} ခုအနက် {current} ခု",
  stepsLabel: "အဆင့်များ",
  previewRecipientName: "မင်း",
  whoHeading: "ဒီဆုတောင်းစာက ဘယ်သူအတွက်လဲ?",
  whoDescription: "နာမည်ရေးပြီး အံ့အားသင့်စရာရဲ့ ပုံစံလေးကို ရွေးလိုက်ပါ။",
  recipientLabel: "လက်ခံသူ နာမည်",
  recipientPlaceholder: "ဥပမာ - မြတ်နိုး",
  senderLabel: "ပေးပို့သူ (မထည့်လည်း ရပါတယ်)",
  senderPlaceholder: "ဥပမာ - အောင်",
  senderHint: "ဖွင့်တဲ့ စာအိတ်ပေါ်မှာ '{name} ထံမှ' ဆိုပြီး ပေါ်ပါမယ်။",
  occasionLabel: "အထိမ်းအမှတ်နေ့",
  occasionBirthday: "မွေးနေ့",
  occasionAnniversary: "နှစ်ပတ်လည်နေ့",
  occasionValentine: "ချစ်သူများနေ့",
  occasionGraduation: "ဘွဲ့နှင်းသဘင်",
  occasionFriendship: "ခင်မင်ရင်းနှီးမှု",
  occasionJustBecause: "အကြောင်းမလိုဘဲ",
  vibeLabel: "ဆုတောင်းစာ ပုံစံ ရွေးပါ",
  wishLanguageLabel: "ဆုတောင်းစာ ဘာသာစကား",
  messageHeading: "မင်းရဲ့ စာလေးကို ရေးပါ",
  messageDescription:
    "စာပိုဒ်တွေကို လိုင်းလွတ်တစ်ကြောင်းနဲ့ ခြားပါ။ နမူနာစာကနေ စပြီး ပြင်လည်း ရပါတယ်။",
  messageLabel: "မင်းရဲ့ စာသား",
  messagePlaceholder: "နှလုံးသားထဲက စကားလေးတွေ ရေးလိုက်ပါ...",
  paragraphCount: "စာပိုဒ် {count} / {max}",
  bouquet: "ပန်းစည်း ရွေးပါ",
  bouquetDefault: "မူရင်း",
  rose: "နှင်းဆီ",
  tulip: "ကျူးလစ်",
  lily: "လီလီ",
  flowerNote: "ပန်းစည်းနဲ့အတူ ပေးမယ့်စာတို (မထည့်လည်း ရပါတယ်)",
  starterHeading: "နမူနာစာလေးများ",
  starterButton: "နမူနာစာ {n} ကို သုံးပါ",
  confirmReplace:
    "မင်းရဲ့ စာထဲမှာ စာသားတွေ ရှိပြီးသားပါ။ ဒီနမူနာစာနဲ့ အစားထိုးမလား?",
  confirmReplaceYes: "အစားထိုးပါ",
  cancel: "ပယ်ဖျက်ပါ",
  photosHeading: "မင်းရဲ့ အမှတ်တရတွေ ထည့်ပါ",
  photosDescription:
    "ဓာတ်ပုံ 2 ပုံကနေ 6 ပုံအထိ ရွေးပါ။ တင်မယ့်အရင် ဖုန်းထဲမှာ ချုံ့ပေးပါမယ်။",
  photosLabel: "ဓာတ်ပုံများ",
  choosePhotos: "ဓာတ်ပုံ ရွေးပါ",
  addMorePhotos: "ဓာတ်ပုံ ထပ်ထည့်ပါ",
  photosUploadHint: "JPG, PNG သို့မဟုတ် WebP · ရွေးရန် နှိပ်ပါ",
  compressingPhotos: "ဓာတ်ပုံများ ပြင်ဆင်နေပါတယ်...",
  photosSelected: "ဓာတ်ပုံ {count} / {max} ပုံ",
  photoCoverLabel: "မျက်နှာဖုံး {n}",
  photoExperienceLabel: "ဓာတ်ပုံ အတွေ့အကြုံ",
  photoExperienceWaterfall: "မူရင်း ဓာတ်ပုံများ",
  photoExperienceBooth: "ခေတ်ဟောင်း ဓာတ်ပုံခန်း",
  photoExperiencePolaroid: "ပိုလာရွိုက် ကင်မရာ",
  photoExperienceScrapbook: "မှတ်စုစာအုပ်",
  boothNeedsThree: "ဓာတ်ပုံ အတွေ့အကြုံတွေအတွက် ဓာတ်ပုံ ၃ ပုံ တိတိကျကျ လိုအပ်ပါတယ်။",
  boothStyleLabel: "ပုံတွဲ ပုံစံ",
  boothClassic: "မူရင်း",
  boothPolaroid: "ပိုလာရွိုက်",
  boothScrapbook: "မှတ်စု",
  boothMinimal: "ရိုးရှင်း",
  boothPaperLabel: "စက္ကူအရောင်",
  boothPaperCream: "နို့နှစ်",
  boothPaperRose: "နှင်းဆီ",
  boothPaperSage: "စိမ်းနု",
  boothCaptionLabel: "စာတို (မထည့်လည်း ရပါတယ်)",
  boothCaptionPlaceholder: "စာတိုလေး ရေးပါ",
  boothPrivacyNote:
    "PNG သိမ်းတာက ဒီစက်ပေါ်မှာပဲ လုပ်ပါတယ်။ ဓာတ်ပုံတွေကို သင်ထုတ်ဝေတဲ့အခါမှပဲ တင်ပါတယ်။",
  boothCropVertical: "အပေါ်အောက် ချိန်ရန်",
  boothCropHorizontal: "ဘယ်ညာ ချိန်ရန်",
  boothPhotoLabel: "ဓာတ်ပုံ {n}",
  boothCaptionMax: "စာတိုက စာလုံး {max} လုံးထက် မပိုရပါဘူး။",
  boothCaptionLong: "ပုံတွဲပေါ် စာတိုအပြည့်ပေါ်ဖို့ စာတိုကို တိုပေးပါ။",
  remove: "ဖယ်ရှားပါ",
  clipLabel: "ဗီဒီယိုတို (မထည့်လည်း ရပါတယ်)",
  clipDescription: "အများဆုံး 15 စက္ကန့်၊ 20 MB (MP4, WebM ဒါမှမဟုတ် MOV)။",
  clipSelected: "ဗီဒီယိုတို အဆင်သင့်ဖြစ်ပြီ",
  chooseClip: "ဗီဒီယိုတို ရွေးပါ",
  musicHeading: "သီချင်း ရွေးပါ",
  musicDescription:
    "ပါဝင်ပြီးသား သီချင်းတွေထဲက တစ်ပုဒ် ရွေးပါ၊ ကိုယ်ပိုင်သီချင်း တင်လည်း ရတယ်၊ ဒါမှမဟုတ် သီချင်းမပါဘဲ ထားလည်း ရပါတယ်။",
  noMusic: "သီချင်း မပါ",
  playPreview: "နမူနာ နားထောင်ပါ",
  pausePreview: "ခေတ္တရပ်ပါ",
  uploadMusicTitle: "ကိုယ်ပိုင် သီချင်း တင်မယ်",
  uploadMusicHint:
    "MP3, M4A, WAV သို့မဟုတ် OGG · အများဆုံး {seconds} စက္ကန့်၊ {mb} MB",
  uploadingMusic: "သီချင်း တင်နေပါတယ်...",
  errorAudioTooLarge:
    "ဒီအသံဖိုင်က {mb} MB ထက် ကြီးနေပါတယ်။ ပိုတိုတဲ့ သီချင်းလေး ရွေးပေးပါ။",
  errorAudioTooLong:
    "ဒီသီချင်းက {seconds} စက္ကန့်ထက် ရှည်နေပါတယ်။ ပိုတိုတဲ့ သီချင်းလေး ရွေးပေးပါ။",
  errorUnsupportedAudio:
    "ဒီအသံဖိုင် ဖော်မတ်ကို မပံ့ပိုးထားပါဘူး။ MP3, M4A, WAV သို့မဟုတ် OGG ဖိုင် ရွေးပေးပါ။",
  reviewHeading: "မျှဝေဖို့ အသင့်ဖြစ်ပြီလား?",
  reviewDescription: "အံ့အားသင့်စရာကို မထုတ်ဝေခင် အရင်ကြည့်ကြည့်ပါ။",
  summaryRecipient: "လက်ခံသူ",
  summaryFrom: "ပေးပို့သူ",
  summaryOccasion: "အထိမ်းအမှတ်နေ့",
  summaryVibe: "ပုံစံ",
  summaryLanguage: "ဘာသာစကား",
  summaryPhotos: "ဓာတ်ပုံများ",
  summaryExperience: "ဓာတ်ပုံ အတွေ့အကြုံ",
  summaryClip: "ဗီဒီယိုတို",
  summaryMusic: "သီချင်း",
  yes: "ပါတယ်",
  no: "မပါဘူး",
  previewWish: "ဆုတောင်းစာကို အစမ်းကြည့်ပါ",
  closePreview: "ပိတ်ပါ",
  back: "ပြန်သွားပါ",
  next: "ဆက်သွားပါ",
  publish: "ဆုတောင်းစာ ထုတ်ဝေပါ",
  save: "ပြောင်းလဲမှုများ သိမ်းဆည်းပါ",
  saving: "သိမ်းဆည်းနေပါတယ်...",
  delete: "ဆုတောင်းစာ ဖျက်ပါ",
  confirmDelete:
    "ဒီဆုတောင်းစာကို အပြီးတိုင် ဖျက်မှာလား? ဖျက်ပြီးရင် ပြန်လည်ရယူလို့ မရတော့ပါဘူး။",
  publishing: "ထုတ်ဝေနေပါတယ်...",
  uploadingPhoto: "ဓာတ်ပုံ {current} / {total} တင်နေပါတယ်...",
  uploadingClip: "ဗီဒီယိုတို တင်နေပါတယ်...",
  creatingWish: "မင်းရဲ့ ဆုတောင်းစာကို ဖန်တီးနေပါတယ်...",
  retry: "ထပ်ကြိုးစားပါ",
  copyLink: "လင့်ခ် ကူးယူပါ",
  copyManageLink: "စီမံခန့်ခွဲမှု လင့်ခ် ကူးယူပါ",
  copied: "ကူးယူပြီးပါပြီ!",
  share: "မျှဝေပါ",
  shareTitle: "မွေးနေ့ မင်္ဂလာပါ {name} ♥",
  shareTitleAnniversary: "နှစ်ပတ်လည် မင်္ဂလာပါ {name} ♥",
  shareTitleValentine: "ချစ်သူများနေ့ မင်္ဂလာပါ {name} ♥",
  shareTitleGraduation: "ဘွဲ့နှင်းသဘင် မင်္ဂလာပါ {name} ♥",
  shareTitleFriendship: "သူငယ်ချင်းများနေ့ မင်္ဂလာပါ {name} ♥",
  shareTitleJustBecause: "အကြောင်းမလိုဘဲ {name} ♥",
  createAnother: "နောက်တစ်ခု ထပ်ဖန်တီးပါ",
  backToHome: "WishBooth ပင်မစာမျက်နှာသို့ ပြန်သွားရန်",
  deletedMessage: "မင်းရဲ့ ဆုတောင်းစာကို ဖျက်ပြီးပါပြီ။",
  deletedCreateLink: "ဆုတောင်းစာအသစ် ဖန်တီးပါ",
  successTitle: "မင်းရဲ့ ဆုတောင်းစာ အသင့်ဖြစ်ပြီ! ♥",
  successBody:
    "မျှဝေရန် လင့်ခ်ကို {name} ဆီ ပို့ပါ။ စီမံခန့်ခွဲမှု လင့်ခ်ကို သင်တစ်ယောက်တည်း သိမ်းထားပါ။",
  savedTitle: "မင်းရဲ့ ပြောင်းလဲမှုတွေ သိမ်းဆည်းပြီးပါပြီ ♥",
  savedBody:
    "{name} အတွက် ဆုတောင်းစာကို အပ်ဒိတ်လုပ်ပြီးပါပြီ။ မျှဝေရန် လင့်ခ်ကတော့ မပြောင်းလဲပါဘူး။",
  viewWish: "ဆုတောင်းစာကို ကြည့်ပါ",
  shareBadge: "{name} အတွက် မျှဝေရန်",
  shareLinkLabel: "မျှဝေရန် လင့်ခ်",
  shareLinkHelp:
    "ဒီလင့်ခ်ရှိသူတိုင်း ဆုတောင်းစာကို ဖွင့်ကြည့်နိုင်ပါတယ်။ လူသိရှင်ကြား မပြထားပါဘူး။",
  shareQrAlt: "ဆုတောင်းစာ မျှဝေရန် လင့်ခ်အတွက် QR ကုဒ်",
  shareQrHelp: "ဒီဆုတောင်းစာကို ဖွင့်ဖို့ ဖုန်းကင်မရာနဲ့ ဒီကုဒ်ကို စကန်ဖတ်ပါ။",
  downloadQr: "QR ကုဒ် ဒေါင်းလုဒ်ရယူပါ",
  shareQr: "QR ကုဒ် မျှဝေပါ",
  shareCardHeading: "မျှဝေဖို့ ကတ်",
  shareCardHelp:
    "မျက်နှာဖုံးဓာတ်ပုံနဲ့ ဆုတောင်းစာလင့်ခ်အတွက် QR ကုဒ် ပါဝင်တဲ့ လှပတဲ့ ဖိတ်စာကတ်လေး။ ဖုန်းထဲ သိမ်းထားပြီး Story မှာ မျှဝေလို့ ရပါတယ်။",
  shareCardFormatLabel: "ကတ် အရွယ်အစား",
  shareCardStory: "အမြင့် 9:16",
  shareCardPortrait: "ပုံတူ 4:5",
  shareCardPreviewAlt:
    "{name} အတွက် ဆုတောင်းစာလင့်ခ် QR ကုဒ်ပါဝင်တဲ့ မျှဝေဖို့ ကတ်",
  shareCardGenerating: "ကတ်လေး ပြင်ဆင်နေပါတယ်...",
  shareCardError:
    "ကတ်လေး ဖန်တီးလို့ မရပါဘူး။ အပေါ်က လင့်ခ် ဒါမှမဟုတ် QR ကုဒ်ကို ဆက်မျှဝေလို့ ရပါတယ်။",
  shareCardDownload: "ကတ် ဒေါင်းလုဒ်ရယူပါ",
  shareCardShare: "ကတ် မျှဝေပါ",
  shareCardFallback:
    "ဒီဘရောက်ဇာမှာ ပုံမျှဝေလို့ မရပါဘူး။ ကတ်ကို ဒေါင်းလုဒ်ရယူပြီး ဓာတ်ပုံထဲကနေ မျှဝေပါ။",
  shareCardPhotoFallback:
    "မျက်နှာဖုံးဓာတ်ပုံကို မထည့်နိုင်လို့ ကတ်မှာ အလှဆင် နောက်ခံပုံကို သုံးထားပါတယ်။",
  shareCardEyebrow: "အံ့အားသင့်စရာလေး",
  shareCardScan: "ဆုတောင်းစာကို ဖွင့်ဖို့ စကန်ဖတ်ပါ",
  manageBadge: "လျှို့ဝှက် — သင်တစ်ယောက်တည်းအတွက်",
  manageLinkLabel: "နောက်ပိုင်း ပြင်ရန် သို့မဟုတ် ဖျက်ရန်",
  manageLinkHelp:
    "နောက်ပိုင်း ဒီဆုတောင်းစာကို ပြင်တာ၊ ဖျက်တာ လုပ်ဖို့ သင့်ရဲ့ လျှို့ဝှက် စီမံခန့်ခွဲမှု စာမျက်နှာကို သုံးပါ။ {name} ဆီ မပို့ပါနဲ့။",
  manageOpen: "ဒီဆုတောင်းစာကို ပြင်ရန် သို့မဟုတ် ဖျက်ရန်",
  keepManageSafe: "နောက်မှ ပြင်နိုင်ဖို့ ကိုယ်ပိုင်လင့်ခ်ကို ကူးယူပြီး သိမ်းထားပါ။",
  manageTitle: "ဆုတောင်းစာကို စီမံခန့်ခွဲပါ",
  manageEditing: "{name} အတွက် ဆုတောင်းစာကို ပြင်နေပါတယ်",
  manageViewLink: "ဆုတောင်းစာကို ကြည့်ပါ →",
  manageLoading: "မင်းရဲ့ ဆုတောင်းစာကို ဖွင့်နေပါတယ်...",
  manageInvalidTitle: "ဒီစီမံခန့်ခွဲမှု လင့်ခ်က မမှန်ကန်ပါဘူး",
  manageInvalidBody:
    "လင့်ခ် မှားရိုက်မိတာ ဖြစ်နိုင်သလို ဒီဆုတောင်းစာကို ဖျက်လိုက်တာလည်း ဖြစ်နိုင်ပါတယ်။ ဆုတောင်းစာ ဖန်တီးစဉ်က ရခဲ့တဲ့ လျှို့ဝှက်လင့်ခ်နဲ့ပဲ ဒါကို ဖွင့်နိုင်ပါမယ်။",
  manageErrorTitle: "မင်းရဲ့ ဆုတောင်းစာကို ဖွင့်လို့ မရပါဘူး",
  manageErrorBody:
    "ဆုတောင်းစာကို ဖွင့်နေစဉ် တစ်ခုခု မှားယွင်းသွားပါတယ်။ ထပ်ကြိုးစားကြည့်ပါ။",
  progressHeading: "မင်းရဲ့ အဆင့်တွေ",
  progressEdit: "ပြင်ရန်",
  peekHeading: "အစမ်းမြင်ကွင်း",
  peekFor: "{name} အတွက် ♥",
  goodToKnow: "သိထားရန်",
  tipCover: "ထုတ်ဝေဖို့ မတိုင်ခင် မျက်နှာဖုံးပုံကို အချိန်မရွေး ပြောင်းလို့ ရပါတယ်။",
  tipSong: "မင်းရဲ့ သီချင်းက ဆုတောင်းစာရဲ့ နောက်ဆုံးစာမျက်နှာမှာ ဖွင့်ပါမယ်။",
  reviewPrivacy: "ထုတ်ဝေလိုက်ရင် မင်းပို့တဲ့သူတွေပဲ ဖွင့်နိုင်တဲ့ လျှို့ဝှက်လင့်ခ် ရပါမယ်။",
  starterHint: "အခြေခံစာကနေ စပြီး ကိုယ်ပိုင်စာအဖြစ် ပြင်ရေးပါ။",
  selectedMusic: "ရွေးထားသော: {name}",
  errorTitle: "တစ်ခုခု မှားယွင်းသွားပါတယ်",
  errorRecipientRequired: "ဒီဆုတောင်းစာက ဘယ်သူအတွက်လဲဆိုတာ ထည့်ပေးပါ။",
  errorRecipientTooLong: "လက်ခံသူရဲ့ နာမည်က စာလုံး 60 လုံးထက် မပိုရပါဘူး။",
  errorSenderTooLong: "ပေးပို့သူရဲ့ နာမည်က စာလုံး 60 လုံးထက် မပိုရပါဘူး။",
  errorMessageRequired: "စာအတွက် စာသားလေး ရေးပေးပါ။",
  errorMessageTooLong: "မင်းရဲ့ စာသားက စာလုံး 2000 လုံးထက် မပိုရပါဘူး။",
  errorMessageTooManyParagraphs:
    "စာပိုဒ် 6 ပိုဒ်ထက် မပိုအောင် ရေးပါ (စာပိုဒ်တွေကို လိုင်းလွတ်နဲ့ ခြားပါ)။",
  errorParagraphTooLong: "စာပိုဒ်တစ်ပိုဒ်စီက စာလုံး 600 လုံးထက် မပိုရပါဘူး။",
  errorPhotosMin: "ဆက်သွားဖို့ ဓာတ်ပုံ အနည်းဆုံး {min} ပုံ ထည့်ပေးပါ။",
  errorPhotosMax: "ဓာတ်ပုံ {max} ပုံအထိပဲ ထည့်လို့ ရပါမယ်။",
  errorUnsupportedImage:
    "ဒီပုံကို ဖတ်လို့ မရပါဘူး။ JPEG, PNG ဒါမှမဟုတ် WebP ဓာတ်ပုံကို ရွေးပေးပါ။",
  errorVideoTooLarge:
    "ဒီဗီဒီယိုက 20 MB ထက် ကြီးနေပါတယ်။ ပိုတိုတဲ့ ဗီဒီယိုတိုလေး ရွေးပေးပါ။",
  errorVideoTooLong:
    "ဒီဗီဒီယိုက 15 စက္ကန့်ထက် ပိုရှည်နေပါတယ်။ ပိုတိုတဲ့ ဗီဒီယိုတိုလေး ရွေးပေးပါ။",
  errorUnsupportedVideo:
    "ဒီဗီဒီယို ဖော်မတ်ကို မပံ့ပိုးထားပါဘူး။ MP4, WebM ဒါမှမဟုတ် MOV ဗီဒီယိုတိုလေး ရွေးပေးပါ။",
  errorRateLimited:
    "မကြာသေးခင်က ဆုတောင်းစာတွေ အများကြီး ဖန်တီးထားပါတယ်။ နောက်မှ ထပ်ကြိုးစားကြည့်ပါ။",
  errorInvalidInput: "အချက်အလက်တွေကို ပြန်စစ်ပြီး ထပ်ကြိုးစားကြည့်ပါ။",
  errorInvalidCover: "တင်ထားတဲ့ ဓာတ်ပုံတွေထဲကနေ မျက်နှာဖုံးပုံကို ရွေးပေးပါ။",
  errorStoreUnconfigured:
    "အခုအချိန်မှာ ထုတ်ဝေမှုကို မသတ်မှတ်ရသေးပါဘူး။ နောက်မှ ထပ်ကြိုးစားကြည့်ပါ။",
  errorServer: "ဆာဗာမှာ ပြဿနာတစ်ခု ဖြစ်သွားပါတယ်။ ထပ်ကြိုးစားကြည့်ပါ။",
  errorFileTooLarge: "ဒီဖိုင်က ကြီးလွန်းနေပါတယ်။ ပိုသေးငယ်တဲ့ ဖိုင်ကို ရွေးပေးပါ။",
  errorUnsupportedType: "ဒီဖိုင် အမျိုးအစားကို မပံ့ပိုးထားပါဘူး။",
  errorInvalidUpload: "ဒီဖိုင်တင်မှုကို စလို့ မရပါဘူး။ ထပ်ကြိုးစားကြည့်ပါ။",
  errorManageNotFound:
    "ဒီစီမံခန့်ခွဲမှု လင့်ခ်က မမှန်ကန်တာ ဒါမှမဟုတ် ဆုတောင်းစာကို ဖျက်လိုက်တာ ဖြစ်နိုင်ပါတယ်။",
  errorUploadFailed: "မီဒီယာဖိုင် တင်တာ မအောင်မြင်ပါဘူး။ ထပ်ကြိုးစားကြည့်ပါ။",
  errorUploadUnconfigured:
    "အခုအချိန်မှာ ဖိုင်တင်မှုကို မသတ်မှတ်ရသေးပါဘူး။ နောက်မှ ထပ်ကြိုးစားကြည့်ပါ။",
  errorNetwork:
    "ဆာဗာနဲ့ ချိတ်ဆက်လို့ မရပါဘူး။ အင်တာနက်ချိတ်ဆက်မှုကို စစ်ပြီး ထပ်ကြိုးစားကြည့်ပါ။",
  errorGeneric: "တစ်ခုခု မှားယွင်းသွားပါတယ်။ ထပ်ကြိုးစားကြည့်ပါ။",
};

export const UI_COPY: Record<Locale, Partial<UiCopy>> = {
  en: EN_COPY,
  my: MY_COPY,
};

/** Returns complete English copy with any locale overrides merged on top. */
export function getUiCopy(locale: Locale): UiCopy {
  return { ...EN_COPY, ...(UI_COPY[locale] ?? {}) };
}

const OCCASION_LABEL_KEYS: Record<Occasion, keyof UiCopy> = {
  birthday: "occasionBirthday",
  anniversary: "occasionAnniversary",
  valentine: "occasionValentine",
  graduation: "occasionGraduation",
  friendship: "occasionFriendship",
  "just-because": "occasionJustBecause",
};

const SHARE_TITLE_KEYS: Record<Occasion, keyof UiCopy> = {
  birthday: "shareTitle",
  anniversary: "shareTitleAnniversary",
  valentine: "shareTitleValentine",
  graduation: "shareTitleGraduation",
  friendship: "shareTitleFriendship",
  "just-because": "shareTitleJustBecause",
};

export function getOccasionLabel(copy: UiCopy, occasion: Occasion): string {
  return copy[OCCASION_LABEL_KEYS[occasion]];
}

export function getShareTitleCopy(copy: UiCopy, occasion: Occasion): string {
  return copy[SHARE_TITLE_KEYS[occasion]];
}

/** Replaces `{name}`-style placeholders in UI copy. */
export function formatUiCopy(
  text: string,
  vars: Record<string, string | number> = {},
): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match,
  );
}
