import type { Metadata } from "next";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./globals.css";
import Header from "@/components/navigation";
import Brand from "@/components/brand";

export const metadata: Metadata = {
  title: { default: "CampusPass · CUI events", template: "%s · CampusPass" },
  description: "Find campus events at COMSATS University Islamabad and reserve your seats.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <Header />
        <main className="flex flex-1 flex-col">{children}</main>
        <footer>
          <div className="wrap flex flex-col gap-3 items-center justify-between sm:flex-row">
            <Brand />
            <p>
              Majid Farooq Qureshi <span className="mx-2 text-slate-400">/</span> FA23-BCS-045
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
