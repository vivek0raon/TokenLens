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

const themeScript = `
(function(){
  try {
    var t = localStorage.getItem('tokenlens_theme');
    if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-zinc-50 text-zinc-950 antialiased transition-colors duration-200 dark:bg-zinc-950 dark:text-zinc-50">
        {children}
      </body>
    </html>
  );
}
