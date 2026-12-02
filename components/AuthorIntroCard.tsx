import Image from "next/image";
import Link from "next/link";
import { getT } from "@/lib/i18n-server";
import { getAuthorProfile, type AuthorProfile } from "@/lib/account";
import { AuthorSocialButtons } from "./AuthorSocialButtons";
import { ContactRows } from "./ContactRows";

export const revalidate = 0;

const BILIBILI_SPACE_URL = "https://space.bilibili.com/633007744";
const KUAISHOU_PROFILE_URL = "https://www.kuaishou.com/profile/3xu5dpk5yyt3ska";
const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@%E7%B2%BE%E7%A5%9E%E5%B0%8F%E5%A4%A5";
const CONTACT_QQ = "1940905115";
const CONTACT_WECHAT = "LI16441";
const CONTACT_WHATSAPP_URL = "https://wa.me/li26441";

interface Props {
  /** 简介文案（可选；未传时从 about.me.desc 取） */
  description?: string;
}

/**
 * 作者介绍卡片：挂在作品/文章详情页右侧推荐栏下面，
 * 展示作者头像、名字、一句话简介以及社交平台入口。
 */
export default async function AuthorIntroCard({ description }: Props) {
  const t = await getT();
  const author: AuthorProfile = await getAuthorProfile();
  const desc = description ?? t("about.me.desc");
  const trimmed =
    desc.length > 90 ? desc.slice(0, 88).trimEnd() + "…" : desc;

  return (
    <div className="mt-4 rounded-xl border border-gray-200 dark:border-[#3B3B3B] bg-white dark:bg-[#1F1F1F] p-4">
      <h3 className="text-sm font-bold text-gray-900 dark:text-[#F5F5F5] mb-3">
        {t("sidebar.author")}
      </h3>

      <Link href={`/u/${encodeURIComponent(author.name || "精神小伙")}`} className="flex gap-3 group">
        <Image
          src={
            author.avatar?.includes("googleusercontent.com")
              ? "/logo.png"
              : author.avatar || "/logo.png"
          }
          alt={author.name}
          width={56}
          height={56}
          unoptimized
          className="w-14 h-14 rounded-full object-cover ring-1 ring-gray-200 dark:ring-[#3B3B3B] shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-900 dark:text-[#F5F5F5] group-hover:text-primary transition-colors truncate">
            {author.name}
          </p>
          <p className="text-[11px] leading-snug text-gray-500 dark:text-[#ADADAD] mt-1 line-clamp-3">
            {trimmed}
          </p>
        </div>
      </Link>

      <AuthorSocialButtons
        bilibiliUrl={BILIBILI_SPACE_URL}
        kuaishouUrl={KUAISHOU_PROFILE_URL}
        youtubeUrl={YOUTUBE_CHANNEL_URL}
        bilibiliLabel={t("works.bilibili")}
        kuaishouLabel={t("works.kuaishou")}
        youtubeLabel={t("works.youtube")}
        moreLabel={t("sidebar.authorMore")}
      />

      <ContactRows
        qq={CONTACT_QQ}
        wechat={CONTACT_WECHAT}
        whatsappUrl={CONTACT_WHATSAPP_URL}
        labels={{
          contact: t("sidebar.contact"),
          qq: t("sidebar.qq"),
          wechat: t("sidebar.wechat"),
          whatsapp: t("sidebar.whatsapp"),
          copied: t("sidebar.copied"),
        }}
      />

      <Link
        href={`/u/${encodeURIComponent(author.displayName || "精神小伙")}`}
        className="mt-3 block text-center text-[11px] text-primary hover:underline"
      >
        {t("sidebar.authorMore")} →
      </Link>
    </div>
  );
}
