import { redirect } from "next/navigation";
import { generatePageMetadata } from "@/lib/seo-metadata";

export const metadata = generatePageMetadata({
  title: 'Collections | Orouwan',
  description: 'Browse all Orouwan collections - Premium home decor, luxury bedding, and handblock printed bedsheets.',
  canonicalPath: '/collections',
  type: 'website',
});

// /collections → redirect to /collections/all
export default function CollectionsIndexPage() {
  redirect("/collections/all");
}
