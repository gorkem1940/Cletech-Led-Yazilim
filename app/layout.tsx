import "@fontsource-variable/manrope/index.css";
import "./globals.css";
export const metadata = {
  title: "Cletech | LED Teklif Sistemi",
  description: "LED ekran ürün ve teklif yönetimi",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
