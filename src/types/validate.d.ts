declare module "validate.js" {
  interface ValidateFn {
    (
      attributes: Record<string, unknown>,
      constraints: Record<string, unknown>,
      options?: { fullMessages?: boolean; format?: "grouped" | "flat" | "detailed" }
    ): Record<string, string[]> | undefined;
    single(value: unknown, constraints: Record<string, unknown>): string[] | undefined;
    isNumber(value: unknown): boolean;
    isEmpty(value: unknown): boolean;
  }

  const validate: ValidateFn;
  export default validate;
}
