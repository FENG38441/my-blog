import { MDXRemote } from "next-mdx-remote/rsc";
import rehypeHighlight from "rehype-highlight";

export default function MdxContent({ source }: { source: string }) {
  return (
    <div className="prose-mdx text-gray-700">
      <MDXRemote
        source={source}
        options={{
          mdxOptions: {
            rehypePlugins: [rehypeHighlight],
          },
        }}
      />
    </div>
  );
}
