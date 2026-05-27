/** 微信公众号 XML 解析与被动回复 */

export interface IncomingWeChatMessage {
  toUserName: string;
  fromUserName: string;
  createTime: number;
  msgType: string;
  content: string;
  msgId: string;
}

function extractCdata(tag: string, xml: string): string {
  const cdata = new RegExp(`<${tag}><!\\[CDATA\\[([\\s\\S]*?)\\]\\]></${tag}>`, "i").exec(xml);
  if (cdata) return cdata[1];
  const plain = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "i").exec(xml);
  return plain ? plain[1].trim() : "";
}

export function parseIncomingXml(xml: string): IncomingWeChatMessage | null {
  const msgType = extractCdata("MsgType", xml);
  if (!msgType) return null;
  return {
    toUserName: extractCdata("ToUserName", xml),
    fromUserName: extractCdata("FromUserName", xml),
    createTime: parseInt(extractCdata("CreateTime", xml), 10) || 0,
    msgType,
    content: extractCdata("Content", xml),
    msgId: extractCdata("MsgId", xml),
  };
}

export function buildTextReply(toUser: string, fromUser: string, content: string): string {
  const time = Math.floor(Date.now() / 1000);
  return (
    `<xml>` +
    `<ToUserName><![CDATA[${toUser}]]></ToUserName>` +
    `<FromUserName><![CDATA[${fromUser}]]></FromUserName>` +
    `<CreateTime>${time}</CreateTime>` +
    `<MsgType><![CDATA[text]]></MsgType>` +
    `<Content><![CDATA[${content}]]></Content>` +
    `</xml>`
  );
}

export function xmlResponse(body: string): Response {
  return new Response(body, {
    status: 200,
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
