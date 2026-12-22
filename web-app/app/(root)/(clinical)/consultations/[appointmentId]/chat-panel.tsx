"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { MessageSquare, Send, Loader2, AlertCircle } from "lucide-react";

interface ChatMessage {
  id: string;
  senderId: string;
  senderRole: "patient" | "doctor";
  body: string;
  readAt: string | null;
  createdAt: string;
}

interface ChatPanelProps {
  appointmentId: string;
  viewerId: string;
}

export default function ChatPanel({ appointmentId, viewerId }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const fetchMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/appointments/${encodeURIComponent(appointmentId)}/messages`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not load conversation.");
        return;
      }
      setError(null);
      setMessages(Array.isArray(data.messages) ? data.messages : []);
    } catch {
      setError("Network error while refreshing messages.");
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => {
    void fetchMessages();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchMessages();
      }
    }, 4000);
    return () => clearInterval(id);
  }, [fetchMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;

    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/appointments/${encodeURIComponent(appointmentId)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.message) {
        setError(data.error || "Could not send message.");
        return;
      }
      setDraft("");
      setMessages((prev) => [...prev, data.message as ChatMessage]);
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-2xl bg-gray-900/50 border border-gray-800 flex flex-col h-[460px]">
      <div className="px-5 py-4 border-b border-gray-800 flex items-center justify-between">
        <div className="flex items-center gap-2 text-gray-100 font-bold text-sm">
          <MessageSquare className="h-4 w-4 text-blue-400" />
          Private Consultation Chat
        </div>
        <span className="text-[10px] text-gray-500">Auto-refreshes every 4s</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading ? (
          <div className="flex items-center justify-center h-full text-xs text-gray-500 gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-xs text-gray-500 text-center px-4">
            No messages yet. Start the conversation below — messages persist in MongoDB.
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === viewerId;
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm space-y-1 ${
                    mine
                      ? "bg-blue-600 text-white"
                      : "bg-gray-800 border border-gray-700 text-gray-100"
                  }`}
                >
                  <p className="text-[10px] font-bold uppercase opacity-75">
                    {mine ? "You" : m.senderRole === "doctor" ? "Doctor" : "Patient"}
                  </p>
                  <p className="leading-relaxed whitespace-pre-wrap break-words">{m.body}</p>
                  <p className="text-[10px] opacity-60 text-right">
                    {new Date(m.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {mine && m.readAt ? " · Read" : ""}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {error ? (
        <div className="mx-4 mb-2 flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {error}
        </div>
      ) : null}

      <form onSubmit={handleSend} className="p-3 border-t border-gray-800 flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={2000}
          placeholder="Type a private message..."
          className="flex-1 px-4 py-2.5 rounded-xl bg-gray-950 border border-gray-700 text-sm text-gray-100 focus:outline-none focus:border-blue-500"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm disabled:opacity-50 inline-flex items-center gap-1.5"
        >
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </div>
  );
}
