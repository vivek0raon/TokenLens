import type { Metadata } from "next";
import "./globals.css";

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
  "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "TokenLens by Meterline — Free LLM Cost Optimizer",
  description:
    "Compare 18 models across 6 providers, model downgrades, prompt caching, batch pricing, and routing in 30 seconds. No login required.",
  openGraph: {
    title: "TokenLens by Meterline — Free LLM Cost Optimizer",
    description:
      "See what you spend today, which cheaper models match your quality bar, and your annual savings.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TokenLens by Meterline — Free LLM Cost Optimizer",
    description:
      "Deterministic LLM cost breakdown across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Groq.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
