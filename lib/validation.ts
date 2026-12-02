import { z } from "zod";

/** 留言校验 */
export const contactSchema = z.object({
  nick: z.string().max(50, "昵称最长 50 字符").optional().default("匿名访客"),
  contact: z.string().max(200, "联系方式最长 200 字符").optional().default(""),
  content: z.string().min(1, "留言内容不能为空").max(5000, "留言内容最长 5000 字符"),
  syncEmail: z.boolean().optional().default(true),
});

/** 回复校验 */
export const replySchema = z.object({
  content: z.string().min(1, "回复内容不能为空").max(5000, "回复内容最长 5000 字符"),
  parentId: z.string().max(64).optional(),
});

/** 作品发布校验 */
const videoSchema = z.object({
  type: z.literal("video"),
  title: z.string().min(1, "标题不能为空").max(200, "标题最长 200 字符"),
  description: z.string().max(1000, "描述最长 1000 字符").optional().default(""),
  coverImage: z.string().max(500, "封面图 URL 过长").optional().default(""),
  videoUrl: z.string().max(500, "视频链接最长 500 字符").optional().default(""),
  bilibiliUrl: z.string().max(500, "B站链接最长 500 字符").optional().default(""),
  youtubeUrl: z.string().max(500, "YouTube 链接最长 500 字符").optional().default(""),
  duration: z.string().max(20).optional().default(""),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}/, "日期格式错误"),
  category: z.string().max(50).optional().default("视频"),
  subCategory: z.string().max(50).optional().default(""),
});

const articleSchema = z.object({
  type: z.literal("article"),
  title: z.string().min(1, "标题不能为空").max(200, "标题最长 200 字符"),
  description: z.string().max(1000, "描述最长 1000 字符").optional().default(""),
  coverImage: z.string().max(500, "封面图 URL 过长").optional().default(""),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}/, "日期格式错误"),
  content: z.string().min(1, "内容不能为空").max(200_000, "内容最长 200KB"),
});

export const workSchema = z.discriminatedUnion("type", [videoSchema, articleSchema]);

/** 作品部分更新校验（R-N2：PATCH 值校验，未知键拒绝） */
export const workPatchSchema = z
  .object({
    title: z.string().min(1, "标题不能为空").max(200, "标题最长 200 字符"),
    description: z.string().max(1000, "描述最长 1000 字符"),
    coverImage: z.string().max(500, "封面图 URL 过长"),
    videoUrl: z.string().max(500, "视频链接最长 500 字符"),
    duration: z.string().max(20, "时长最长 20 字符"),
    content: z.string().min(1, "内容不能为空").max(200_000, "内容最长 200KB"),
    category: z.string().max(50, "分类最长 50 字符"),
    subCategory: z.string().max(50, "子分类最长 50 字符"),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}/, "日期格式错误"),
  })
  .strict();

/** 用户资料更新校验（个人资料设置） */
export const profileSchema = z
  .object({
    displayName: z.string().min(1, "昵称不能为空").max(30, "昵称最长 30 字符"),
    bio: z.string().max(200, "简介最长 200 字符"),
    gender: z.enum(["male", "female", "other", ""]),
    region: z.string().max(50, "地区最长 50 字符"),
    avatar: z.string().max(500, "头像 URL 过长"),
  })
  .partial()
  .strict();
