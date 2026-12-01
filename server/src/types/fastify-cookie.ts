// Type augmentation for Fastify cookie plugin
// This extends FastifyReply with cookie methods from @fastify/cookie

export interface FastifyReplyWithCookies {
  setCookie(
    name: string,
    value: string,
    options?: Record<string, unknown>,
  ): void;
  clearCookie(name: string, options?: Record<string, unknown>): void;
  send(payload: unknown): void;
  status(code: number): this;
}
