"use client";

import React, { useState } from "react";
import { Video, VideoOff, Loader2, ShieldAlert, Info } from "lucide-react";
import type { AppointmentStatus } from "@/lib/models/appointment.model";

interface VideoConfig {
  configured: boolean;
  provider?: string;
  domain?: string;
  roomName?: string;
  displayName?: string;
  jwtEnforced?: boolean;
  message?: string;
  error?: string;
}

interface VideoPanelProps {
  appointmentId: string;
  status: AppointmentStatus;
}

export default function VideoPanel({ appointmentId, status }: VideoPanelProps) {
  const [loading, setLoading] = useState(false);
  const [joined, setJoined] = useState(false);
  const [config, setConfig] = useState<VideoConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleJoin = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/appointments/${encodeURIComponent(appointmentId)}/video`, {
        cache: "no-store",
      });
      const data = (await res.json().catch(() => ({}))) as VideoConfig;
      setConfig(data);
      if (!res.ok) {
        setError(data.error || "Could not authorize video consultation.");
        return;
      }
      if (data.configured && data.domain && data.roomName) {
        setJoined(true);
      }
    } catch {
      setError("Network error while requesting video consultation room.");
    } finally {
      setLoading(false);
    }
  };

  const iframeSrc =
    joined && config?.domain && config?.roomName
      ? `https://${config.domain}/${encodeURIComponent(config.roomName)}#userInfo.displayName=${encodeURIComponent(config.displayName || "EyeDoc Participant")}`
      : null;

  return (
    <div className="rounded-2xl bg-gray-900/50 border border-gray-800 flex flex-col h-[460px] overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-800 flex items-center justify-between">
        <div className="flex items-center gap-2 text-gray-100 font-bold text-sm">
          <Video className="h-4 w-4 text-teal-400" />
          Video Consultation Room
        </div>
        {joined ? (
          <button
            type="button"
            onClick={() => setJoined(false)}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-bold hover:bg-red-500/25"
          >
            <VideoOff className="h-3.5 w-3.5" /> Leave Call
          </button>
        ) : null}
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-6 bg-black/50">
        {iframeSrc ? (
          <iframe
            src={iframeSrc}
            title="EyeDoc Video Consultation"
            allow="camera; microphone; fullscreen; display-capture; autoplay"
            className="w-full h-full rounded-xl border border-gray-800"
          />
        ) : status !== "confirmed" ? (
          <div className="text-center space-y-2 max-w-xs">
            <Video className="h-10 w-10 text-gray-600 mx-auto" />
            <p className="text-sm font-bold text-gray-300">Room Locked</p>
            <p className="text-xs text-gray-500">
              Video consultation unlocks only after the assigned doctor confirms this appointment.
            </p>
          </div>
        ) : error ? (
          <div className="text-center space-y-3 max-w-sm">
            <ShieldAlert className="h-10 w-10 text-red-400 mx-auto" />
            <p className="text-xs text-red-300">{error}</p>
            <button
              type="button"
              onClick={handleJoin}
              className="px-4 py-2 rounded-xl bg-gray-800 border border-gray-700 text-xs font-bold text-gray-200"
            >
              Retry Authorization
            </button>
          </div>
        ) : config && !config.configured ? (
          <div className="space-y-3 max-w-sm text-center">
            <Info className="h-10 w-10 text-yellow-400 mx-auto" />
            <p className="text-sm font-bold text-yellow-300">Video Provider Not Configured</p>
            <p className="text-xs text-gray-400 leading-relaxed">
              {config.message ||
                "Set VIDEO_JITSI_DOMAIN in web-app/.env.local and restart the server to enable embedded private video rooms."}
            </p>
          </div>
        ) : (
          <div className="text-center space-y-4 max-w-xs">
            <Video className="h-10 w-10 text-teal-400 mx-auto" />
            <p className="text-sm font-bold text-gray-200">Confirmed Private Room Ready</p>
            <p className="text-xs text-gray-500">
              Uses a cryptographically random 192-bit room ID stored server-side. Camera and
              microphone permissions will be requested by your browser upon joining.
            </p>
            <button
              type="button"
              disabled={loading}
              onClick={handleJoin}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-bold disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Video className="h-4 w-4" />}
              Join Video Consultation
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
