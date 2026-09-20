"use client";

import { FaServer } from "react-icons/fa";
import { BrandIcon } from "./BrandIcon";
import { useI18n } from "./LanguageProvider";

// 客户端组件：根布局必须保持完全静态（/_not-found 无法继承 edge runtime），
// 不能在布局树中使用依赖 cookies 的服务端 i18n
export default function Footer() {
  const { t } = useI18n();
  return (
    <footer className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700">
      <div className="page-container py-6 sm:py-8 flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-0">
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 text-center sm:text-left order-2 sm:order-1">
          © 2026 MyBlog. All rights reserved.
        </p>
        <div className="flex items-center gap-3 sm:gap-5 text-lg sm:text-xl text-gray-600 dark:text-gray-400 order-1 sm:order-2 flex-wrap justify-center">
          <a
            href="https://github.com/Vvv1940905115"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.github")}
            className="hover:text-primary transition-colors w-9 h-9 sm:w-auto sm:h-auto flex items-center justify-center"
          >
            <BrandIcon name="SiGithub" size={20} />
          </a>
          <a
            href="https://b23.tv/RVv3IM6"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.bilibili")}
            className="hover:text-primary transition-colors w-9 h-9 sm:w-auto sm:h-auto flex items-center justify-center"
          >
            <BrandIcon name="SiBilibili" size={20} />
          </a>
          <a
            href="https://x.com/li26441"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.x")}
            className="hover:text-primary transition-colors w-9 h-9 sm:w-auto sm:h-auto flex items-center justify-center"
          >
            <BrandIcon name="SiX" size={20} />
          </a>
          <a
            href="https://www.youtube.com/@%E7%B2%BE%E7%A5%9E%E5%B0%8F%E5%A5%A5"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.youtube")}
            className="hover:text-primary transition-colors w-9 h-9 sm:w-auto sm:h-auto flex items-center justify-center"
          >
            <BrandIcon name="SiYoutube" size={20} />
          </a>
          <a
            href="https://www.douyin.com/user/self"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.douyin")}
            className="hover:text-primary transition-colors w-9 h-9 sm:w-auto sm:h-auto flex items-center justify-center"
          >
            <BrandIcon name="SiTiktok" size={20} />
          </a>
          <a
            href="https://www.kuaishou.com/profile/3xu5dpk5yyt3ska?source=NewReco"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.kuaishou")}
            className="hover:text-primary transition-colors w-9 h-9 sm:w-auto sm:h-auto flex items-center justify-center"
          >
            <BrandIcon name="SiKuaishou" size={20} />
          </a>
          <a
            href="https://www.runninghub.cn/user-center/1895762853607706625"
            target="_blank"
            rel="noreferrer"
            aria-label={t("footer.runninghub")}
            className="hover:text-primary transition-colors w-9 h-9 sm:w-auto sm:h-auto flex items-center justify-center"
          >
            <FaServer className="w-[1em] h-[1em]" />
          </a>
        </div>
      </div>
    </footer>
  );
}
