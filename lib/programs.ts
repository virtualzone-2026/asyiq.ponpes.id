import { createClient } from '@sanity/client';

const client = createClient({
  projectId:
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'lsnco71s',

  dataset:
    process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',

  apiVersion: '2026-01-01',

  useCdn: false,

  token:
    process.env.SANITY_API_READ_TOKEN ||
    process.env.SANITY_API_WRITE_TOKEN ||
    undefined,
});

function safeNumber(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === 'string') {
    const number = Number(
      value.replace(/[^\d.-]/g, '')
    );

    return Number.isFinite(number) ? number : 0;
  }

  return 0;
}

function formatRupiah(value: number): string {
  return `Rp ${value.toLocaleString('id-ID')}`;
}

export async function getPrograms() {
    const query = `
      *[_type == "program" && defined(slug.current) && slug.current != ""] | order(_createdAt desc) {
        _id,
        "id": _id,
        "slug": slug.current,
        title,
        category,
        "image": image.asset->url,
        collectedRaw,
        targetAmount,
        "donorsCount": count(donors)
      }
    `;

    const programs = await client.fetch<{ _id: string; slug: string; title: string; category?: string; image?: string; collectedRaw?: number; targetAmount?: number; donorsCount?: number }[]>(
      query,
      {},
      {
        cache: 'no-store',
      }
    );

    return programs.map((program) => {
      const collectedRaw = safeNumber(
        program.collectedRaw
      );

      const targetAmount =
        safeNumber(program.targetAmount) ||
        50000000;

      return {
        id: program._id,
        _id: program._id,

        slug: program.slug || '',

        title:
          program.title || 'Program Donasi',

        category:
          program.category || 'Kemanusiaan',

        image:
          program.image ||
          '/images/og-banner.jpg',

        collected:
          formatRupiah(collectedRaw),

        collectedRaw,

        target:
          formatRupiah(targetAmount),

        targetAmount,

        donorsCount: safeNumber(program.donorsCount),
      };
    });

}
