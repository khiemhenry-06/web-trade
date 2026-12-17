import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { Shell } from "@/components/Shell";

export const metadata: Metadata = {
  title: "TradeMentor · Chart Lab",
  description:
    "Học phân tích biểu đồ với dữ liệu mô phỏng và giải thích từng nến. Learn to read financial charts.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className="dark">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
