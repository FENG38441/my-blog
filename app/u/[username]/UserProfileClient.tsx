"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Avatar from "@/components/Avatar";
import { useI18n } from "@/components/LanguageProvider";
import WorksVideoCard from "@/components/WorksVideoCard";
import ArticleCard from "@/components/ArticleCard";
import { AuthorSocialButtons } from "@/components/AuthorSocialButtons";
import { ContactRows } from "@/components/ContactRows";
import type { ResolvedPublicProfile } from "@/lib/account";
import type { Video, Article } from "@/lib/data";

const BILIBILI_SPACE_URL = "https://space.bilibili.com/633007744";
const KUAISHOU_PROFILE_URL = "https://www.kuaishou.com/profile/3xu5dpk5yyt3ska";
const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@精神小伙";
const CONTACT_QQ = "1940905115";
const CONTACT_WECHAT = "LI16441";
const CONTACT_WHATSAPP_URL = "https://wa.me/li26441";

type OwnerWork =
  | ({ type: "video" } & Video)
  | ({ type: "article" } & Article);

interface Props {
  profile: ResolvedPublicProfile;
  works: OwnerWork[];
  viewerLogin?: string;
  viewerCreator: boolean;
  isOwnerSelf: boolean;
  urlUsername: string;
}

/**
 * UserProfileClient —— 纯交互组件
 * 渲染 + bio 编辑功能由 Client 负责
 * 数据由 Server Wrapper 通过 props 传入，零 loading
 */
export function UserProfileClient({
  profile: initialProfile,
  works,
  viewerLogin,
  isOwnerSelf,
  urlUsername,
}: Props) {
  const { t } = useI18n();
  const router = useRouter();

  const [profile, setProfile] = useState(initialProfile);
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState("");
  const [savingBio, setSavingBio] = useState(false);
  const [bioMsg, setBioMsg] = useState("");

  const canMessage =
    profile.isOwner &&
    (!viewerLogin || viewerLogin.toLowerCase() !== profile.login.toLowerCase());

  return (
    <div className="max-w-5xl mx-auto space-y-4 sm:space-y-6 py-2 sm:py-0">
      {/* 顶部：头像 / 昵称 / 简介 / 地区 */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6">
        <div className="flex items-start gap-3 sm:gap-4">
          {profile.avatar ? (
            <Avatar
              src={profile.avatar}
              size={80}
              fallback={profile.displayName || profile.login}
              className="w-16 h-16 sm:w-20 sm:h-20 border-2 border-gray-200 dark:border-gray-600 shrink-0"
            />
          ) : (
            <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-primary flex items-center justify-center text-2xl font-bold text-white shrink-0">
              {(profile.displayName || profile.login).slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-gray-100 truncate">
              <Link
                href={`/u/${encodeURIComponent(profile.displayName || profile.login)}`}
                className="hover:text-primary transition-colors"
              >
                {profile.displayName || profile.login}
              </Link>
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm flex items-center gap-2 flex-wrap">
              {profile.region && <span>{profile.region}</span>}
            </p>
          </div>
          {canMessage && (
            viewerLogin ? (
              <button
                onClick={() => router.push(`/messages?to=${encodeURIComponent(profile.login)}`)}
                className="shrink-0 flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                {t("profile.sendDm") || "发私信"}
              </button>
            ) : (
              <Link
                href={`/login?next=${encodeURIComponent(`/u/${urlUsername}`)}`}
                className="shrink-0 flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                {t("profile.sendDm") || "发私信"}
              </Link>
            )
          )}
        </div>

        <div className="mt-3 sm:mt-4">
          {editingBio ? (
            <div className="space-y-2">
              <textarea
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value.slice(0, 200))}
                rows={3}
                placeholder="介绍一下自己吧..."
                autoFocus
                className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-800 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">{bioDraft.length}/200</span>
                <div className="flex items-center gap-2">
                  {bioMsg && <span className="text-xs text-green-600">{bioMsg}</span>}
                  <button
                    onClick={() => { setEditingBio(false); setBioMsg(""); }}
                    className="px-3 py-1.5 text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
                  >取消</button>
                  <button
                    onClick={async () => {
                      setSavingBio(true); setBioMsg("");
                      try {
                        const r = await fetch("/api/me/profile", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ bio: bioDraft.trim() }),
                        });
                        if (r.ok) {
                          setProfile({ ...profile, bio: bioDraft.trim() });
                          setBioMsg("已保存");
                          setTimeout(() => setEditingBio(false), 800);
                        } else {
                          let errText = "";
                          try { errText = await r.text(); } catch { /* ignore */ }
                          let errMsg = "保存失败";
                          try {
                            const j = JSON.parse(errText);
                            if (j && j.error) errMsg = j.error;
                          } catch { /* ignore */ }
                          setBioMsg(`${errMsg} (${r.status})`);
                          console.warn("[bio update]", r.status, errText);
                        }
                      } catch { setBioMsg("网络错误"); }
                      finally { setSavingBio(false); }
                    }}
                    disabled={savingBio}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded-md hover:opacity-90 disabled:opacity-50"
                  >{savingBio ? "保存中..." : "保存"}</button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                {profile.bio ? (
                  <p className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap break-words">
                    {profile.bio}
                  </p>
                ) : (
                  <p className="text-sm text-gray-400">
                    {isOwnerSelf ? "暂无简介，点右边「编辑」添加" : (t("profile.noBio") || "暂无简介")}
                  </p>
                )}
              </div>
              {isOwnerSelf && (
                <button
                  onClick={() => { setBioDraft(profile.bio || ""); setEditingBio(true); setBioMsg(""); }}
                  className="shrink-0 text-xs text-primary hover:underline"
                >编辑</button>
              )}
            </div>
          )}
        </div>

        {/* 站长专属：社交平台 + 联系方式 — 无需登录即可查看 */}
        {profile.isOwner && (
          <>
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
          </>
        )}

      </div>

      {/* 已发布内容列表 */}
      <div>
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 sm:mb-4">
          {t("profile.worksTitle")}
        </h2>
        {works.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 sm:p-10 text-center text-gray-500 dark:text-gray-400">
            {t("profile.noWorks")}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {works.map((w, i) =>
              w.type === "video" ? (
                <WorksVideoCard key={w.id} video={w as Video} priority={i === 0} />
              ) : (
                <ArticleCard key={(w as Article).slug} article={w as Article} priority={i === 0} />
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
