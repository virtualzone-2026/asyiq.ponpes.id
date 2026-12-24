import type { MetadataRoute } from 'next';
import { clientPublik } from '@/lib/sanity';

const base = 'https://www.asyiq.ponpes.id';
export const revalidate = 600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes: MetadataRoute.Sitemap = ['', '/program', '/blog', '/tentang-kami', '/kontak',
    '/kalkulator', '/peta-situs', '/bantuan'].map(path => ({ url: base + path }));
  try {
    const items = await clientPublik.fetch<{_type: string; slug: string; _updatedAt: string}[]>(
      `*[_type in ["news", "program"] && defined(slug.current) && slug.current != ""]
        {_type, "slug": slug.current, _updatedAt}`
    );
    for (const item of items) {
      const section = item._type === 'news' ? 'blog' : 'campaign';
      routes.push({ url: `${base}/${section}/${encodeURIComponent(item.slug)}`, lastModified: item._updatedAt });
    }
  } catch {
    console.warn('Peta situs sementara hanya memuat halaman statis.');
  }
  return routes;
}
