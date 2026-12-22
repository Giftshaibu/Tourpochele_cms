import Desk from "./desk";
export const dynamic = "force-dynamic";
export default function Page() {
  const demo =
    process.env.DEMO_MODE === "yes" ||
    (!process.env.VERCEL &&
      !process.env.DATABASE_URL &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL);
  return <Desk demo={demo} />;
}
