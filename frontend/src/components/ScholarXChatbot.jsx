import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Check,
  ChevronDown,
  MessageCircle,
  Send,
  Sparkles,
  X,
  ArrowUp,
  ArrowDown,
  AlertCircle,
} from "lucide-react";
import { useChatbot } from "../context/AiChatbot/useChatbot";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useLocation } from "react-router";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const initialMessages = [
  {
    id: 1,
    role: "assistant",
    content:
      "Hi! 👋 I'm ScholarX AI, your study-abroad and scholarship guidance assistant. I can help you explore scholarship opportunities, understand eligibility requirements, review your academic profile, and plan your study journey.",
    time: new Date(),
  },
];

const suggestedQuestions = [
  "Show me my academic profile",
  "What information is missing from my profile?",
  "Explain my latest eligibility analysis",
  "Which scholarship requirements have I not fulfilled?",
  "Which documents do I need to upload?",
  "Does my English proficiency meet scholarship requirements?",
  "Which countries are suitable for my study goals?",
  "How can I improve my scholarship opportunities?",
];

export default function ScholarXChatbot() {
  const { isOpen, openChatbot, closeChatbot } = useChatbot();

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState(initialMessages);
  const [isTyping, setIsTyping] = useState(false);
  const suggestionsRef = useRef(null);

  const [isDragging, setIsDragging] = useState(false);

  const didDrag = useRef(false);

  const dragState = useRef({
    startX: 0,
    startScrollLeft: 0,
    lastX: 0,
    velocity: 0,
    animationFrame: null,
  });

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const location = useLocation();

const isDashboard = location.pathname.startsWith("/dashboard");

  // Scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isTyping]);

  // Focus input when drawer opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 250);
    }
  }, [isOpen]);

  // Prevent background scrolling on mobile when chat is open
  useEffect(() => {
    if (!isOpen) return;

    const handleResize = () => {
      if (window.innerWidth < 640) {
        document.body.style.overflow = "hidden";
      }
    };

    handleResize();

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleSendMessage = async (messageText = input) => {
    const text = messageText.trim();

    if (!text || isTyping) return;

    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      time: new Date(),
    };

    // Add the user's message immediately.
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsTyping(true);

    try {
      const token = localStorage.getItem("token");

      if (!token) {
  throw new Error("SESSION_EXPIRED");
}

if (!API_BASE_URL) {
  throw new Error("API_NOT_CONFIGURED");
}

      // Send the previous conversation for follow-up context.
      // Exclude the initial welcome message.
      const conversationHistory = messages
        .filter((message) => message.id !== 1)
        .slice(-4)
        .map(({ role, content }) => ({
          role,
          content,
        }));

      const response = await fetch(
        `${API_BASE_URL.replace(/\/$/, "")}/api/chatbot/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            message: text,
            history: conversationHistory,
          }),
        },
      );

      // Safely parse the API response.
      let data;

try {
  data = await response.json();
} catch {
  throw new Error(
    "We couldn't process the server response. Please try again."
  );
}

      if (!response.ok) {
  const errorMessages = {
    400: "Your request couldn't be processed. Please review your message and try again.",
    401: "Your session has expired. Please log in again to continue.",
    403: "You don't currently have permission to access this service.",
    404: "The ScholarX AI service is temporarily unavailable. Please try again later.",
    413: "Your conversation is too long to process. Please start a new conversation.",
    422: "Your message couldn't be processed. Please try rephrasing your question.",
    429: "ScholarX AI is receiving too many requests. Please wait a moment and try again.",
    500: "We're experiencing a temporary server issue. Please try again shortly.",
    502: "ScholarX AI is temporarily unavailable. Please try again shortly.",
    503: "ScholarX AI is currently unavailable. Please try again later.",
    504: "The request took too long to process. Please try again.",
  };

  throw new Error(
    errorMessages[response.status] ||
    "We couldn't process your request. Please try again later."
  );
}

      if (
  typeof data?.reply !== "string" ||
  !data.reply.trim()
) {
  throw new Error(
    "ScholarX AI couldn't generate a response. Please try again."
  );
}

      const aiMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.reply,
        time: new Date(),
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
  console.error("ScholarX chatbot error:", error);

  let userMessage =
    "We couldn't process your request. Please try again.";

  if (error.message === "SESSION_EXPIRED") {
    userMessage =
      "Your session has expired. Please log in again to continue.";
  } else if (error.message === "API_NOT_CONFIGURED") {
    userMessage =
      "ScholarX AI is temporarily unavailable. Please try again later.";
  } else if (error instanceof TypeError) {
    userMessage =
      "Unable to connect to ScholarX AI. Please check your internet connection and try again.";
  } else if (error.message) {
    userMessage = error.message;
  }

  const errorMessage = {
    id: crypto.randomUUID(),
    role: "assistant",
    content: `⚠️ ${userMessage}`,
    time: new Date(),
    isError: true,
  };

  setMessages((prev) => [...prev, errorMessage]);
} finally {
  setIsTyping(false);
}
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (date) => {
    return new Intl.DateTimeFormat("en", {
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  };

  const handlePointerDown = (e) => {
    // Only start dragging for the primary mouse button / touch contact.
    if (e.button !== 0) return;

    const slider = suggestionsRef.current;
    if (!slider) return;

    cancelAnimationFrame(dragState.current.animationFrame);

    dragState.current.startX = e.clientX;
    dragState.current.startScrollLeft = slider.scrollLeft;
    dragState.current.lastX = e.clientX;
    dragState.current.velocity = 0;
    didDrag.current = false;

    setIsDragging(true);

    // Capture on the pressed element (usually the chip), not the scroll row.
    // This keeps the original chip as the click target after pointer release.
    try {
      e.target.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture may be unavailable for a particular target.
    }
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;

    const slider = suggestionsRef.current;
    if (!slider) return;

    const totalDistance = e.clientX - dragState.current.startX;

    // A small movement remains a normal click; only larger movement is a drag.
    if (Math.abs(totalDistance) > 6) {
      didDrag.current = true;
    }

    if (!didDrag.current) return;

    e.preventDefault();
    const distance = e.clientX - dragState.current.lastX;
    dragState.current.velocity = distance;
    slider.scrollLeft -= distance;
    dragState.current.lastX = e.clientX;
  };

  const handlePointerUp = (e) => {
    if (!isDragging) return;

    const slider = suggestionsRef.current;
    setIsDragging(false);

    try {
      if (e.target.hasPointerCapture?.(e.pointerId)) {
        e.target.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore errors when releasing pointer capture.
    }

    // Keep a normal click untouched. Apply momentum only after an actual drag.
    if (!slider || !didDrag.current) return;

    const animate = () => {
      const state = dragState.current;
      if (Math.abs(state.velocity) < 0.3) {
        cancelAnimationFrame(state.animationFrame);
        return;
      }

      slider.scrollLeft -= state.velocity;
      state.velocity *= 0.94;
      state.animationFrame = requestAnimationFrame(animate);
    };

    cancelAnimationFrame(dragState.current.animationFrame);
    dragState.current.animationFrame = requestAnimationFrame(animate);
  };

  return (
    <>
      {/* ===================================================== */}
      {/* CHAT DRAWER OVERLAY */}
      {/* ===================================================== */}

      {isOpen && (
        <div
          className="fixed inset-0 z-998 bg-slate-950/20 backdrop-blur-[2px] sm:bg-transparent sm:backdrop-blur-0"
          onClick={closeChatbot}
        />
      )}

      {/* ===================================================== */}
      {/* CHAT DRAWER */}
      {/* ===================================================== */}

      <aside
        className={`
    fixed z-999
    bottom-0 right-0
    flex flex-col

    h-dvh
    w-full

    sm:bottom-5
    sm:right-5
    sm:h-[min(82dvh,760px)]
    sm:w-115
    md:w-130
    lg:w-160

    overflow-hidden
    rounded-none
    sm:rounded-3xl

    border border-sky-200/70
    bg-white

    shadow-[0_25px_80px_rgba(15,23,42,0.20)]

    transition-all duration-300 ease-out

    ${
      isOpen
        ? "translate-x-0 opacity-100"
        : "pointer-events-none translate-x-[110%] opacity-0"
    }
  `}
      >
        {/* ================================================= */}
        {/* HEADER */}
        {/* ================================================= */}

        <div className="relative shrink-0 overflow-hidden border-b border-sky-100 bg-linear-to-r from-sky-700 via-sky-600 to-cyan-500 px-4 py-3.5 text-white">
          {/* Decorative glow */}
          <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/15 blur-2xl" />

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Bot avatar */}
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/30 bg-white/15 shadow-lg backdrop-blur-md">
                <Bot size={23} strokeWidth={2} />
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold">ScholarX AI</h2>

                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                    Beta
                  </span>
                </div>

                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-sky-50">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.8)]" />
                  Ready to assist
                </div>
              </div>
            </div>

            {/* Close */}
            <button
              type="button"
              onClick={closeChatbot}
              className="flex cursor-pointer h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-white/10 transition hover:bg-white/20"
              aria-label="Close chatbot"
            >
              <X size={19} />
            </button>
          </div>

          {/* Header description */}
          <div className="relative mt-3 flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs text-sky-50 backdrop-blur-sm">
            <Sparkles size={13} className="shrink-0 text-cyan-100" />
            <span>
              Your AI companion for scholarships and study-abroad guidance.
            </span>
          </div>
        </div>

        {/* ================================================= */}
        {/* CHAT BODY */}
        {/* ================================================= */}

        <div className="flex min-h-0 flex-1 flex-col bg-[#F5F9FC]">
          {/* Messages */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-4">
            <div className="space-y-4">
              {/* Date / status */}
              <div className="flex justify-center">
                <span className="rounded-full bg-white px-3 py-1 text-[10px] font-medium text-slate-400 shadow-sm ring-1 ring-slate-200">
                  Today
                </span>
              </div>

              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`flex max-w-[90%] items-end gap-2 sm:max-w-[88%] ${
                      message.role === "user" ? "flex-row-reverse" : ""
                    }`}
                  >
                    {/* Assistant avatar */}
                    {message.role === "assistant" && (
                      <div className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-sky-100 bg-white text-sky-600 shadow-sm">
  <Bot size={15} />
</div>
                    )}

                    <div>
                      <div
                        className={`
  rounded-2xl px-4 py-3 text-[13px] leading-[1.75] shadow-sm
  wrap-break-word

  ${
  message.role === "user"
    ? "rounded-br-md bg-linear-to-br from-sky-500 to-sky-600 text-white shadow-sky-200/50"
    : message.isError
      ? "rounded-bl-md border border-amber-300/70 bg-linear-to-br from-amber-50 via-amber-50 to-orange-50/70 text-amber-900 shadow-[0_4px_16px_rgba(245,158,11,0.10)] ring-1 ring-amber-100/70"
      : "rounded-bl-md border border-slate-200/80 bg-white text-slate-700 shadow-slate-200/40"
}
`}
                                            >
                        {/* Error Warning Header */}
                        {message.isError && (
                          <div className="mb-2 flex items-center gap-2 border-b border-amber-200/70 pb-2">
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-amber-200 bg-amber-100/80">
                              <AlertCircle
                                className="h-3.5 w-3.5 text-amber-700"
                                strokeWidth={2.2}
                              />
                            </div>

                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                              Unable to respond
                            </span>
                          </div>
                        )}

                        {message.role === "assistant" ? (
                          <div className="space-y-2">
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              components={{
                                h2: ({ children }) => (
                                  <h3 className="mb-2 text-sm font-bold text-sky-700">
                                    {children}
                                  </h3>
                                ),
                                h3: ({ children }) => (
                                  <h4 className="mb-1 font-semibold text-slate-800">
                                    {children}
                                  </h4>
                                ),
                                p: ({ children }) => (
                                  <p className="mb-2 last:mb-0">{children}</p>
                                ),
                                ul: ({ children }) => (
                                  <ul className="mb-2 list-disc space-y-1 pl-5">
                                    {children}
                                  </ul>
                                ),
                                ol: ({ children }) => (
                                  <ol className="mb-2 list-decimal space-y-1 pl-5">
                                    {children}
                                  </ol>
                                ),
                                li: ({ children }) => (
                                  <li className="pl-0.5">{children}</li>
                                ),
                                strong: ({ children }) => (
                                  <strong className="font-semibold text-slate-800">
                                    {children}
                                  </strong>
                                ),
                                em: ({ children }) => (
                                  <em className="text-slate-500">{children}</em>
                                ),
                                table: ({ children }) => (
                                  <div className="my-3 w-full overflow-x-auto rounded-xl border border-slate-200">
                                    <table className="w-full min-w-130 border-collapse text-left text-xs">
                                      {children}
                                    </table>
                                  </div>
                                ),

                                thead: ({ children }) => (
                                  <thead className="bg-slate-50 text-slate-700">
                                    {children}
                                  </thead>
                                ),

                                tbody: ({ children }) => (
                                  <tbody className="divide-y divide-slate-100">
                                    {children}
                                  </tbody>
                                ),

                                tr: ({ children }) => (
                                  <tr className="hover:bg-sky-50/40">
                                    {children}
                                  </tr>
                                ),

                                th: ({ children }) => (
                                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">
                                    {children}
                                  </th>
                                ),

                                td: ({ children }) => (
                                  <td className="px-3 py-2.5 align-top leading-relaxed text-slate-600">
                                    {children}
                                  </td>
                                ),
                              }}
                            >
                              {message.content}
                            </ReactMarkdown>
                          </div>
                        ) : (
                          message.content
                        )}
                      </div>

                      <div
                        className={`mt-1 flex items-center gap-1 text-[10px] text-slate-400 ${
                          message.role === "user"
                            ? "justify-end"
                            : "justify-start"
                        }`}
                      >
                        {formatTime(message.time)}

                        {message.role === "user" && <Check size={11} />}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Typing indicator */}
              {isTyping && (
                <div className="flex items-end gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
                    <Sparkles size={14} />
                  </div>

                  <div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 shadow-sm">
                    <div className="flex items-center gap-1">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-400 [animation-delay:-0.3s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-400 [animation-delay:-0.15s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-400" />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* ================================================= */}
          {/* SUGGESTIONS */}
          {/* ================================================= */}

          {!isTyping && (
            <div className="shrink-0 border-t border-slate-100 bg-white px-4 py-2.5">
              {/* Header */}
              <div className="mb-2 flex items-center gap-1.5">
  <Sparkles size={13} className="text-sky-500" />
  <span className="text-[11px] font-semibold tracking-wide text-slate-500">
    SUGGESTED QUESTIONS
  </span>
</div>

              {/* Scrollable Questions */}
              <div
                ref={suggestionsRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`
  flex
  min-w-0
  gap-2
  overflow-x-auto
  overflow-y-hidden
  scrollbar-none
  touch-pan-x
  select-none
  ${isDragging ? "cursor-grabbing" : "cursor-grab"}
`}
              >
                {suggestedQuestions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    disabled={isTyping}
                    onClick={(e) => {
                      e.stopPropagation();

                      if (didDrag.current) {
                        didDrag.current = false;
                        return;
                      }

                      handleSendMessage(question);
                    }}
                    className="
  shrink-0 cursor-pointer whitespace-nowrap
  rounded-full border border-sky-100
  bg-sky-50/80 px-3.5 py-2
  text-[11px] font-medium text-sky-700
  transition-all duration-200
  hover:border-sky-300 hover:bg-sky-100
  active:scale-[0.97]
"
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ================================================= */}
          {/* INPUT */}
          {/* ================================================= */}

          <div className="shrink-0 border-t border-slate-100 bg-white px-3 pb-3 pt-2.5 sm:px-4">
            <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1.5 transition-all duration-200 focus-within:border-sky-300 focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgba(14,165,233,0.08)]">
              <textarea
  ref={inputRef}
  value={input}
  onChange={(e) => setInput(e.target.value)}
  onKeyDown={handleKeyDown}
  rows={1}
  placeholder="Message ScholarX AI..."
  className="max-h-28 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-sm text-slate-700 outline-none placeholder:text-slate-400"
/>

              <button
  type="button"
  onClick={() => handleSendMessage()}
  disabled={!input.trim() || isTyping}
  className="flex cursor-pointer h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-sky-500 to-sky-600 text-white shadow-md shadow-sky-200 transition-all hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-40"
  aria-label="Send message"
>
  <Send size={17} />
</button>
            </div>

            <p className="mt-1.5 text-center text-[9px] leading-relaxed text-slate-400">
  <span className="font-semibold text-sky-600">
    ScholarX AI
  </span>
  {" "}provides AI-generated guidance. Always verify scholarship
  requirements and deadlines with official sources.
</p>
          </div>
        </div>
      </aside>

      
{/* ===================================================== */}
{/* FLOATING CHAT + PUBLIC PAGE SCROLL CONTROLS */}
{/* ===================================================== */}

<div
  className={`fixed bottom-5 z-997 flex items-end gap-2 sm:bottom-7 ${
    isDashboard
      ? "right-19 sm:right-21"
      : "right-5 sm:right-7"
  }`}
>

  {/* CHAT BUTTON */}
  <button
    type="button"
    onClick={() => {
      if (isOpen) {
        closeChatbot();
      } else {
        openChatbot();
      }
    }}
    className={`
      group relative flex h-12 w-12
      items-center justify-center
      rounded-2xl
      border border-sky-300/70
      bg-white/95 text-sky-600
      shadow-[0_8px_30px_rgba(14,165,233,0.18)]
      backdrop-blur-xl
      transition-all duration-200
      hover:-translate-y-1
      hover:border-sky-400
      hover:bg-sky-600
      hover:text-white
      ${isOpen ? "bg-sky-50 text-sky-700" : ""}
    `}
    aria-label="Open ScholarX AI"
  >
    {!isOpen && (
      <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-60" />
        <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-white bg-sky-500" />
      </span>
    )}

    {isOpen ? (
      <ChevronDown size={21} />
    ) : (
      <MessageCircle size={21} />
    )}
  </button>

  {/* PUBLIC PAGE SCROLL CONTROLS */}
  {!isDashboard && (
    <div className="flex flex-col gap-2">

      {/* Scroll to Top */}
      <button
          type="button"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: "smooth",
            })
          }
          aria-label="Scroll to top"
          title="Scroll to top"
          className="group flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-100 bg-white/95 text-sky-600 shadow-lg shadow-slate-900/10 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-sky-300 hover:bg-sky-500 hover:text-white hover:shadow-sky-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2"
        >
          <ArrowUp className="h-5 w-5 transition-transform duration-300 group-hover:-translate-y-0.5" />
        </button>

      {/* Scroll to Bottom */}
      <button
          type="button"
          onClick={() =>
            window.scrollTo({
              top: document.documentElement.scrollHeight,
              behavior: "smooth",
            })
          }
          aria-label="Scroll to top"
          title="Scroll to top"
          className="group flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-100 bg-white/95 text-sky-600 shadow-lg shadow-slate-900/10 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-sky-300 hover:bg-sky-500 hover:text-white hover:shadow-sky-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2"
        >
          <ArrowDown className="h-5 w-5 transition-transform duration-300 group-hover:-translate-y-0.5" />
        </button>

    </div>
  )}
</div>
</>
);
}