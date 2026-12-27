import type { Metadata } from "next";
import MyWishes from "../../components/my-wishes/MyWishes";

export const metadata: Metadata = {
  title: "My wishes — WishBooth",
  robots: { index: false, follow: false },
};

export default function MyWishesPage() {
  return <MyWishes />;
}
