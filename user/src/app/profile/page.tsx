import { generatePageMetadata } from "@/lib/seo-metadata";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ProfileClient from "@/components/common/ProfileClient";

export const metadata = generatePageMetadata({
  title: 'My Account | Orouwan',
  description: 'Manage your Orouwan account, view orders, update addresses, and track deliveries.',
  canonicalPath: '/profile',
  robots: { index: false, follow: false }, // Don't index user profile
});

export default function ProfilePage() {
  return (
    <>
      <Header forceSolid />
      <ProfileClient />
      <Footer />
    </>
  );
}
