import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import MobileInit from "@/components/MobileInit";

export const metadata: Metadata = {
  title: "哲学小屋 · Philosophy Cabin",
  description:
    "一座把东西方哲学家装进抽屉的小屋——先展览、再对话、后应用。",
};

// 启动时(仅 Android / iOS 原生壳)配置状态栏


export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="app-body min-h-screen text-ink">
        <MobileInit />
        <Navbar />
        <main className="app-main mx-auto max-w-casket px-4 sm:px-8">{children}</main>
      </body>
    </html>
  );
}
