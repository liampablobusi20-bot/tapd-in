import { redirect } from "next/navigation";

// People is the home screen. Links and sign-ins that point here land there.
export default function DashboardHome() {
  redirect("/dashboard/people");
}
