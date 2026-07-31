/**
 * 文件魔术字节（magic bytes）检测 —— 服务端文件类型二次校验
 *
 * MIME type 来自客户端请求头，可被伪造。本模块通过读取文件头部二进制
 * 签名来确认真实格式，作为纵深防御。
 */

type MagicMatcher = {
  /** 允许的 MIME type 前缀（如 "image/"） */
  mimePrefix: string;
  /** 最少需要的字节数 */
  minBytes: number;
  /** 判断函数：传入文件头字节，返回是否匹配 */
  match: (header: Uint8Array) => boolean;
};

const MATCHERS: MagicMatcher[] = [
  // ========== 图片 ==========
  {
    mimePrefix: "image/png",
    minBytes: 8,
    match: (h) =>
      h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4e && h[3] === 0x47 &&
      h[4] === 0x0d && h[5] === 0x0a && h[6] === 0x1a && h[7] === 0x0a,
  },
  {
    mimePrefix: "image/jpeg",
    minBytes: 3,
    match: (h) => h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff,
  },
  {
    mimePrefix: "image/gif",
    minBytes: 4,
    match: (h) => h[0] === 0x47 && h[1] === 0x49 && h[2] === 0x46 && h[3] === 0x38,
  },
  {
    mimePrefix: "image/webp",
    minBytes: 12,
    match: (h) =>
      h[0] === 0x52 && h[1] === 0x49 && h[2] === 0x46 && h[3] === 0x46 &&
      h[8] === 0x57 && h[9] === 0x45 && h[10] === 0x42 && h[11] === 0x50,
  },
  {
    mimePrefix: "image/bmp",
    minBytes: 2,
    match: (h) => h[0] === 0x42 && h[1] === 0x4d,
  },
  {
    mimePrefix: "image/svg",
    minBytes: 5,
    match: (h) =>
      (h[0] === 0x3c && h[1] === 0x73 && h[2] === 0x76 && h[3] === 0x67) || // <svg
      (h[0] === 0x3c && h[1] === 0x3f), // <?xml
  },
  // ========== 视频 ==========
  {
    mimePrefix: "video/mp4",
    minBytes: 12,
    match: (h) =>
      (h[4] === 0x66 && h[5] === 0x74 && h[6] === 0x79 && h[7] === 0x70) || // ftyp
      (h[4] === 0x6d && h[5] === 0x6f && h[6] === 0x6f && h[7] === 0x76), // moov
  },
  {
    mimePrefix: "video/webm",
    minBytes: 4,
    match: (h) => h[0] === 0x1a && h[1] === 0x45 && h[2] === 0xdf && h[3] === 0xa3,
  },
  {
    mimePrefix: "video/quicktime",
    minBytes: 8,
    match: (h) =>
      (h[4] === 0x66 && h[5] === 0x74 && h[6] === 0x79 && h[7] === 0x70), // also ftyp
  },
  {
    mimePrefix: "video/x-matroska",
    minBytes: 4,
    match: (h) => h[0] === 0x1a && h[1] === 0x45 && h[2] === 0xdf && h[3] === 0xa3,
  },
];

/**
 * 根据文件头部魔术字节验证真实格式。
 * @param header  文件前 16 字节（足够覆盖所有已知签名）
 * @param mimeType 客户端声称的 MIME type
 * @returns 匹配的真实 MIME 前缀；不匹配则返回 null
 */
export function verifyMagicBytes(
  header: Uint8Array,
  mimeType: string
): string | null {
  for (const m of MATCHERS) {
    if (
      mimeType.startsWith(m.mimePrefix.split("/")[0] + "/") &&
      header.length >= m.minBytes &&
      m.match(header)
    ) {
      return m.mimePrefix;
    }
  }
  return null;
}
