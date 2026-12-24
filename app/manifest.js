export default function manifest() {
  return {
    id: "/",
    name: "MyCalc — Kalkulator Cepat dan Akurat",
    short_name: "MyCalc",
    description:
      "Kumpulan kalkulator praktis untuk keuangan, kesehatan, pendidikan, dan kebutuhan sehari-hari.",
    start_url: "/",
    scope: "/",
    lang: "id",
    theme_color: "#0d9488",
    background_color: "#f8fafa",
    display: "standalone",
    icons: [
      {
        src: "/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
