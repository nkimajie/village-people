import { BRAND } from "@/config/brand";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-semibold">{BRAND.name}</h1>
      <p className="max-w-md">{BRAND.tagline}</p>
    </main>
  );
}
