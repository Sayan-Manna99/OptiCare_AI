"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/actions/consultation.actions";

interface NotifItem {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string;
  read: boolean;
  createdAt: string;
}

export default function NotificationsClient({
  initialItems,
  initialUnread,
}: {
  initialItems: NotifItem[];
  initialUnread: number;
}) {
  const [items, setItems] = useState(initialItems);
  const [unread, setUnread] = useState(initialUnread);
  const [isPending, startTransition] = useTransition();

  const handleMarkAll = () => {
    startTransition(async () => {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnread(0);
    });
  };

  const handleReadOne = (id: string) => {
    startTransition(async () => {
      await markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnread((c) => Math.max(0, c - 1));
    });
  };

  return (
    <div className="max-w-3xl space-y-6 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-100 tracking-tight">Notifications</h1>
          <p className="text-sm text-gray-400 mt-1">
            {unread} unread database notification{unread === 1 ? "" : "s"}.
          </p>
        </div>
        {unread > 0 ? (
          <button
            type="button"
            disabled={isPending}
            onClick={handleMarkAll}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-800 border border-gray-700 text-xs font-bold text-gray-200 hover:bg-gray-700 disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <div className="p-12 rounded-3xl bg-gray-900/40 border border-gray-800 text-center space-y-2">
          <Bell className="h-8 w-8 text-gray-600 mx-auto" />
          <p className="text-sm text-gray-500">No notifications yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                n.read
                  ? "bg-gray-900/30 border-gray-800"
                  : "bg-blue-600/10 border-blue-600/30"
              }`}
            >
              <div className="space-y-1">
                <p className="text-sm font-bold text-gray-100">{n.title}</p>
                <p className="text-xs text-gray-400">{n.message}</p>
                <p className="text-[10px] text-gray-500">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href={n.link}
                  onClick={() => {
                    if (!n.read) handleReadOne(n.id);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                >
                  Open
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
