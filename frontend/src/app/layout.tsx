import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ReceptionAI — AI-Powered Business Chatbot",
  description:
    "Give your business an AI chatbot that answers customer questions from your own knowledge base.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
