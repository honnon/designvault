import type { Metadata } from "next";
import "./globals.css";
import "./light-theme.css";
import { ToastProvider } from "@/context/ToastContext";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { ThemeProvider } from "@/context/ThemeContext";

export const metadata: Metadata = {
  title: "DESIGNVAULT — Complete Digital Design Resource Marketplace",
  description: "Nền tảng mua bán tài nguyên thiết kế số độc quyền dành cho Designers, Creative Directors và Agencies. UI Kits, 3D Assets, Typography, Mockups.",
  keywords: ["Design Assets", "UI Kit", "3D Models", "Typography", "Mockups", "Thiết Kế Giao Diện", "Tài Nguyên Thiết Kế", "Marketplace"],
  openGraph: {
    title: "DESIGNVAULT — Complete Digital Design Resource Marketplace",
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
      <body className="bg-[#08080A] text-[#FAFAFA] font-sans antialiased overflow-x-hidden selection:bg-[#6366F1] selection:text-[#FAFAFA]">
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
