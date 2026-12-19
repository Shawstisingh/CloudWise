import "./globals.css";

export const metadata = {
  title: "CloudWise — Cloud Cost & Scaling Optimizer",
  description:
    "Cloud Computing Hackathon Problem 2 — ABES Cloud cost calculator, scaling simulator, and Neon PostgreSQL analytics dashboard.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
