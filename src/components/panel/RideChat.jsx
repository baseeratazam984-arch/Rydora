"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, MessageSquare, Send } from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useSocketEvent } from "@/hooks/useSocket";
import { useToast } from "@/components/ui/toast";
import { timeAgo } from "@/lib/format";

function normalize(message) {
  if (!message) return null;
  return {
    id: String(message.id || message._id || `${message.senderRole}-${message.at}-${message.text}`),
    senderRole: message.senderRole,
    senderId: message.senderId ? String(message.senderId) : "",
    text: message.text,
    at: message.at,
  };
}

function mergeMessages(current, incoming) {
  const map = new Map(current.map((message) => [message.id, message]));
  incoming.forEach((raw) => {
    const message = normalize(raw);
    if (message) map.set(message.id, message);
  });
  return Array.from(map.values()).sort((a, b) => new Date(a.at) - new Date(b.at));
}

export default function RideChat({ rideId, role, socket, initialMessages = [], disabled = false, peerLabel = "Driver" }) {
  const toast = useToast();
  const [messages, setMessages] = useState(() => mergeMessages([], initialMessages));
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);
  const lastInitial = useRef("");

  useEffect(() => {
    const signature = JSON.stringify(initialMessages || []);
    if (signature === lastInitial.current) return;
    lastInitial.current = signature;
    setMessages((current) => mergeMessages(current, initialMessages || []));
  }, [initialMessages]);

  useSocketEvent(socket, "ride:message", (payload) => {
    if (!payload) return;
    setMessages((current) => mergeMessages(current, [payload]));
  });

  useEffect(() => {
    const element = listRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages]);

  const sorted = useMemo(() => messages, [messages]);

  async function send(event) {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    setSending(true);
    try {
      const data = await api(`/api/rides/${rideId}/messages`, {
        method: "POST",
        body: { text: value },
      });
      setMessages((current) => mergeMessages(current, [data.message]));
      setText("");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="card-surface flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-strong">
          <MessageSquare size={16} className="text-gold" /> Ride chat
        </h3>
        <span className="text-[11px] text-muted">{peerLabel}</span>
      </div>

      <div ref={listRef} className="scroll-area flex max-h-72 min-h-32 flex-1 flex-col gap-2 overflow-y-auto px-4 py-3">
        {sorted.length ? (
          sorted.map((message) => {
            const own = message.senderRole === role;
            return (
              <div key={message.id} className={`flex ${own ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[82%] rounded-2xl px-3 py-2 text-[13px] leading-relaxed ${
                    own
                      ? "rounded-br-sm bg-gold text-[#04332E]"
                      : "rounded-bl-sm border border-line bg-ink-2 text-strong/90"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{message.text}</p>
                  <p className={`mt-1 text-[10px] ${own ? "text-[#04332E]/60" : "text-muted/70"}`}>
                    {timeAgo(message.at)}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <p className="my-auto text-center text-xs text-muted">
            No messages yet. Say hello and coordinate your pickup.
          </p>
        )}
      </div>

      <form onSubmit={send} className="flex items-center gap-2 border-t border-line p-3">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={disabled ? "Chat is unavailable for this ride" : "Write a message…"}
          disabled={disabled || sending}
          className="input-base py-2.5 text-sm"
          maxLength={600}
        />
        <button type="submit" className="btn-gold px-3.5 py-2.5" disabled={disabled || sending || !text.trim()}>
          {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
        </button>
      </form>
    </div>
  );
}
