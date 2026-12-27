import { usesVintageBooth } from "./booth/settings";
import { getMusicTrack } from "./music";
import type { Wish } from "./types";

export type JourneyPart = "photos" | "letter" | "friends" | "clip" | "flower" | "song";

type JourneyWish = Pick<
  Wish,
  | "photos"
  | "messageParagraphs"
  | "friendsWishes"
  | "videoUrl"
  | "musicId"
  | "musicUrl"
  | "songUrl"
  | "booth"
>;

export interface JourneyState {
  part: JourneyPart;
  photoRevealed: number;
  paragraph: number;
  friendsVisible: number;
}

export function resolveSongUrl(wish: JourneyWish): string | null {
  return (
    wish.musicUrl ??
    getMusicTrack(wish.musicId)?.url ??
    wish.songUrl ??
    null
  );
}

/** Available recipient parts in order; absent optional sections are skipped. */
export function journeyParts(wish: JourneyWish): JourneyPart[] {
  const parts: JourneyPart[] = [];
  if (wish.photos.length > 0) parts.push("photos");
  if (wish.messageParagraphs.length > 0) parts.push("letter");
  if ((wish.friendsWishes?.length ?? 0) > 0) parts.push("friends");
  if (wish.videoUrl) parts.push("clip");
  parts.push("flower");
  if (resolveSongUrl(wish)) parts.push("song");
  return parts;
}

function enterPart(state: JourneyState, part: JourneyPart): JourneyState {
  if (part === state.part) return state;
  if (part === "friends" && state.friendsVisible < 1) {
    return { ...state, part, friendsVisible: 1 };
  }
  return { ...state, part };
}

export function initialJourneyState(wish: JourneyWish): JourneyState {
  const part = journeyParts(wish)[0] ?? "flower";
  return {
    part,
    photoRevealed: 0,
    paragraph: 0,
    friendsVisible: part === "friends" ? 1 : 0,
  };
}

export function journeyNext(wish: JourneyWish, state: JourneyState): JourneyState {
  const parts = journeyParts(wish);
  const index = parts.indexOf(state.part);
  const nextPart = index >= 0 ? parts[index + 1] : undefined;
  const advancePart = () => (nextPart ? enterPart(state, nextPart) : state);

  switch (state.part) {
    case "photos":
      if (usesVintageBooth(wish)) {
        return state.photoRevealed < wish.photos.length
          ? { ...state, photoRevealed: wish.photos.length }
          : advancePart();
      }
      if (state.photoRevealed < wish.photos.length) {
        return { ...state, photoRevealed: state.photoRevealed + 1 };
      }
      return advancePart();
    case "letter":
      if (state.paragraph + 1 < wish.messageParagraphs.length) {
        return { ...state, paragraph: state.paragraph + 1 };
      }
      return advancePart();
    case "friends": {
      const total = wish.friendsWishes?.length ?? 0;
      if (state.friendsVisible < total) {
        return { ...state, friendsVisible: state.friendsVisible + 1 };
      }
      return advancePart();
    }
    default:
      return advancePart();
  }
}

/** Leave the photo step when its strip cannot load, without dropping photos. */
export function journeySkipPhotos(
  wish: JourneyWish,
  state: JourneyState,
): JourneyState {
  if (state.part !== "photos") return state;
  const complete =
    state.photoRevealed >= wish.photos.length
      ? state
      : { ...state, photoRevealed: wish.photos.length };
  return journeyNext(wish, complete);
}

export function journeyBack(wish: JourneyWish, state: JourneyState): JourneyState {
  const parts = journeyParts(wish);
  const index = parts.indexOf(state.part);
  const previousPart = index > 0 ? parts[index - 1] : undefined;
  const retreatPart = () =>
    previousPart ? enterPart(state, previousPart) : state;

  switch (state.part) {
    case "photos":
      if (usesVintageBooth(wish)) return state;
      if (state.photoRevealed > 0) {
        return { ...state, photoRevealed: state.photoRevealed - 1 };
      }
      return state;
    case "letter":
      if (state.paragraph > 0) {
        return { ...state, paragraph: state.paragraph - 1 };
      }
      return retreatPart();
    case "friends":
      if (state.friendsVisible > 1) {
        return { ...state, friendsVisible: state.friendsVisible - 1 };
      }
      return retreatPart();
    default:
      return retreatPart();
  }
}
