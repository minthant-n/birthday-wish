import type { Metadata } from "next";
import CreateWizard from "../../components/create/CreateWizard";

export const metadata: Metadata = {
  title: "Create a birthday wish — WishBooth",
};

export default function CreatePage() {
  return <CreateWizard />;
}
