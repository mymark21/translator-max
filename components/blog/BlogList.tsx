import Link from 'next/link';
import { BlogPost } from '@/types/blog';

interface BlogListProps {
  posts: BlogPost[];
}

export default function BlogList({ posts }: BlogListProps) {
  if (posts.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-600">No posts found.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <article key={post.slug} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
          {post.coverImage && (
            <img
              src={post.coverImage}
              alt={post.title}
              className="w-full h-48 object-cover"
            />
          )}
          
          <div className="p-6">
            <div className="flex items-center gap-4 text-sm text-slate-600 mb-3">
              <time dateTime={post.date}>{new Date(post.date).toLocaleDateString()}</time>
              <span className="px-2 py-1 bg-indigo-100 text-indigo-800 rounded text-xs">
                {post.category}
              </span>
            </div>
            
            <h2 className="text-xl font-semibold mb-3 line-clamp-2">
              <Link href={`/blog/${post.slug}`} className="hover:text-indigo-600 transition-colors">
                {post.title}
              </Link>
            </h2>
            
            {post.excerpt && (
              <p className="text-slate-600 mb-4 line-clamp-3">{post.excerpt}</p>
            )}
            
            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {post.tags.map((tag) => (
                  <span key={tag} className="px-2 py-1 bg-slate-100 text-slate-700 rounded text-xs">
                    {tag}
                  </span>
                ))}
              </div>
            )}
            
            <Link
              href={`/blog/${post.slug}`}
              className="text-indigo-600 hover:text-indigo-800 font-medium text-sm"
            >
              Read more →
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}