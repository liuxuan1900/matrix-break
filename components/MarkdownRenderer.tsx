import React from 'react';
import ReactMarkdown from 'react-markdown';

interface MarkdownRendererProps {
  content: string;
  isUser: boolean;
}

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, isUser }) => {
  return (
    <div className={`prose prose-invert max-w-none ${isUser ? 'text-[#33ff33]' : 'text-[#33ff33]'}`}>
      <ReactMarkdown
        components={{
          // Override standard elements to fit the 8-bit theme
          h1: ({node, ...props}) => <h1 className="text-xl font-bold uppercase border-b-2 border-[#33ff33] mb-4 mt-2" {...props} />,
          h2: ({node, ...props}) => <h2 className="text-lg font-bold uppercase mb-3 mt-4" {...props} />,
          h3: ({node, ...props}) => <h3 className="text-lg font-bold mb-2 mt-3" {...props} />,
          p: ({node, ...props}) => <p className="mb-4 leading-relaxed tracking-wider" {...props} />,
          ul: ({node, ...props}) => <ul className="list-disc pl-6 mb-4 marker:text-[#33ff33]" {...props} />,
          ol: ({node, ...props}) => <ol className="list-decimal pl-6 mb-4 marker:text-[#33ff33]" {...props} />,
          li: ({node, ...props}) => <li className="pl-1 mb-1" {...props} />,
          code: ({node, className, children, ...props}) => {
             const match = /language-(\w+)/.exec(className || '');
             const isInline = !match && !String(children).includes('\n');
             return isInline ? (
                <code className="bg-[#33ff33]/20 px-1 py-0.5 rounded text-[#33ff33]" {...props}>{children}</code>
             ) : (
                <div className="border-2 border-[#33ff33] bg-[#000] p-4 my-4 overflow-x-auto relative">
                    <div className="absolute top-0 right-0 bg-[#33ff33] text-black px-2 text-xs font-bold uppercase">
                        {match ? match[1] : 'CODE'}
                    </div>
                   <code className="block font-mono text-sm whitespace-pre" {...props}>
                      {children}
                   </code>
                </div>
             )
          },
          blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-[#33ff33] pl-4 italic opacity-80 my-4" {...props} />,
          a: ({node, ...props}) => <a className="underline decoration-dotted hover:bg-[#33ff33] hover:text-black transition-colors" {...props} />,
          table: ({node, ...props}) => <div className="overflow-x-auto my-4"><table className="border-collapse border-2 border-[#33ff33] w-full text-left" {...props} /></div>,
          th: ({node, ...props}) => <th className="border border-[#33ff33] p-2 bg-[#33ff33]/20 font-bold uppercase" {...props} />,
          td: ({node, ...props}) => <td className="border border-[#33ff33] p-2" {...props} />,
          hr: ({node, ...props}) => <hr className="border-[#33ff33] border-dashed my-6" {...props} />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownRenderer;