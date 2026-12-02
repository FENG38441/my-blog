declare module "turndown" {
  interface TurndownOptions {
    headingStyle?: "atx" | "setext";
    bulletListMarker?: "-" | "+" | "*";
    codeBlockStyle?: "fenced" | "indented";
    emDelimiter?: "_" | "*";
    strongDelimiter?: "__" | "**";
    linkStyle?: "inlined" | "referenced";
    linkReferenceStyle?: "full" | "collapsed" | "shortcut";
  }
  class TurndownService {
    constructor(options?: TurndownOptions);
    turndown(html: string): string;
    use(plugin: (service: TurndownService) => void): this;
    remove(selectors: string | string[]): this;
    keep(selectors: string | string[]): this;
    escape(text: string): string;
    addRule(
      key: string,
      rule: {
        filter: string | string[] | ((node: Node, options?: unknown) => boolean);
        replacement: (content: string, node: Node, options?: unknown) => string;
      }
    ): this;
    rules: Record<string, { filter: unknown; replacement: unknown }>;
  }
  export default TurndownService;
}
