import type { Wish } from "./types";

export const SEED_WISHES: Record<string, Wish> = {
  "myat-noe": {
    slug: "myat-noe",
    vibe: "romantic",
    language: "en",
    recipientName: "Myat Noe",
    senderName: "",
    messageParagraphs: [
      "Happy Birthday, Myat Noe! ✨\n\nSoft eyes, an independent spirit, and a heart as deep as the ocean. May your day be as beautifully serene and strong as you are. Happy Birthday.",
      "Wishing you the most beautiful day filled with love, laughter, and everything that makes you truly smile. Every pain and struggle you’ve overcome has only refined your strength, making you the incredibly amazing person you are today. May this journey ahead bring you endless joy, success, and unforgettable moments.",
      "Let the world fade into the background today; don't worry about the things around you, and just focus on celebrating your special day to the absolute fullest.",
      "You are a remarkable soul with so much light to offer, and I hope you receive all the love and kindness you so selflessly give to others. You deserve every ounce of happiness this world has to offer. ✨",
    ],
    photos: [
      { url: "/seed/myat-noe/photo-1.jpg", label: "our memory", side: "left" },
      { url: "/seed/myat-noe/photo-2.jpg", label: "sweet moments", side: "right" },
      { url: "/seed/myat-noe/photo-3.jpg", label: "nostalgic", side: "center" },
    ],
    videoUrl: "/seed/myat-noe/video.mp4",
    coverUrl: "/seed/myat-noe/cover.jpg",
    musicId: null,
    songUrl:
      "https://res.cloudinary.com/dh3z96fyw/video/upload/v1781950890/2026-06-20_16-36-44_rxkrez.mp3",
    friendsWishes: [
      {
        name: "Myint Mon",
        message:
          "Happy Birthday, my dear. I’m really happy for all the memories we’ve made together. Some were amazing but as you know some are better kept as our little secrets. But honestly, those moments are what make our friendship special. Thanks for all the laughs and memories. Hope this year brings you lots of happiness and good things. Love you bby, yann chit tl nw 🫶",
        avatar: "/seed/myat-noe/avatars/myint-mon.png",
      },
      {
        name: "Myat Aung",
        message:
          "Happy Birthday , my dear Snow 🎂🎉🎊May your day be filled with joy, laughter, and all the things you love. Wishing you endless happiness today and always.Luv u 🤍",
        avatar: "/seed/myat-noe/avatars/myat-aung.png",
      },
      {
        name: "Aye Moe Saw",
        message:
          "Hapi birthday Sweetie🤍🎂I pray the best for you 💗I love you bby 😘🫶🏼",
        avatar: "/seed/myat-noe/avatars/aye-moe-saw.png",
      },
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
};

export function getSeedWish(slug: string): Wish | null {
  return SEED_WISHES[slug] ?? null;
}
