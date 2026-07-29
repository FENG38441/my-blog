import Image from "next/image";
import { FaGithub, FaTwitter, FaYoutube } from "react-icons/fa";
import { SiBilibili } from "react-icons/si";
import DouyinIcon from "@/components/icons/DouyinIcon";
import KuaishouIcon from "@/components/icons/KuaishouIcon";
import RunningHubIcon from "@/components/icons/RunningHubIcon";
import { getT } from "@/lib/i18n-server";

const contacts = [
  { icon: <FaGithub />, label: "GitHub", href: "https://github.com/Vvv1940905115" },
  { icon: <SiBilibili className="text-pink-500" />, label: "B站", href: "https://b23.tv/RVv3IM6" },
  { icon: <FaTwitter className="text-sky-500" />, label: "X", href: "https://x.com/li26441" },
  { icon: <FaYoutube className="text-red-600" />, label: "YouTube", href: "https://www.youtube.com/@%E7%B2%BE%E7%A5%9E%E5%B0%8F%E5%A5%B7" },
  { icon: <DouyinIcon className="text-black" />, label: "抖音", href: "https://www.douyin.com/user/self" },
  { icon: <KuaishouIcon className="text-orange-500" />, label: "快手", href: "https://www.kuaishou.com/profile/3xu5dpk5yyt3ska?source=NewReco" },
  { icon: <RunningHubIcon className="w-[1em] h-[1em]" />, label: "RunningHub", href: "https://www.runninghub.cn/user-center/1895762853607706625" },
];

export default function AboutContent() {
  const t = getT();
  return (
    <div className="max-w-3xl mx-auto text-center">
      <Image
        src="https://picsum.photos/seed/avatar/160/160"
        alt={t("about.contactMail")}
        width={160}
        height={160}
        className="rounded-full object-cover mx-auto"
      />
      <h1 className="text-3xl font-bold text-gray-900 mt-6">Brion</h1>
      <p className="text-sm text-gray-500 mt-2">{t("about.tagline")}</p>

      <p className="text-gray-600 mt-4 leading-relaxed">
        {t("about.desc")}
      </p>

      {/* 四大业务 */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-semibold text-gray-900">{t("about.biz1Title")}</h3>
          <p className="text-sm text-gray-500 mt-1">{t("about.biz1Desc")}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-semibold text-gray-900">{t("about.biz2Title")}</h3>
          <p className="text-sm text-gray-500 mt-1">{t("about.biz2Desc")}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-semibold text-gray-900">{t("about.biz3Title")}</h3>
          <p className="text-sm text-gray-500 mt-1">{t("about.biz3Desc")}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-semibold text-gray-900">{t("about.biz4Title")}</h3>
          <p className="text-sm text-gray-500 mt-1">{t("about.biz4Desc")}</p>
        </div>
      </div>

      {/* 联系方式 */}
      <div className="mt-10">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">{t("about.contactTitle")}</h2>
        <p className="text-sm text-gray-500 max-w-xl mx-auto mb-6 leading-relaxed">
          {t("about.contactDesc")}
        </p>
        <div className="flex justify-center gap-6 text-2xl text-gray-700">
          <a
            href="mailto:1940905115@qq.com"
            className="hover:text-primary transition-colors"
            aria-label={t("about.contactMail")}
          >
            📩
          </a>
          {contacts.map((c) => (
            <a
              key={c.label}
              href={c.href}
              target="_blank"
              rel="noreferrer"
              className="hover:text-primary transition-colors"
              aria-label={c.label}
            >
              {c.icon}
            </a>
          ))}
        </div>
        <div className="mt-3 text-sm text-gray-600 space-y-1">
          <p>{t("about.email")}</p>
          <p>{t("about.qq")}</p>
        </div>
      </div>
    </div>
  );
}
