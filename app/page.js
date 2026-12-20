import HomePage from "@/components/pages/HomePage";
import Script from "next/script";

export const metadata = {
  title: "MyCalc — Kalkulator Cepat dan Akurat",
  description:
    "MyCalc adalah rangkaian kalkulator untuk keuangan, kesehatan, dan penghitungan sehari-hari.",
  openGraph: {
    title: "MyCalc — Kalkulator Cepat dan Akurat",
    description:
      "MyCalc adalah rangkaian kalkulator untuk keuangan, kesehatan, dan penghitungan sehari-hari.",
    type: "website",
    locale: "id_ID",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "MyCalc — Kalkulator Cepat dan Akurat",
  url: "https://mycalc.id/kalkulator/bmi",
  applicationCategory: "HealthApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0" },
};

export default function HomePageRoute() {
  return (
    <>
      <Script
        id="json-ld"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        type="application/ld+json"
      />
      <HomePage />
    </>
  );
}
