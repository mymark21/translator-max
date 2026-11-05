import MarkdownRenderer from '@/components/MarkdownRenderer';
import { BlogPost as BlogPostType } from '@/types/blog';
import AdSlot from '@/components/ads/AdSlot';
import AD_CONFIG from '@/lib/adConfig';

interface BlogPostProps {
  post: BlogPostType;
}

export default function BlogPost({ post }: BlogPostProps) {
  return (
    <div className="flex flex-col lg:flex-row gap-8 items-start">
    <article className="w-full lg:flex-1 min-w-0 max-w-4xl">
      {post.coverImage && (
        <img
          src={post.coverImage}
          alt={post.title}
          className="w-full h-64 md:h-96 object-cover rounded-lg mb-8"
        />
      )}
      
      <header className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold mb-4">{post.title}</h1>
        
        <div className="flex flex-wrap items-center gap-4 text-gray-600 mb-4">
          <time dateTime={post.date} className="text-sm">
            {new Date(post.date).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </time>
          
          <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
            {post.category}
          </span>
        </div>
        
        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <span key={tag} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-sm">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </header>
      
      <MarkdownRenderer content={post.content} className="prose prose-lg max-w-none" />
      {AD_CONFIG.PROVIDER === 'adsense' && (
        <AdSlot slot={AD_CONFIG.SLOTS.TRANSLATOR_AFTER_TOOL} minHeight={250} fixedHeight={250} className="my-8 lg:hidden" />
      )}
    </article>
      {AD_CONFIG.PROVIDER === 'adsense' && (
        <aside className="hidden lg:block w-full lg:w-[320px] shrink-0 lg:sticky lg:top-24">
          <AdSlot
            slot={AD_CONFIG.SLOTS.TRANSLATOR_DESKTOP_SIDEBAR}
            format="vertical"
            minHeight={600}
            responsive={false}
          />
        </aside>
      )}
    </div>
  );
}