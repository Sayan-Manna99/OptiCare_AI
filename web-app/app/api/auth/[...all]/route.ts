import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/better-auth/auth";

export const dynamic = "force-dynamic";

const handler = toNextJsHandler(async (req: Request) => {
  const auth = await getAuth();
  return auth.handler(req);
});

export const { GET, POST, PATCH, PUT, DELETE } = handler;
