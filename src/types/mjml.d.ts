declare module "mjml" {
  interface MjmlError { line: number; message: string; tagName: string; formattedMessage?: string }
  interface MjmlResult { html: string; errors: MjmlError[] }
  interface MjmlOptions { validationLevel?: "strict" | "soft" | "skip"; minify?: boolean; keepComments?: boolean; beautify?: boolean }
  export default function mjml2html(input: string, options?: MjmlOptions): Promise<MjmlResult>;
}
