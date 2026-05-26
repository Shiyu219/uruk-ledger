import type { DatabaseAdapter } from "../adapter";
import { newId } from "../../cloud/id";

export interface UserRow {
  id: string;
  nickname: string;
  avatar_url: string;
  wechat_openid: string | null;
  wechat_unionid: string | null;
  role: string;
  disabled_at: string | null;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}

export async function findUserByOpenId(
  db: DatabaseAdapter,
  openid: string
): Promise<UserRow | null> {
  return db.first<UserRow>(
    `SELECT id, nickname, avatar_url, wechat_openid, wechat_unionid, role, disabled_at,
            created_at, updated_at, last_login_at
     FROM users WHERE wechat_openid = ?`,
    openid
  );
}

export async function findUserById(db: DatabaseAdapter, id: string): Promise<UserRow | null> {
  return db.first<UserRow>(
    `SELECT id, nickname, avatar_url, wechat_openid, wechat_unionid, role, disabled_at,
            created_at, updated_at, last_login_at
     FROM users WHERE id = ?`,
    id
  );
}

export async function upsertWeChatUser(
  db: DatabaseAdapter,
  input: {
    openid: string;
    unionid?: string | null;
    nickname: string;
    avatarUrl: string;
  }
): Promise<UserRow> {
  const now = new Date().toISOString();
  const existing = await findUserByOpenId(db, input.openid);
  if (existing) {
    await db.run(
      `UPDATE users SET nickname = ?, avatar_url = ?, wechat_unionid = COALESCE(?, wechat_unionid),
       updated_at = ?, last_login_at = ? WHERE id = ?`,
      input.nickname,
      input.avatarUrl,
      input.unionid ?? null,
      now,
      now,
      existing.id
    );
    return (await findUserById(db, existing.id))!;
  }

  const id = newId("user");
  await db.run(
    `INSERT INTO users (id, nickname, avatar_url, wechat_openid, wechat_unionid, role, created_at, updated_at, last_login_at)
     VALUES (?, ?, ?, ?, ?, 'user', ?, ?, ?)`,
    id,
    input.nickname,
    input.avatarUrl,
    input.openid,
    input.unionid ?? null,
    now,
    now,
    now
  );
  return (await findUserById(db, id))!;
}
