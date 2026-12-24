'use client';

import { useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, Menu, Search, X } from 'lucide-react';

const navigation = [
  { href: '/', label: 'Beranda' },
  { href: '/program', label: 'Program Donasi' },
  { href: '/tentang-kami', label: 'Tentang Kami' },
  { href: '/blog', label: 'Artikel' },
  { href: '/kontak', label: 'Kontak' },
];

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;
    setMenuOpen(false);
    router.push(`/search?q=${encodeURIComponent(query)}`);
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-emerald-950/10 bg-white/95 shadow-[0_4px_24px_rgba(3,51,36,0.04)] backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" onClick={() => setMenuOpen(false)} className="flex min-w-0 shrink-0 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600" aria-label="Beranda Aasyiqul Qur'an">
          <Image src="/images/asyiq.png" alt="Pondok Pesantren Aasyiqul Qur'an" width={170} height={52} sizes="170px" className="h-auto max-h-12 w-auto max-w-[155px] object-contain sm:max-w-[170px]" loading="eager" />
        </Link>

        <nav className="hidden items-center gap-1 xl:flex" aria-label="Navigasi utama">
          {navigation.map(({ href, label }) => {
            const active = (href === '/program' && pathname.startsWith('/campaign/')) || pathname === href || (href !== '/' && pathname?.startsWith(`${href}/`));
            return (
              <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 ${active ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-800'}`}>
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <form onSubmit={handleSearchSubmit} role="search" className="relative hidden w-40 xl:block">
            <label htmlFor="site-search" className="sr-only">Cari program atau artikel</label>
            <input id="site-search" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} type="search" placeholder="Cari program..." className="w-full rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-4 pr-10 text-xs text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15" />
            <button type="submit" aria-label="Cari" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-slate-500 hover:text-emerald-700"><Search className="h-4 w-4" /></button>
          </form>
          <Link href="/program" onClick={() => setMenuOpen(false)} className="hidden items-center gap-2 rounded-full bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(6,95,70,0.16)] transition hover:bg-emerald-700 sm:inline-flex">
            Mulai Berdonasi <ArrowRight className="h-4 w-4" />
          </Link>
          <button type="button" aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'} aria-expanded={menuOpen} aria-controls="mobile-site-menu" onClick={() => setMenuOpen(open => !open)} className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-emerald-900 transition hover:bg-emerald-50 xl:hidden">
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-site-menu" className="max-h-[calc(100dvh-76px)] overflow-y-auto border-t border-slate-100 bg-white px-4 pb-5 pt-3 shadow-xl xl:hidden">
          <nav aria-label="Navigasi seluler" className="mx-auto flex max-w-7xl flex-col gap-1">
            {navigation.map(({ href, label }) => {
              const active = (href === '/program' && pathname.startsWith('/campaign/')) || pathname === href || (href !== '/' && pathname?.startsWith(`${href}/`));
              return <Link key={href} href={href} aria-current={active ? 'page' : undefined} onClick={() => setMenuOpen(false)} className={`rounded-xl px-4 py-3 text-sm font-semibold ${active ? 'bg-emerald-50 text-emerald-800' : 'text-slate-700 hover:bg-slate-50'}`}>{label}</Link>;
            })}
          </nav>
          <form onSubmit={handleSearchSubmit} role="search" className="mx-auto mt-4 flex max-w-7xl gap-2">
            <label htmlFor="mobile-site-search" className="sr-only">Cari program atau artikel</label>
            <input id="mobile-site-search" type="search" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} placeholder="Cari program atau artikel..." className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none focus:border-emerald-500" />
            <button type="submit" aria-label="Cari" className="rounded-xl bg-emerald-800 px-4 text-white"><Search className="h-5 w-5" /></button>
          </form>
          <Link href="/program" onClick={() => setMenuOpen(false)} className="mx-auto mt-3 flex max-w-7xl items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white sm:hidden">Donasi Sekarang <ArrowRight className="h-4 w-4" /></Link>
        </div>
      )}
    </header>
  );
}
