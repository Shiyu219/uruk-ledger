export interface JsapiPayParams {
  appId: string;
  timeStamp: string;
  nonceStr: string;
  package: string;
  signType: "RSA";
  paySign: string;
}

export interface CreateOrderResult {
  orderId: string;
  amountCents: number;
  planId: string;
  configured: boolean;
  message?: string;
  prepayId?: string;
  jsapi?: JsapiPayParams;
}

export interface PaymentProvider {
  readonly id: "wechat";
  isConfigured(): boolean;
  createJsapiOrder(input: {
    orderId: string;
    planId: string;
    description: string;
    amountCents: number;
    openid: string;
  }): Promise<CreateOrderResult>;
  verifyNotify(headers: Headers, body: string): Promise<boolean>;
  parseNotifyPayload(body: string): Promise<{
    outTradeNo: string;
    transactionId: string;
    tradeState: string;
    raw: string;
  }>;
}
