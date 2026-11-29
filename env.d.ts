declare global {
  interface Body { json(): Promise<any>; }
  interface CloudflareEnv {
    AUTH_SECRET?: string;
  }
}

export {};
