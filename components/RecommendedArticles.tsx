import Image from "next/image";
import Link from "next/link";

export interface RecommendItem {
  slug: string;
  title: string;
  coverImage?: string;
  date?: string;
}

export default function RecommendedArticles({
  items,
  heading,
}: {
  items: RecommendItem[];
  heading: string;
}) {
  if (items.length === 0) return null;

  return (
    <div className="rounded-xl border border-gray-200 dark:border-[#3B3B3B] bg-white dark:bg-[#1F1F1F] p-4">
      <h3 className="text-sm font-bold text-gray-900 dark:text-[#F5F5F5] mb-3">
        {heading}
      </h3>
      <div className="space-y-3">
        {items.map((a) => (
          <Link
            key={a.slug}
            href={`/works/articles/${a.slug}`}
            className="flex gap-3 group"
          >
            <div className="relative w-16 h-12 shrink-0 rounded-md overflow-hidden bg-gray-100 dark:bg-[#2C2C2C]">
              {a.coverImage && (
                <Image
                  src={a.coverImage}
                  alt=""
                  fill
                  unoptimized
                  className="object-cover"
                  sizes="64px"
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium leading-snug text-gray-800 dark:text-[#E8E8E8] line-clamp-2 group-hover:text-primary transition-colors">
                {a.title}
              </p>
              {a.date && (
                <span className="text-[11px] text-gray-500 dark:text-[#ADADAD]">
                  {a.date}
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
