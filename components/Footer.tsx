import { FaGithub, FaTwitter, FaYoutube } from "react-icons/fa";
import { SiBilibili } from "react-icons/si";
import DouyinIcon from "@/components/icons/DouyinIcon";
import KuaishouIcon from "@/components/icons/KuaishouIcon";
import RunningHubIcon from "@/components/icons/RunningHubIcon";
import { getT } from "@/lib/i18n-server";

export default function Footer() {
  const t = getT();
  return (
    <footer className="bg-white border-t">
      <div className="w-[1200px] mx-auto py-8 flex items-center justify-between">
        <p className="text-sm text-gray-500">
          © 2026 MyBlog. All rights reserved.
        </p>
        <div className="flex items-center gap-5 text-xl text-gray-600">
          <a
            href="https://github.com/Vvv1940905115"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.github")}
            className="hover:text-primary transition-colors"
          >
            <FaGithub />
          </a>
          <a
            href="https://b23.tv/RVv3IM6"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.bilibili")}
            className="hover:text-primary transition-colors"
          >
            <SiBilibili />
          </a>
          <a
            href="https://x.com/li26441"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.x")}
            className="hover:text-primary transition-colors"
          >
            <FaTwitter />
          </a>
          <a
            href="https://www.youtube.com/@%E7%B2%BE%E7%A5%9E%E5%B0%8F%E5%A5%A5"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.youtube")}
            className="hover:text-primary transition-colors"
          >
            <FaYoutube />
          </a>
          <a
            href="https://www.douyin.com/user/self"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.douyin")}
            className="hover:text-primary transition-colors"
          >
            <DouyinIcon />
          </a>
          <a
            href="https://www.kuaishou.com/profile/3xu5dpk5yyt3ska?source=NewReco"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.kuaishou")}
            className="hover:text-primary transition-colors"
          >
            <KuaishouIcon />
          </a>
          <a
            href="https://www.runninghub.cn/user-center/1895762853607706625"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.runninghub")}
            className="hover:text-primary transition-colors"
          >
            <RunningHubIcon className="w-[1em] h-[1em]" />
          </a>
        </div>
      </div>
    </footer>
  );
}
