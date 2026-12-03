import PublicLayout from "@/components/layout/PublicLayout";

export const metadata = {
  title: "Sertifikat - Unduh E-Certificate Peserta",
  description:
    "Cari nama lengkap Anda untuk mengunduh e-certificate resmi peserta Multimedia in Action (MIA) 2026.",
  openGraph: {
    title: "Sertifikat - Unduh E-Certificate Peserta | Multimedia in Action 2026",
    description:
      "Cari nama lengkap Anda untuk mengunduh e-certificate resmi peserta Multimedia in Action (MIA) 2026.",
  },
};

export default function SertifikatLayout({ children }) {
  return <PublicLayout>{children}</PublicLayout>;
}
