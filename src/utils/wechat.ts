/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** 是否在微信内置浏览器 */
export function isWeChatBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /MicroMessenger/i.test(navigator.userAgent);
}

export function getInviteShareText(ledgerName: string, inviteUrl: string): string {
  if (isWeChatBrowser()) {
    return `邀请你一起记账「${ledgerName}」\n点开链接加入我们的双人账本：\n${inviteUrl}`;
  }
  return `乌鲁克的账本 · ${ledgerName}\n双人账本邀请：${inviteUrl}`;
}

declare global {
  interface Window {
    WeixinJSBridge?: {
      invoke: (
        api: string,
        params: Record<string, string>,
        cb: (res: { err_msg?: string }) => void
      ) => void;
    };
  }
}

export function invokeWeChatPay(jsapi: {
  appId: string;
  timeStamp: string;
  nonceStr: string;
  package: string;
  signType: string;
  paySign: string;
}): Promise<void> {
  return new Promise((resolve, reject) => {
    const pay = () => {
      window.WeixinJSBridge?.invoke(
        "getBrandWCPayRequest",
        {
          appId: jsapi.appId,
          timeStamp: jsapi.timeStamp,
          nonceStr: jsapi.nonceStr,
          package: jsapi.package,
          signType: jsapi.signType,
          paySign: jsapi.paySign,
        },
        (res) => {
          if (res.err_msg === "get_brand_wcpay_request:ok") resolve();
          else reject(new Error(res.err_msg ?? "支付取消"));
        }
      );
    };
    if (window.WeixinJSBridge) pay();
    else document.addEventListener("WeixinJSBridgeReady", pay, false);
  });
}
