import type { CloudEnv } from "../cloud/types";
import type { OAuthProvider, OAuthUserProfile } from "./types";

interface WeChatTokenResponse {
  errcode?: number;
  errmsg?: string;
  access_token?: string;
  openid?: string;
  unionid?: string;
}

interface WeChatUserInfoResponse {
  errcode?: number;
  errmsg?: string;
  nickname?: string;
  headimgurl?: string;
  openid?: string;
  unionid?: string;
}

export function isWeChatOAuthConfigured(env: CloudEnv): boolean {
  return Boolean(env.WECHAT_APP_ID?.trim() && env.WECHAT_APP_SECRET?.trim());
}

export function getWeChatCallbackUrl(env: CloudEnv): string {
  const base = (env.APP_PUBLIC_URL ?? "").replace(/\/$/, "");
  return `${base}/api/auth/wechat/callback`;
}

export function createWeChatOAuthProvider(env: CloudEnv): OAuthProvider {
  return {
    id: "wechat",
    isConfigured: () => isWeChatOAuthConfigured(env),
    buildAuthorizeUrl(state: string) {
      const appId = env.WECHAT_APP_ID!.trim();
      const redirectUri = encodeURIComponent(getWeChatCallbackUrl(env));
      return (
        `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${appId}` +
        `&redirect_uri=${redirectUri}&response_type=code&scope=snsapi_userinfo` +
        `&state=${encodeURIComponent(state)}#wechat_redirect`
      );
    },
    async exchangeCode(code: string): Promise<OAuthUserProfile> {
      const appId = env.WECHAT_APP_ID!.trim();
      const secret = env.WECHAT_APP_SECRET!.trim();
      const tokenUrl =
        `https://api.weixin.qq.com/sns/oauth2/access_token?appid=${appId}&secret=${secret}` +
        `&code=${encodeURIComponent(code)}&grant_type=authorization_code`;

      const tokenRes = await fetch(tokenUrl);
      const tokenJson = (await tokenRes.json()) as WeChatTokenResponse;
      if (tokenJson.errcode || !tokenJson.access_token || !tokenJson.openid) {
        throw new Error(tokenJson.errmsg ?? "微信授权失败");
      }

      const infoUrl =
        `https://api.weixin.qq.com/sns/userinfo?access_token=${tokenJson.access_token}` +
        `&openid=${tokenJson.openid}&lang=zh_CN`;
      const infoRes = await fetch(infoUrl);
      const info = (await infoRes.json()) as WeChatUserInfoResponse;
      if (info.errcode) {
        throw new Error(info.errmsg ?? "获取微信用户信息失败");
      }

      return {
        openid: tokenJson.openid,
        unionid: tokenJson.unionid ?? info.unionid ?? null,
        nickname: info.nickname?.trim() || "微信用户",
        avatarUrl: info.headimgurl || "/logo.png",
      };
    },
  };
}

export function getOAuthProvider(env: CloudEnv, provider = "wechat"): OAuthProvider {
  if (provider === "wechat") return createWeChatOAuthProvider(env);
  throw new Error(`不支持的 OAuth: ${provider}`);
}
