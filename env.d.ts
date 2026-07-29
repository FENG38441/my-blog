declare global {
  interface Body { json(): Promise<any>; }
  interface CloudflareEnv {
    GITHUB_CLIENT_ID?: string;
    GITHUB_CLIENT_SECRET?: string;
    AUTH_SECRET?: string;
  }
}

export {};
