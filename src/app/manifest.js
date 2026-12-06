export default function manifest() {
  return {
    name: "RYDORA — Ride booking & fare negotiation",
    short_name: "RYDORA",
    description:
      "Book a ride at a fare you choose. Verified drivers, live tracking, transparent commission and driver wallets.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#ffffff",
    theme_color: "#164e63",
    lang: "en",
    dir: "ltr",
    categories: ["travel", "transport", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Book a ride", short_name: "Book", url: "/app/book", description: "Create a new ride request" },
      { name: "My rides", short_name: "Rides", url: "/app/history", description: "View ride history" },
      { name: "Driver panel", short_name: "Driver", url: "/driver", description: "Open the driver dashboard" },
    ],
  };
}
