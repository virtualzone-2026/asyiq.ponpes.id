import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BookOpen, HeartHandshake, ShieldCheck, Sparkles } from 'lucide-react';

export default function Hero() {
  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden bg-gradient-to-b from-[#f1f8f3] via-white to-white pb-8 pt-7 md:pb-10 md:pt-10">
      <div className="relative site-width overflow-hidden rounded-[28px] bg-[#062c21] shadow-[0_25px_70px_rgba(5,55,39,0.16)] sm:rounded-[36px]">
        <Image src="/images/hero-bg.png" alt="Lingkungan dan kegiatan Pondok Pesantren Aasyiqul Qur'an" fill preload sizes="(max-width: 767px) calc(100vw - 32px), (max-width: 1152px) calc(100vw - 96px), 1056px" className="object-cover object-[center_center]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#052a20]/95 via-[#052a20]/85 to-[#052a20]/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#041a14]/50 via-transparent to-transparent" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative z-10 flex min-h-[570px] items-center px-6 py-16 sm:px-10 md:min-h-[630px] md:px-14 lg:px-14">
          <div className="min-w-0 max-w-[680px]">
            <div className="mb-7 inline-flex max-w-full items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.13em] text-emerald-100 backdrop-blur-md sm:text-xs">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
              Pendidikan Qur’ani • Kebaikan Berkelanjutan
            </div>
            <h1 id="hero-heading" className="max-w-[680px] text-[clamp(1.85rem,8.4vw,4.5rem)] font-bold leading-[1.07] tracking-[-0.055em] text-white">
              Bersama membina generasi <span className="text-[#b9e6b5]">pencinta <span className="whitespace-nowrap">Al-Qur’an.</span></span>
            </h1>
            <p className="mt-6 max-w-[570px] text-base leading-8 text-emerald-50/85 sm:text-lg">
              Bersama Pondok Pesantren Aasyiqul Qur’an, hadirkan pendidikan bermakna bagi santri melalui infak, sedekah, zakat, dan wakaf yang penuh keberkahan.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/program" className="group inline-flex min-h-13 items-center justify-center gap-3 rounded-full bg-[#d8ed9f] px-7 py-3.5 text-sm font-bold text-[#183b26] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-[#e4f4b7]">
                <HeartHandshake className="h-5 w-5" /> Salurkan Kebaikan <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link href="/tentang-kami" className="inline-flex min-h-13 items-center justify-center gap-2 rounded-full border border-white/35 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20">
                <BookOpen className="h-4 w-4" /> Kenali Pesantren
              </Link>
            </div>
            <div className="mt-11 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/20 pt-6 text-xs font-medium text-white/85">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#d8ed9f]" /> Dukungan untuk pendidikan santri</span>
              <span className="inline-flex items-center gap-2"><Sparkles className="h-4 w-4 text-[#d8ed9f]" /> Bersama menebar manfaat</span>
            </div>
          </div>
        </div>
        <div className="absolute bottom-7 right-7 hidden max-w-[230px] rounded-2xl border border-white/20 bg-white/10 p-5 text-white shadow-xl backdrop-blur-lg xl:block">
          <BookOpen className="mb-3 h-7 w-7 text-[#d8ed9f]" />
          <p className="text-sm font-bold">Berbagi untuk masa depan</p>
          <p className="mt-2 text-xs leading-5 text-white/75">Setiap dukungan berarti bagi perjalanan belajar dan tumbuhnya para santri.</p>
        </div>
      </div>
    </section>
  );
}
