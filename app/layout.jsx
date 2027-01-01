import './style.css';
export const metadata = {
  title: 'Kukkaro | Book a cook at home',
  description: 'Choose your cuisines, plan a meal and preview a home cook visit with Kukkaro.',
};
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#fffaf6',
};
export default function Layout({ children }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
