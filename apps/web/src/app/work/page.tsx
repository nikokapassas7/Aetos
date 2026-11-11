import { redirect } from "next/navigation";

// "My work" now lives on Home.
export default function WorkPage() {
  redirect("/");
}
