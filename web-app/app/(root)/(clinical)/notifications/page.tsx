import { requireAuth } from "@/lib/auth/session";
import { listOwnNotifications } from "@/lib/actions/consultation.actions";
import NotificationsClient from "./notifications-client";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  await requireAuth();
  const data = await listOwnNotifications();

  return (
    <NotificationsClient
      initialItems={data.items}
      initialUnread={data.unreadCount}
    />
  );
}
