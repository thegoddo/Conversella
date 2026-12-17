import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

// Static builds need this said out loud, even though nothing here changes.
export const dynamic = "force-static";

/** Used when someone adds the app to their home screen. */
export default function manifest(): MetadataRoute.Manifest {
  const icon = { src: "/icon-512.png", sizes: "512x512", type: "image/png" } as const;
  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#1c77c3",
    categories: ["education"],
    icons: [
      { ...icon, purpose: "any" },
      { ...icon, purpose: "maskable" },
    ],
  };
}
