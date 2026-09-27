import Link from "next/link";
import Image from "next/image";
import type { Video } from "@/lib/data";
import WorkStats from "@/components/WorkStats";

export default function VideoCard({ video }: { video: Video }) {
  return (
    <Link
      href={`/videos/${video.id}`}
      className="block bg-white rounded-xl shadow hover:shadow-md transition-shadow overflow-hidden"
    >
      <div className="relative">
        <Image
          src={video.coverImage}
          alt={video.title}
          width={600}
          height={338}
          className="w-full aspect-video object-cover"
        />
        <span className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
          {video.duration}
        </span>
      </div>
      <div className="p-4 sm:p-5">
        <h3 className="text-base sm:text-lg font-semibold text-gray-900 line-clamp-2 leading-snug">
          {video.title}
        </h3>
        <p className="text-xs sm:text-sm text-gray-600 mt-2 line-clamp-2 leading-relaxed">
          {video.description}
        </p>
        <div className="mt-3 pt-3 border-t border-gray-100">
          <WorkStats workId={video.id} />
        </div>
      </div>
    </Link>
  );
}
