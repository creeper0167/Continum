import { SocialProvider } from "@/components/feed/SocialProvider";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <SocialProvider>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </SocialProvider>
  );
}
