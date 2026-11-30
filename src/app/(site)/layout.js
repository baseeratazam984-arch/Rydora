import SiteChrome from "@/components/site/SiteChrome";
import { getPublicSettings } from "@/lib/settings";

export default async function SiteLayout({ children }) {
  let support = null;
  try {
    const settings = await getPublicSettings();
    support = settings.support;
  } catch {
    support = null;
  }

  return <SiteChrome support={support}>{children}</SiteChrome>;
}
