import { LIVE_EXAMPLE_SLUG } from "./examples";
import type { Wish } from "./types";

/**
 * Metadata-only fallback for the seeded Myat Noe wish. Its media lives in the
 * Supabase Storage bucket `wish-media` under `seed/myat-noe/` (uploaded by
 * `scripts/seed-myat-noe.mjs`), and the same content is stored as the row with
 * slug `myat-noe` in `public.wishes`. The fallback keeps `/w/myat-noe` working
 * even when the store is not configured (e.g. local-store smoke runs).
 */
const SEED_MEDIA_BASE =
  "https://otthqjvkinnxswoftjtz.supabase.co/storage/v1/object/public/wish-media/seed/myat-noe";

const seedPhoto = (name: string) => `${SEED_MEDIA_BASE}/${name}`;

/**
 * Fallback for the public sample wish behind "See live example". Its media and
 * row are seeded by `scripts/seed-sample-wish.mjs` under `sample/sample-wish/`.
 */
const SAMPLE_MEDIA_BASE =
  "https://otthqjvkinnxswoftjtz.supabase.co/storage/v1/object/public/wish-media/sample/sample-wish";

const samplePhoto = (name: string) => `${SAMPLE_MEDIA_BASE}/${name}`;

const SAMPLE_MESSAGE_PARAGRAPHS = [
  "Happy Birthday, Sofia! 🎂\n\nAnother year of you — another year of big laughs, late-night talks and the kind of little moments I never want to forget. I'm so glad the world got you.",
  "I hope this year brings you everything that makes you smile: slow mornings, spontaneous adventures, and people who love you as much as you deserve. Make a wish, blow out the candles, and let today be all about you.",
  "You deserve every ounce of happiness this world has to offer. Happy birthday, always. ✨",
];

export const SEED_WISHES: Record<string, Wish> = {
  [LIVE_EXAMPLE_SLUG]: {
    slug: LIVE_EXAMPLE_SLUG,
    vibe: "romantic",
    language: "en",
    occasion: "birthday",
    recipientName: "Sofia",
    senderName: "Alex",
    messageParagraphs: SAMPLE_MESSAGE_PARAGRAPHS,
    photos: [
      { url: samplePhoto("photo-1.jpg"), label: "make a wish", side: "left" },
      { url: samplePhoto("photo-2.jpg"), label: "flowers for you", side: "right" },
      { url: samplePhoto("photo-3.jpg"), label: "birthday magic", side: "center" },
    ],
    videoUrl: null,
    coverUrl: samplePhoto("photo-1.jpg"),
    booth: {
      style: "polaroid",
      paper: "rose",
      caption: "Our favorite memories",
      focus: [0.5, 0.5, 0.5],
      experience: "scrapbook",
    },
    musicId: "romantic-bloom",
    musicUrl: null,
    songUrl: null,
    createdAt: "2026-12-26T00:00:00.000Z",
    updatedAt: "2026-12-26T00:00:00.000Z",
  },
  "myat-noe": {
    slug: "myat-noe",
    vibe: "romantic",
    language: "en",
    occasion: "birthday",
    recipientName: "Myat Noe",
    senderName: "",
    messageParagraphs: [
      "Happy Birthday, Myat Noe! ✨\n\nSoft eyes, an independent spirit, and a heart as deep as the ocean. May your day be as beautifully serene and strong as you are. Happy Birthday.",
      "Wishing you the most beautiful day filled with love, laughter, and everything that makes you truly smile. Every pain and struggle you’ve overcome has only refined your strength, making you the incredibly amazing person you are today. May this journey ahead bring you endless joy, success, and unforgettable moments.",
      "Let the world fade into the background today; don't worry about the things around you, and just focus on celebrating your special day to the absolute fullest.",
      "You are a remarkable soul with so much light to offer, and I hope you receive all the love and kindness you so selflessly give to others. You deserve every ounce of happiness this world has to offer. ✨",
    ],
    photos: [
      { url: seedPhoto("photo-1.jpg"), label: "our memory", side: "left" },
      { url: seedPhoto("photo-2.jpg"), label: "sweet moments", side: "right" },
      { url: seedPhoto("photo-3.jpg"), label: "nostalgic", side: "center" },
    ],
    videoUrl: seedPhoto("video.mp4"),
    coverUrl: seedPhoto("cover.jpg"),
    musicId: null,
    songUrl:
      "https://res.cloudinary.com/dh3z96fyw/video/upload/v1781950890/2026-06-20_16-36-44_rxkrez.mp3",
    friendsWishes: [
      {
        name: "Myint Mon",
        message:
          "Happy Birthday, my dear. I’m really happy for all the memories we’ve made together. Some were amazing but as you know some are better kept as our little secrets. But honestly, those moments are what make our friendship special. Thanks for all the laughs and memories. Hope this year brings you lots of happiness and good things. Love you bby, yann chit tl nw 🫶",
        avatar: seedPhoto("avatars/myint-mon.png"),
      },
      {
        name: "Myat Aung",
        message:
          "Happy Birthday , my dear Snow 🎂🎉🎊May your day be filled with joy, laughter, and all the things you love. Wishing you endless happiness today and always.Luv u 🤍",
        avatar: seedPhoto("avatars/myat-aung.png"),
      },
      {
        name: "Aye Moe Saw",
        message:
          "Hapi birthday Sweetie🤍🎂I pray the best for you 💗I love you bby 😘🫶🏼",
        avatar: seedPhoto("avatars/aye-moe-saw.png"),
      },
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
};

export function getSeedWish(slug: string): Wish | null {
  return SEED_WISHES[slug] ?? null;
}
