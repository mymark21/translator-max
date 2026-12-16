import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

function stripMarkdownNode<T extends { node?: unknown }>(props: T): Omit<T, 'node'> {
  const rest = { ...props };
  delete rest.node;
  return rest;
}

export default function MarkdownRenderer({ content, className = "max-w-4xl text-slate-700" }: MarkdownRendererProps) {
  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={{
          table: ({ children }) => (
            <div className="overflow-x-auto my-6 rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-slate-200 text-left">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-slate-50/80">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="bg-white divide-y divide-slate-200/80">
              {children}
            </tbody>
          ),
          th: ({ children }) => (
            <th className="px-4 sm:px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider border-r border-slate-200/80 last:border-r-0">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-4 sm:px-5 py-3.5 text-sm text-slate-700 border-r border-slate-200/80 last:border-r-0 leading-relaxed">
              {children}
            </td>
          ),
          ul: ({ children }) => (
            <ul className="list-disc ml-5 sm:ml-6 space-y-2 my-5 text-slate-600">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal ml-5 sm:ml-6 space-y-2 my-5 text-slate-600">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="text-slate-600 leading-relaxed text-[15px] sm:text-base pl-1">
              {children}
            </li>
          ),
          p: ({ children }) => (
            <p className="mb-4 text-slate-600 leading-relaxed text-[15px] sm:text-base">
              {children}
            </p>
          ),
          // Render markdown # headings as <h2> so the page keeps a single primary <h1>.
          h1: ({ children }) => (
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mt-8 mb-4 tracking-tight leading-snug">
              {children}
            </h2>
          ),
          h2: ({ children }) => (
            <h2 className="text-xl md:text-2xl font-bold text-slate-900 mt-10 mb-4 pb-2 border-b border-slate-200/80 tracking-tight">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-lg md:text-xl font-semibold text-slate-900 mt-7 mb-3">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-base md:text-lg font-semibold text-slate-800 mt-6 mb-2.5">
              {children}
            </h4>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-slate-900">
              {children}
            </strong>
          ),
          em: ({ children }) => (
            <em className="italic text-slate-700">
              {children}
            </em>
          ),
          code: ({ children }) => (
            <code className="bg-slate-100 border border-slate-200/80 px-1.5 py-0.5 rounded-md text-[13px] font-mono text-indigo-700">
              {children}
            </code>
          ),
          pre: ({ children }) => (
            <pre className="bg-slate-900 text-slate-100 p-5 rounded-xl overflow-x-auto my-6 border border-slate-800 text-sm leading-relaxed [&_code]:bg-transparent [&_code]:border-0 [&_code]:p-0 [&_code]:text-inherit [&_code]:rounded-none">
              {children}
            </pre>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-indigo-500 bg-slate-50/80 pl-4 sm:pl-5 pr-4 py-3 text-slate-600 my-6 rounded-r-lg">
              {children}
            </blockquote>
          ),
          a: (props) => (
            <a
              {...stripMarkdownNode(props)}
              className="text-indigo-600 hover:text-indigo-700 underline decoration-indigo-300 underline-offset-2 font-medium transition-colors"
            />
          ),
          hr: (props) => (
            <hr {...stripMarkdownNode(props)} className="my-8 border-slate-200" />
          ),
          img: ({ src, alt, ...props }) => {
            if (typeof src !== 'string' || !src.trim() || src.includes('example.com/')) {
              return null;
            }
            return (
              <img
                {...stripMarkdownNode(props)}
                src={src}
                alt={alt || ''}
                loading="lazy"
                className="max-w-full h-auto rounded-xl border border-slate-200 my-6"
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