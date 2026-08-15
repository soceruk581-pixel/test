import { Vazirmatn } from "next/font/google";
import "./globals.css";

const vazir = Vazirmatn({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"]
});

export const metadata = {
  title: "پنل مدیریت لایسنس‌یار",
  description: "مدیریت فروش لایسنس هوش مصنوعی"
};

export default function RootLayout({ children }) {
  return (
    <html lang="fa" dir="rtl" className={vazir.className}>
      <body className="min-h-screen bg-bg antialiased">{children}</body>
    </html>
  );
}
