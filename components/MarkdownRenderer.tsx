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
    <div className={`${className} [overflow-wrap:anywhere]`}>
      <ReactMarkdown 
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={{
          // 自定义样式组件
          table: ({ children }) => (
            <div className="overflow-x-auto my-4 sm:my-6">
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
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-200 last:border-r-0 sm:px-6 sm:py-3">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3 py-2.5 text-sm text-gray-900 border-r border-gray-200 last:border-r-0 leading-relaxed sm:px-6 sm:py-4">
              {children}
            </td>
          ),
          ul: ({ children }) => (
            <ul className="list-disc ml-5 my-4 space-y-2 sm:ml-6 sm:my-6 sm:space-y-3">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal ml-5 my-4 space-y-2 sm:ml-6 sm:my-6 sm:space-y-3">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="text-gray-700 leading-relaxed pl-2">
              {children}
            </li>
          ),
          p: ({ children }) => (
            <p className="mb-4 text-base leading-relaxed text-gray-700 sm:mb-6 sm:leading-loose">
              {children}
            </p>
          ),
          h1: ({ children }) => (
            <h1 className="mt-6 mb-4 text-3xl font-bold leading-tight text-gray-900 sm:mt-10 sm:mb-6 md:text-4xl">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <div className="mt-8 mb-4 sm:mt-12 sm:mb-6">
              <h2 className="relative text-2xl md:text-3xl font-bold text-white px-6 py-4 rounded-lg bg-slate-800 shadow-lg">
                <span className="relative z-10">{children}</span>
              </h2>
            </div>
          ),
          h3: ({ children }) => (
            <h3 className="mt-6 mb-3 rounded-r-md border-l-4 border-indigo-500 bg-gray-50 py-2 pl-4 text-xl font-semibold text-gray-900 sm:mt-8 sm:mb-4 md:text-2xl">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="mt-5 mb-2 text-lg font-semibold text-gray-800 sm:mt-6 sm:mb-3 md:text-xl">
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
            <pre className="my-4 overflow-x-auto rounded-lg border border-gray-700 bg-gray-900 p-4 text-gray-100 shadow-lg sm:my-6 sm:p-6">
              {children}
            </pre>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-4 rounded-r-lg border-l-4 border-indigo-500 bg-indigo-50 py-3 pl-4 pr-3 italic text-gray-700 shadow-sm sm:my-6 sm:py-4 sm:pl-6 sm:pr-4">
              {children}
            </blockquote>
          ),
          a: ({ node, ...props }) => (
            <a {...props} className="text-indigo-600 hover:text-indigo-800 underline font-medium transition-colors duration-200 break-words" />
          ),
          img: ({ node, ...props }) => (
            // Translator descriptions are Markdown; without this an image wider
            // than the viewport makes the whole page scroll sideways on mobile.
            <img {...props} className="my-4 h-auto max-w-full rounded-lg sm:my-6" loading="lazy" />
          ),
          hr: ({ node, ...props }) => (
            <hr {...props} className="my-6 border-t-2 border-gray-300 sm:my-8" />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}