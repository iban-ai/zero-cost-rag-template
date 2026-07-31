import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Github, Rocket, Linkedin } from "lucide-react";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Zero-Cost RAG AI",
  description: "A completely free local embeddings RAG architecture built by Ibán López.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-black">
        {children}
        
        {/* Persistent Social Attribution */}
        <div className="fixed bottom-6 right-6 flex items-center space-x-4 bg-white/5 border border-white/10 px-4 py-3 rounded-full backdrop-blur-md shadow-2xl z-50">
          <a href="https://github.com/iban-ai" target="_blank" rel="noopener noreferrer" className="text-white/50 hover:text-white transition-colors" title="Ibán's GitHub">
            <Github className="w-5 h-5" />
          </a>
          <a href="https://linkedin.com/in/ibanlopez" target="_blank" rel="noopener noreferrer" className="text-white/50 hover:text-white transition-colors" title="Ibán's LinkedIn">
            <Linkedin className="w-5 h-5" />
          </a>
          <a href="https://iban.ai" target="_blank" rel="noopener noreferrer" className="text-white/50 hover:text-white transition-colors" title="Ibán's Portfolio">
            <Rocket className="w-5 h-5" />
          </a>
        </div>
      </body>
    </html>
  );
}
