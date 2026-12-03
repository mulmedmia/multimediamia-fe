"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSearchCertificates } from "@/hooks/user-use-certificates";
import { Button } from "@/components/ui/button";
import {
  Award,
  Search,
  Download,
  ExternalLink,
  FileText,
  AlertCircle,
  X,
  UserCheck,
  Sparkles,
  Info,
} from "lucide-react";

const MIN_QUERY_LENGTH = 3;

function formatFileSize(bytes) {
  if (!bytes || !Number.isFinite(bytes)) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function SertifikatContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = (searchParams?.get("q") || "").trim();

  const [nameInput, setNameInput] = useState(initialQuery);
  const [appliedQuery, setAppliedQuery] = useState(
    initialQuery.length >= MIN_QUERY_LENGTH ? initialQuery : ""
  );
  const [validationError, setValidationError] = useState("");

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
  } = useSearchCertificates(appliedQuery);

  const certificates = data?.certificates || [];
  const meta = data?.meta || null;
  const hasSearched = appliedQuery.length >= MIN_QUERY_LENGTH;

  const handleSubmit = (e) => {
    e?.preventDefault();
    const trimmed = nameInput.trim();

    if (!trimmed) {
      setValidationError("Silakan masukkan nama lengkap Anda terlebih dahulu.");
      return;
    }

    if (trimmed.length < MIN_QUERY_LENGTH) {
      setValidationError(
        `Masukkan minimal ${MIN_QUERY_LENGTH} karakter nama untuk mulai mencari.`
      );
      return;
    }

    setValidationError("");
    setAppliedQuery(trimmed);
    router.replace(`/sertifikat?q=${encodeURIComponent(trimmed)}`, {
      scroll: false,
    });
  };

  const handleReset = () => {
    setNameInput("");
    setAppliedQuery("");
    setValidationError("");
    router.replace("/sertifikat", { scroll: false });
  };

  return (
    <main className="pt-24 sm:pt-28 pb-16 relative z-10">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl space-y-8 md:space-y-10">
        {/* Header Section */}
        <div className="text-center space-y-3 md:space-y-4 max-w-3xl mx-auto">
          <div className="mia-pill-badge mx-auto">
            <Award className="h-3.5 w-3.5 text-[#FED700]" />
            <span>E-Certificate Resmi MIA 2026</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#FFF9F5]">
            Unduh <span className="text-[#E01C20]">Sertifikat</span> Peserta
          </h1>

          <p className="text-sm sm:text-base md:text-lg text-[#AAB1BD] leading-relaxed">
            Masukkan <strong className="text-[#FFF9F5]">nama lengkap Anda</strong>{" "}
            (per individu, bukan nama tim) untuk menemukan dan mengunduh
            e-certificate Multimedia in Action (MIA) 2026 dalam format PDF.
          </p>
        </div>

        {/* Search Card */}
        <div className="mia-card p-6 md:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E01C20]/15 border border-[#E01C20]/30 flex items-center justify-center text-[#E01C20] flex-shrink-0">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-bold text-[#FFF9F5]">
                Cari Sertifikat Berdasarkan Nama
              </h2>
              <p className="text-xs md:text-sm text-[#AAB1BD]">
                Ketik nama lengkap sesuai pendaftaran peserta (minimal 3 karakter)
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#AAB1BD] pointer-events-none" />
              <input
                type="text"
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  if (validationError) setValidationError("");
                }}
                placeholder="Contoh: John Doe"
                maxLength={100}
                aria-label="Nama lengkap peserta"
                className="w-full h-12 bg-[#141824] border border-white/15 focus:border-[#E01C20] focus:ring-1 focus:ring-[#E01C20] rounded-xl pl-10 pr-10 text-sm text-[#FFF9F5] placeholder-[#99A1AF] outline-none transition-all"
              />
              {nameInput && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#AAB1BD] hover:text-[#FFF9F5] p-1 cursor-pointer transition-colors"
                  title="Hapus pencarian"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex gap-2 w-full sm:w-auto sm:shrink-0">
              <Button
                type="submit"
                disabled={isFetching}
                className="flex-1 sm:flex-none h-12 px-6 bg-[#E01C20] hover:bg-[#b01417] text-white font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md shadow-[#E01C20]/20"
              >
                <Search className="h-4 w-4" />
                <span>{isFetching ? "Mencari..." : "Cari Sertifikat"}</span>
              </Button>
              {hasSearched && (
                <Button
                  type="button"
                  onClick={handleReset}
                  variant="outline"
                  className="shrink-0 h-12 px-4 rounded-xl border-white/15 text-xs text-[#FFF9F5] hover:bg-white/10 cursor-pointer"
                >
                  Reset
                </Button>
              )}
            </div>
          </form>

          {validationError && (
            <div className="flex items-center gap-2 text-xs sm:text-sm text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-2.5">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>{validationError}</span>
            </div>
          )}
        </div>

        {/* Loading State */}
        {hasSearched && isLoading && (
          <div className="mia-card p-10 md:p-14 text-center space-y-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#E01C20]/15 border border-[#E01C20]/30">
              <div className="w-6 h-6 border-2 border-[#E01C20] border-t-transparent rounded-full animate-spin" />
            </div>
            <p className="text-sm sm:text-base text-[#AAB1BD]">
              Sedang mencari sertifikat atas nama{" "}
              <span className="text-[#FFF9F5] font-semibold">
                &quot;{appliedQuery}&quot;
              </span>
              ...
            </p>
          </div>
        )}

        {/* Error State */}
        {hasSearched && isError && !isLoading && (
          <div className="mia-card border-[#E01C20]/40 bg-[#E01C20]/10 p-6 md:p-8 flex items-start gap-4">
            <div className="p-2.5 bg-[#E01C20] rounded-xl text-white flex-shrink-0">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-base md:text-lg text-[#FFF9F5]">
                Gagal Memuat Data Sertifikat
              </h3>
              <p className="text-sm text-[#AAB1BD]">
                {error?.message ||
                  "Terjadi kendala saat mengambil data sertifikat. Silakan coba beberapa saat lagi."}
              </p>
            </div>
          </div>
        )}

        {/* Empty Result State */}
        {hasSearched && !isLoading && !isError && certificates.length === 0 && (
          <div className="mia-card border-dashed border-white/20 p-8 md:p-12 text-center space-y-5">
            <div className="w-14 h-14 bg-white/5 border border-white/10 text-[#AAB1BD] rounded-2xl flex items-center justify-center mx-auto">
              <Search className="h-7 w-7" />
            </div>
            <div className="space-y-1.5 max-w-lg mx-auto">
              <h3 className="text-xl font-bold text-[#FFF9F5]">
                Sertifikat Tidak Ditemukan
              </h3>
              <p className="text-sm text-[#AAB1BD] leading-relaxed">
                Tidak ditemukan sertifikat yang cocok dengan nama{" "}
                <span className="text-[#FFF9F5] font-semibold">
                  &quot;{appliedQuery}&quot;
                </span>
                . Coba ketik sebagian nama (misalnya nama depan atau nama
                belakang saja) untuk memastikan ejaan.
              </p>
            </div>
            <div className="bg-[#141824] border border-white/10 rounded-xl p-4 max-w-lg mx-auto text-xs text-[#AAB1BD] space-y-1.5 text-left">
              <p className="font-semibold text-[#FFF9F5] flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 text-[#FED700]" />
                <span>Nama masih tidak ditemukan atau ada kesalahan ejaan?</span>
              </p>
              <p>
                Hubungi panitia MIA 2026 melalui email{" "}
                <a
                  href="mailto:mia.upnvj@gmail.com"
                  className="text-[#FED700] hover:underline font-medium"
                >
                  mia.upnvj@gmail.com
                </a>{" "}
                atau kontak WhatsApp resmi UIA/WIA di bagian bawah halaman.
              </p>
            </div>
            <Button
              onClick={handleReset}
              variant="outline"
              size="sm"
              className="rounded-full border-white/15 text-xs text-[#FFF9F5] hover:bg-white/10 cursor-pointer"
            >
              Cari Nama Lain
            </Button>
          </div>
        )}

        {/* Results List */}
        {hasSearched && !isLoading && !isError && certificates.length > 0 && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#FFF9F5]">
                  Hasil Pencarian Sertifikat
                </h2>
                <p className="text-xs sm:text-sm text-[#AAB1BD]">
                  Menampilkan{" "}
                  <strong className="text-[#FFF9F5]">
                    {certificates.length}
                  </strong>
                  {meta?.totalMatches > certificates.length
                    ? ` dari ${meta.totalMatches}`
                    : ""}{" "}
                  sertifikat yang cocok untuk{" "}
                  <span className="text-[#FFF9F5] font-medium">
                    &quot;{appliedQuery}&quot;
                  </span>
                </p>
              </div>
            </div>

            {meta?.truncated && (
              <div className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3">
                <Info className="h-4 w-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>
                  Ditemukan {meta.totalMatches} nama yang mirip. Ketik nama
                  lengkap Anda dengan lebih spesifik agar sertifikat yang tepat
                  muncul di urutan teratas.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4">
              {certificates.map((cert) => {
                const readableSize = formatFileSize(cert.size);
                return (
                  <div
                    key={cert.id}
                    className="mia-card p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5 hover:border-[#E01C20]/50 transition-all duration-200"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#E01C20]/20 to-[#FED700]/15 border border-[#E01C20]/30 flex items-center justify-center text-[#FED700] flex-shrink-0">
                        <Award className="h-6 w-6" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <h3 className="text-lg sm:text-xl font-bold text-[#FFF9F5] break-words">
                          {cert.participant_name}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#FED700] font-medium">
                          {cert.certificate_title}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#99A1AF] pt-0.5">
                          <span className="inline-flex items-center gap-1 truncate max-w-full">
                            <FileText className="h-3.5 w-3.5 flex-shrink-0" />
                            <span className="truncate">{cert.file_name}</span>
                          </span>
                          {readableSize && (
                            <span className="px-2 py-0.5 rounded-full bg-[#1E2939] border border-white/10 text-[11px] text-[#AAB1BD]">
                              PDF • {readableSize}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-shrink-0">
                      <a
                        href={cert.preview_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-[#1E2939] hover:bg-[#273449] border border-white/15 text-xs sm:text-sm font-medium text-[#FFF9F5] transition-colors"
                      >
                        <ExternalLink className="h-4 w-4" />
                        <span>Lihat</span>
                      </a>
                      <a
                        href={cert.download_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#E01C20] hover:bg-[#b01417] text-xs sm:text-sm font-semibold text-white shadow-md shadow-[#E01C20]/25 transition-colors"
                      >
                        <Download className="h-4 w-4" />
                        <span>Unduh PDF</span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Guide Cards before user searches */}
        {!hasSearched && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            <div className="mia-card p-5 space-y-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#E01C20]/15 border border-[#E01C20]/30 flex items-center justify-center text-[#E01C20] font-bold text-sm">
                1
              </div>
              <h3 className="font-bold text-[#FFF9F5] text-base">
                Masukkan Nama Individu
              </h3>
              <p className="text-xs sm:text-sm text-[#AAB1BD] leading-relaxed">
                Ketik nama lengkap Anda sendiri (bukan nama tim). Setiap anggota
                tim memiliki sertifikat masing-masing.
              </p>
            </div>

            <div className="mia-card p-5 space-y-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#FED700]/15 border border-[#FED700]/30 flex items-center justify-center text-[#FED700] font-bold text-sm">
                2
              </div>
              <h3 className="font-bold text-[#FFF9F5] text-base">
                Periksa Nama Anda
              </h3>
              <p className="text-xs sm:text-sm text-[#AAB1BD] leading-relaxed">
                Pastikan nama pada hasil pencarian sesuai. Anda bisa klik tombol{" "}
                <strong className="text-[#FFF9F5]">Lihat</strong> untuk
                pratinjau sertifikat terlebih dahulu.
              </p>
            </div>

            <div className="mia-card p-5 space-y-2.5">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-sm">
                <Sparkles className="h-4 w-4" />
              </div>
              <h3 className="font-bold text-[#FFF9F5] text-base">
                Unduh Langsung (PDF)
              </h3>
              <p className="text-xs sm:text-sm text-[#AAB1BD] leading-relaxed">
                Klik <strong className="text-[#FFF9F5]">Unduh PDF</strong> untuk
                menyimpan e-certificate resolusi penuh ke perangkat Anda tanpa
                perlu login.
              </p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default function SertifikatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-[#06080C] text-[#FFF9F5]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2" />
            <p className="text-xs text-[#AAB1BD]">Memuat halaman sertifikat...</p>
          </div>
        </div>
      }
    >
      <SertifikatContent />
    </Suspense>
  );
}
