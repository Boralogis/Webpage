import { redirect } from "next/navigation";
import { isAuthenticated } from "@/lib/auth";
import { getContent } from "@/lib/content";
import AdminEditor from "./AdminEditor";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authed = await isAuthenticated();
  if (!authed) {
    redirect("/bora-cms-9x7k2p/gate-4m8q");
  }

  const initialContent = await getContent();
  return <AdminEditor initialContent={initialContent} />;
}
