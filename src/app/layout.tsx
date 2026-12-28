import "@fontsource-variable/inter/index.css";
import "./globals.css";
export const metadata = {
  title: "KnowledgeHub AI",
  description:
    "Search policies, ask questions and turn company knowledge into action.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
