import photo1 from "../assets/photos/first1.jpeg";
import photo2 from "../assets/photos/second.jpeg";
import photo3 from "../assets/photos/third.jpg";
import lilyBg from "../assets/photos/flrc_yrpw_161128.jpg";
import birthdayVideo from "../assets/video/ides2.mp4";
import avatarMyintMon from "../assets/photos/myintmon.png";
import avatarMyatAung from "../assets/photos/myataung.png";
import avatarAyeMoeSaw from "../assets/photos/ayemoe.png";
import coverImage from "../assets/cover.jpg";

/** Edit names & messages here before deploy */
export const recipientName = "Myat Noe";

export const photoData = [
  {
    src: photo1,
    side: "left",
    label: "our memory",
    tapHint: "♥",
  },
  {
    src: photo2,
    side: "right",
    label: "sweet moments",
    tapHint: "♥",
  },
  {
    src: photo3,
    side: "center",
    label: "nostalgic ",
    tapHint: "♥",
  },
];

export const messageParagraphs = [
  `Happy Birthday, ${recipientName}! ✨

Soft eyes, an independent spirit, and a heart as deep as the ocean. May your day be as beautifully serene and strong as you are. Happy Birthday.`,

  `Wishing you the most beautiful day filled with love, laughter, and everything that makes you truly smile. Every pain and struggle you’ve overcome has only refined your strength, making you the incredibly amazing person you are today. May this journey ahead bring you endless joy, success, and unforgettable moments.`,

  `Let the world fade into the background today; don't worry about the things around you, and just focus on celebrating your special day to the absolute fullest.`,

  `You are a remarkable soul with so much light to offer, and I hope you receive all the love and kindness you so selflessly give to others. You deserve every ounce of happiness this world has to offer. ✨`,
];

export const friendsWishes = [
  {
    name: "Myint Mon",
    message:
      "Happy Birthday, my dear. I’m really happy for all the memories we’ve made together. Some were amazing but as you know some are better kept as our little secrets. But honestly, those moments are what make our friendship special. Thanks for all the laughs and memories. Hope this year brings you lots of happiness and good things. Love you bby, yann chit tl nw 🫶",
    avatar: avatarMyintMon,
  },
  {
    name: "Myat Aung",
    message:
      "Happy Birthday , my dear Snow 🎂🎉🎊May your day be filled with joy, laughter, and all the things you love. Wishing you endless happiness today and always.Luv u 🤍",
    avatar: avatarMyatAung,
  },
  {
    name: "Aye Moe Saw",
    message:
      "Hapi birthday Sweetie🤍🎂I pray the best for you 💗I love you bby 😘🫶🏼",
    avatar: avatarAyeMoeSaw,
  },
  {
    name: "Lina",
    message:
      "Your smile heals so many days. Happy birthday — here's to more giggles, late-night talks, and cozy moments together. ❤️",
    avatar: null,
  },
  {
    name: "Noah",
    message:
      "Celebrating you today and always. Keep shining — the world is better with you in it. Big hugs! 🤗",
    avatar: null,
  },
];

export const songUrl = "https://res.cloudinary.com/dh3z96fyw/video/upload/v1781950890/2026-06-20_16-36-44_rxkrez.mp3";
export { coverImage };
export const lilyBgImage = lilyBg;
export const videoSrc = birthdayVideo;

/** Add birthday-track.mp3 to src/assets/audio/ then uncomment: */
// import birthdayTrack from '../assets/audio/birthday-track.mp3';
// export const audioSrc = birthdayTrack;
export const audioSrc = null;
