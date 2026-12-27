import Link from "next/link";
import "./globals.css";

export const metadata = { title: "CloudWise", description: "Service-model and cost advisor" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <nav className="flex gap-6 border-b p-4 print:hidden">
          <Link href="/" className="font-bold">CloudWise</Link>
          <Link href="/compare">Compare</Link>
          <Link href="/how">How we decide</Link>
        </nav>
        <main className="mx-auto max-w-4xl p-4">{children}</main>
      </body>
    </html>
  );
}
