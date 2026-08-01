import { MDXRemote } from "next-mdx-remote/rsc";

export default function MdxContent({ source }: { source: string }) {
  if (!source || !source.trim()) {
    return null;
  }

  return (
    <div className="prose-mdx text-gray-700">
      <MDXRemote source={source} />
    </div>
  );
}
