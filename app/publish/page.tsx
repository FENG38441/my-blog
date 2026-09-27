import { redirect } from "next/navigation";
export const runtime = "edge";


/** 旧发布入口：统一跳转到创作者中心 - 發佈作品 */
export default function PublishRedirect() {
  redirect("/mgmt-7f3a-9b2c/publish");
}
