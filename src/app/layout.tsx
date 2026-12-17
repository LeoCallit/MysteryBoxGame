import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ZBA 篮球盲盒选秀夜 · Mystery Box Draft Live",
  description:
    "20位篮球运动员盲盒约战分队秀：4个5星、4个4星、8个3星、4个2星。双队长在线约战，多人实时观战拆盲盒，一键生成分队海报。",
};

export const viewport: Viewport = {
  themeColor: "#050811",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="dark">
      <body className="arena-bg min-h-screen font-sans text-slate-100 antialiased selection:bg-amber-500/30 selection:text-amber-200">
        {children}
      </body>
    </html>
  );
}
