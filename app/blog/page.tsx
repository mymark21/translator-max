import { Metadata } from 'next';
import { getAllPosts } from '@/lib/blog';
import BlogList from '@/components/blog/BlogList';
import CategoryFilter from '@/components/blog/CategoryFilter';
import AdSlot from '@/components/ads/AdSlot';
import { AD_CONFIG } from '@/lib/adConfig';
import { SITE_URL } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Blog - Translation Guides, AI Tips & Language Insights | Translator Max',
  description: 'Sharing translation tips, language learning insights, and AI tool experiences.',
  alternates: {
    canonical: `${SITE_URL}/blog`,
  },
  openGraph: {
    title: 'Blog - Translation Guides, AI Tips & Language Insights | Translator Max',
    description: 'Sharing translation tips, language learning insights, and AI tool experiences.',
    url: `${SITE_URL}/blog`,
    type: 'website',
  },
};

export default async function BlogPage() {
  const posts = await getAllPosts();
  const categories = [...new Set(posts.map(post => post.category))];

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Blog Posts</h1>
      
      <CategoryFilter categories={categories} />
      
      <BlogList posts={posts} />

      <AdSlot
        slot={AD_CONFIG.SLOTS.DIRECTORY_AFTER_LIST}
        format="auto"
        minHeight={100}
        className="mt-12 max-w-5xl mx-auto"
      />
    </div>
  );
}