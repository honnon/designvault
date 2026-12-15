import type { Metadata } from "next";
import "./globals.css";
import "./light-theme.css";
import { ToastProvider } from "@/context/ToastContext";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { ThemeProvider } from "@/context/ThemeContext";
import ConstellationSky from "@/components/ConstellationSky";

export const metadata: Metadata = {
  title: "DESIGNVAULT — Sàn tài nguyên thiết kế số",
  description: "Sàn giao dịch tài nguyên thiết kế số dành cho nhà thiết kế và studio sáng tạo: UI Kit, mô hình 3D, phông chữ và ảnh mockup.",
  keywords: ["Tài nguyên thiết kế", "UI Kit", "Mô hình 3D", "Phông chữ", "Ảnh mockup", "Thiết kế giao diện", "Sàn tài nguyên"],
  openGraph: {
    title: "DESIGNVAULT — Sàn tài nguyên thiết kế số",
    description: "Nâng tầm quy trình thiết kế chuyên nghiệp với các bộ tài nguyên số độc quyền.",
    type: "website",
    locale: "vi_VN",
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" data-theme="dark" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.theme=localStorage.getItem('designvault-theme')==='light'?'light':'dark'}catch{}" }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Playfair+Display:ital,wght@0,400;0,600;0,700;0,900;1,400;1,700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-sans antialiased overflow-x-hidden selection:bg-[#6366F1] selection:text-[#FAFAFA]">
        <ConstellationSky />
        <ThemeProvider><ToastProvider>
          <AuthProvider>
            <CartProvider>
                <WishlistProvider>
                  {children}
              </WishlistProvider>
            </CartProvider>
          </AuthProvider>
        </ToastProvider></ThemeProvider>
      </body>
    </html>
  );
}
