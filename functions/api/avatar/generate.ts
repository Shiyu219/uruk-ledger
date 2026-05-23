import type { PagesFunction } from "@cloudflare/workers-types";
import { mockAvatarUrl } from "../../lib/mocks";
import { jsonResponse, readJsonBody } from "../../lib/http";

interface AvatarRequestBody {
  imageBase64?: string;
  prompt?: string;
}

/**
 * MVP: always return mock avatar. Structure reserved for future image model.
 */
export const onRequestPost: PagesFunction = async ({ request }) => {
  await readJsonBody<AvatarRequestBody>(request);

  return jsonResponse({
    avatarUrl: mockAvatarUrl(),
    mock: true,
  });
};
