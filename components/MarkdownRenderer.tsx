import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export default function MarkdownRenderer({ content, className = "prose prose-lg max-w-4xl text-gray-700" }: MarkdownRendererProps) {
  return (
    <div className={className}>
      <ReactMarkdown 
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={{
          // 自定义样式组件
          table: ({ children }) => (
            <div className="overflow-x-auto my-6">
              <table className="min-w-full divide-y divide-gray-200 border border-gray-300 rounded-lg shadow-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-gray-50">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="bg-white divide-y divide-gray-200">
              {children}
            </tbody>
          ),
          th: ({ children }) => (
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-200 last:border-r-0">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-6 py-4 text-sm text-gray-900 border-r border-gray-200 last:border-r-0 leading-relaxed">
              {children}
            </td>
          ),
          ul: ({ children }) => (
            <ul className="list-disc ml-6 space-y-3 my-6">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal ml-6 space-y-3 my-6">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="text-gray-700 leading-relaxed pl-2">
              {children}
            </li>
          ),
          p: ({ children }) => (
            <p className="mb-6 text-gray-700 leading-loose text-base">
              {children}
            </p>
          ),
          h1: ({ children }) => (
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mt-10 mb-6 leading-tight">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <div className="mt-12 mb-6">
              <h2 className="relative text-2xl md:text-3xl font-bold text-white px-6 py-4 rounded-lg bg-slate-800 shadow-lg">
                <span className="relative z-10">{children}</span>
              </h2>
            </div>
          ),
          h3: ({ children }) => (
            <h3 className="text-xl md:text-2xl font-semibold text-gray-900 mt-8 mb-4 border-l-4 border-indigo-500 pl-4 bg-gray-50 py-2 rounded-r-md">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-lg md:text-xl font-semibold text-gray-800 mt-6 mb-3">
              {children}
            </h4>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-gray-900 bg-yellow-100 px-1 rounded">
              {children}
            </strong>
          ),
          em: ({ children }) => (
            <em className="italic text-gray-700 font-medium">
              {children}
            </em>
          ),
          code: ({ children }) => (
            <code className="bg-gray-100 border border-gray-200 px-2 py-1 rounded text-sm font-mono text-indigo-700">
              {children}
            </code>
          ),
          pre: ({ children }) => (
            <pre className="bg-gray-900 text-gray-100 p-6 rounded-lg overflow-x-auto my-6 shadow-lg border border-gray-700">
              {children}
            </pre>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-indigo-500 bg-indigo-50 pl-6 pr-4 py-4 italic text-gray-700 my-6 rounded-r-lg shadow-sm">
              {children}
            </blockquote>
          ),
          a: ({ node, ...props }) => (
            <a {...props} className="text-indigo-600 hover:text-indigo-800 underline font-medium transition-colors duration-200" />
          ),
          hr: ({ node, ...props }) => (
            <hr {...props} className="my-8 border-gray-300 border-t-2" />
          ),
          img: ({ node, src, alt, ...props }) => {
            if (typeof src !== 'string' || !src.trim() || src.includes('example.com/')) {
              return null;
            }
            return (
              <img
                {...props}
                src={src}
                alt={alt || ''}
                loading="lazy"
                className="max-w-full h-auto rounded-lg my-4"
              />
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}