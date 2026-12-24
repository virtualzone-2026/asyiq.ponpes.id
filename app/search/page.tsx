import Link from 'next/link';
import { clientPublik } from '@/lib/sanity';
import { searchContent } from '@/lib/search';

export const metadata = { title: 'Pencarian', robots: { index: false } };

export default async function SearchPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim() || '';
  const results = query ? await searchContent(clientPublik, query).catch(() => null) : [];
  return (
    <section className="mx-auto max-w-3xl px-5 py-14">
      <h1 className="text-3xl font-bold tracking-tight text-emerald-950">Cari program dan artikel</h1>
      <form role="search" action="/search" className="my-7 flex gap-2">
        <input key={query} name="q" type="search" required defaultValue={query} aria-label="Kata kunci"
          className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3" />
        <button className="rounded-xl bg-emerald-800 px-5 font-semibold text-white">Cari</button>
      </form>
      {!results ? <p role="alert">Pencarian sedang terganggu. Silakan coba lagi.</p> : query && (
        <>
          <p className="break-words text-slate-600">{results.length} hasil untuk “{query}”</p>
          <ul className="divide-y divide-slate-200">
            {results.map(item => (
              <li key={item.id}>
                <Link href={`/${item.type === 'news' ? 'blog' : 'campaign'}/${encodeURIComponent(item.slug)}`}
                  className="group block py-6">
                  <span className="text-sm text-emerald-700">{item.type === 'news' ? 'Artikel' : 'Program donasi'}</span>
                  <h2 className="mt-1 text-xl font-semibold group-hover:underline">{item.title}</h2>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
