import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function MdxContent({ source }: { source: string }) {
  if (!source || !source.trim()) {
    return null;
  }

  return (
    <div className="prose-mdx text-gray-700">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          img: ({ src, alt, ...props }) => (
            <img src={src} alt={alt} loading="lazy" {...props} />
          ),
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
