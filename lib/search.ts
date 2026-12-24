import type { SanityClient } from '@sanity/client';

interface Result {
  id: string;
  type: 'news' | 'program';
  slug: string;
  title: string;
}

export function searchContent(client: SanityClient, query: string) {
  return client.fetch<Result[]>(`*[_type in ["news", "program"] &&
    defined(slug.current) && slug.current != "" && title match $keyword]
    | order(_createdAt desc) {
      "id": _id, "type": _type, "slug": slug.current, title,
      "category": coalesce(category->title, category), publishedAt, _createdAt
    }`, { keyword: `*${query.trim()}*` });
}
