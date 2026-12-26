import type { Locale } from "./types";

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
  vibeLabel: string;
  wishLanguageLabel: string;
  messageHeading: string;
  messageDescription: string;
  messageLabel: string;
  messagePlaceholder: string;
  paragraphCount: string;
  starterHeading: string;
  starterButton: string;
  confirmReplace: string;
  confirmReplaceYes: string;
  cancel: string;
  photosHeading: string;
  photosDescription: string;
  photosLabel: string;
  choosePhotos: string;
  photosSelected: string;
  photoCoverLabel: string;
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
  reviewHeading: string;
  reviewDescription: string;
  summaryRecipient: string;
  summaryFrom: string;
  summaryVibe: string;
  summaryLanguage: string;
  summaryPhotos: string;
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
  createAnother: string;
  deletedMessage: string;
  deletedCreateLink: string;
  successTitle: string;
  successBody: string;
  savedTitle: string;
  savedBody: string;
  viewWish: string;
  shareLinkLabel: string;
  manageLinkLabel: string;
  keepManageSafe: string;
  manageTitle: string;
  manageEditing: string;
  manageViewLink: string;
  manageLoading: string;
  manageInvalidTitle: string;
  manageInvalidBody: string;
  manageErrorTitle: string;
  manageErrorBody: string;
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
  createTitle: "Create a birthday wish",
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
  vibeLabel: "Choose a vibe",
  wishLanguageLabel: "Wish language",
  messageHeading: "Write your letter",
  messageDescription: "Separate paragraphs with a blank line. You can start from a template and edit it.",
  messageLabel: "Your message",
  messagePlaceholder: "Write something from the heart...",
  paragraphCount: "{count} / {max} paragraphs",
  starterHeading: "Starter messages",
  starterButton: "Use starter {n}",
  confirmReplace: "Your message already has text. Replace it with this starter?",
  confirmReplaceYes: "Replace message",
  cancel: "Cancel",
  photosHeading: "Add your memories",
  photosDescription: "Choose 2 to 6 photos. They are compressed on your phone before uploading.",
  photosLabel: "Photos",
  choosePhotos: "Choose photos",
  photosSelected: "{count} / {max} photos",
  photoCoverLabel: "Cover {n}",
  remove: "Remove",
  clipLabel: "Short video clip (optional)",
  clipDescription: "Up to 15 seconds and 20 MB (MP4, WebM or MOV).",
  clipSelected: "Clip ready",
  chooseClip: "Choose a clip",
  musicHeading: "Pick a song",
  musicDescription: "Choose one of the built-in songs, or leave it silent.",
  noMusic: "No music",
  playPreview: "Play preview",
  pausePreview: "Pause preview",
  reviewHeading: "Ready to share?",
  reviewDescription: "Take a peek before you publish your surprise.",
  summaryRecipient: "For",
  summaryFrom: "From",
  summaryVibe: "Vibe",
  summaryLanguage: "Language",
  summaryPhotos: "Photos",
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
  createAnother: "Create another",
  deletedMessage: "Your wish has been deleted.",
  deletedCreateLink: "Create a new wish",
  successTitle: "Your wish is ready! ♥",
  successBody: "Send this unlisted link to {name} to share the surprise.",
  savedTitle: "Your changes are saved ♥",
  savedBody: "Your wish for {name} is updated. The share link has not changed.",
  viewWish: "View wish",
  shareLinkLabel: "Share link",
  manageLinkLabel: "Your secret manage link",
  keepManageSafe: "Keep your manage link safe — it is shown only once and lets you edit or delete this wish later.",
  manageTitle: "Manage your wish",
  manageEditing: "Editing {name}",
  manageViewLink: "View your wish →",
  manageLoading: "Loading your wish...",
  manageInvalidTitle: "This manage link isn't valid",
  manageInvalidBody:
    "The link may be mistyped, or this wish was deleted. Only the secret link from when the wish was created can open it.",
  manageErrorTitle: "Could not load your wish",
  manageErrorBody: "Something went wrong while loading your wish. Please try again.",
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

/** T6 fills in Burmese studio copy. */
export const UI_COPY: Record<Locale, Partial<UiCopy>> = {
  en: EN_COPY,
  my: {},
};

/** Returns complete English copy with any locale overrides merged on top. */
export function getUiCopy(locale: Locale): UiCopy {
  return { ...EN_COPY, ...(UI_COPY[locale] ?? {}) };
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
