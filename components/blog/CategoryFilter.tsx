'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface CategoryFilterProps {
  categories: string[];
}

export default function CategoryFilter({ categories }: CategoryFilterProps) {
  const pathname = usePathname();
  const isAllActive = pathname === '/blog';

  return (
    <div className="mb-8">
      <h2 className="text-lg font-semibold mb-4">Filter by Category</h2>
      
      <div className="flex flex-wrap gap-2">
        <Link
          href="/blog"
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            isAllActive
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          All Posts
        </Link>
        
        {categories.map((category) => {
          const categorySlug = category.toLowerCase();
          const isActive = pathname === `/blog/category/${categorySlug}`;
          
          return (
            <Link
              key={category}
              href={`/blog/category/${categorySlug}`}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {category}
            </Link>
          );
        })}
      </div>
    </div>
  );
}