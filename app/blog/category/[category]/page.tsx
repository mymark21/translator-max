import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAllPosts } from '@/lib/blog';
import BlogList from '@/components/blog/BlogList';
import Breadcrumb from '@/components/blog/Breadcrumb';

interface Props {
  params: Promise<{ category: string }>;
}

export async function generateStaticParams() {
  const posts = await getAllPosts();
  const categories = [...new Set(posts.map(post => post.category))];

  return categories.map((category) => ({
    category: category.toLowerCase(),
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const categoryName = decodeURIComponent(category);
  const formattedCategory = categoryName.charAt(0).toUpperCase() + categoryName.slice(1);

  return {
    title: `${formattedCategory} - Translator Max Blog`,
    description: `Browse all ${formattedCategory.toLowerCase()} posts on Translator Max`,
  };
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const categoryName = decodeURIComponent(category);
  const posts = await getAllPosts();
  const categoryPosts = posts.filter(
    post => post.category.toLowerCase() === categoryName.toLowerCase()
  );

  if (categoryPosts.length === 0) {
    notFound();
  }

  const formattedCategory = categoryName.charAt(0).toUpperCase() + categoryName.slice(1);

  return (
    <div className="container mx-auto px-4 py-8">
      <Breadcrumb
        items={[
          { label: 'Blog', href: '/blog' },
          { label: formattedCategory, href: '' }
        ]}
      />

      <h1 className="text-3xl font-bold mb-8">{formattedCategory} Posts</h1>

      <BlogList posts={categoryPosts} />
    </div>
  );
}