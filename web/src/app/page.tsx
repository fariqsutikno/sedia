import { redirect } from "next/navigation";
import { modeSedia } from "@/lib/modeSedia";
import { Landing } from "./landing/Landing";

export default function Home() {
  if (modeSedia() !== "landing") redirect("/beranda");
  return <Landing />;
}
