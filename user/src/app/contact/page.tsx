import { generatePageMetadata } from "@/lib/seo-metadata";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ContactFormClient from "@/components/common/ContactFormClient";

export const metadata = generatePageMetadata({
  title: 'Contact Us | Orouwan Home Decor',
  description: 'Get in touch with Orouwan - Premium home decor and bedsheet store. Contact us for inquiries, support, custom orders, and feedback.',
  canonicalPath: '/contact',
  type: 'website',
});

export default function ContactPage() {
  return (
    <>
      <Header forceSolid />
      <ContactFormClient />
      <Footer />
    </>
  );
}
