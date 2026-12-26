import type { Metadata } from "next";
import ManageWish from "../../../components/manage/ManageWish";

export const metadata: Metadata = {
  title: "Manage your wish — WishBooth",
  robots: { index: false, follow: false },
};

interface ManagePageProps {
  params: Promise<Record<string, string>>;
}

export default async function ManagePage({ params }: ManagePageProps) {
  const routeParams = await params;
  return <ManageWish manageToken={routeParams.token ?? ""} />;
}
