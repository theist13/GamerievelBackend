declare module "jsonwebtoken" {
  export type Secret = string | Buffer;
  export type StringValue = string;
  export interface SignOptions { expiresIn?: number | StringValue; }
  export function sign(
    payload: any,
    secretOrPrivateKey: Secret,
    options?: SignOptions
  ): string;
}
