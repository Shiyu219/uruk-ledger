export interface OAuthUserProfile {
  openid: string;
  unionid?: string | null;
  nickname: string;
  avatarUrl: string;
}

export interface OAuthProvider {
  readonly id: "wechat";
  isConfigured(): boolean;
  buildAuthorizeUrl(state: string): string;
  exchangeCode(code: string): Promise<OAuthUserProfile>;
}
