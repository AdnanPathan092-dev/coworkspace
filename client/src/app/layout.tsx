import type { Metadata } from "next";
import { Inter, Montserrat } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/context/AuthContext";
import { Toaster } from "react-hot-toast";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat" });

export const metadata: Metadata = {
  title: "CoWorkSpace | Smart Workspace & Office Booking",
  description: "Book meeting rooms, private offices, and coworking desks instantly. The ultimate platform for flexible workspace management.",
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${montserrat.variable} font-sans antialiased`}>
        <Toaster position="bottom-right" />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            <Navbar />
            <main className="min-h-screen pt-20">
              {children}
            </main>

            <footer className="bg-muted py-12 px-6 border-t border-border">
              <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
                <div className="text-center md:text-left">
                  <h3 className="text-xl font-bold gradient-text mb-2">CoWorkSpace</h3>
                  <p className="text-muted-foreground text-sm max-w-sm">
                    Connecting companies and freelancers with premium workspaces worldwide.
                  </p>
                </div>
                <div className="flex gap-6 text-sm text-muted-foreground font-medium">
                  <a href="/search" className="hover:text-primary transition-colors">Find a Space</a>
                  <a href="/contact" className="hover:text-primary transition-colors">Contact Us</a>
                </div>
              </div>
              <div className="max-w-7xl mx-auto mt-8 pt-8 border-t border-border text-center text-sm text-muted-foreground">
                © {new Date().getFullYear()} CoWorkSpace Inc. All rights reserved.
              </div>
            </footer>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
