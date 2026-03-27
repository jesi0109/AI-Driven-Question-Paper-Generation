import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Send, Bot, User, Loader2 } from "lucide-react";
import ReactMarkdown from "react-markdown";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function ChatbotPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const loadChat = async () => {
      try {
        const history = await apiFetch('/chat');
        setMessages(history);
      } catch (err) {
        console.error("Failed to load chat history", err);
      }
    };
    if (user) loadChat();
  }, [user]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg: Message = { role: "user", content: input.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const { result } = await apiFetch("/generate-questions", {
        method: 'POST',
        body: JSON.stringify({
          prompt: input.trim(),
          type: "chat",
          history: newMessages.slice(-10),
        }),
      });

      const assistantMsg: Message = { role: "assistant", content: result || "I couldn't generate a response." };
      setMessages(prev => [...prev, assistantMsg]);

      // Save messages locally
      if (user) {
        await apiFetch("/chat", {
          method: 'POST',
          body: JSON.stringify({ role: "user", content: userMsg.content }),
        });
        await apiFetch("/chat", {
          method: 'POST',
          body: JSON.stringify({ role: "assistant", content: assistantMsg.content }),
        });
      }
    } catch (err: any) {
      setMessages(prev => [...prev, { role: "assistant", content: "Sorry, an error occurred: " + err.message }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="flex-1 overflow-y-auto space-y-4 pb-4">
        {messages.length === 0 && (
          <div className="text-center py-16">
            <Bot className="h-16 w-16 mx-auto text-primary/30 mb-4" />
            <h3 className="font-display text-xl font-semibold">AI Academic Assistant</h3>
            <p className="text-muted-foreground mt-2 max-w-md mx-auto">
              Ask me anything about your subjects! I can explain concepts, help with doubts, and assist with exam preparation.
            </p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            {msg.role === "assistant" && (
              <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center shrink-0">
                <Bot className="h-4 w-4 text-primary-foreground" />
              </div>
            )}
            <Card className={`max-w-[75%] p-3 ${msg.role === "user" ? "gradient-primary text-primary-foreground" : "bg-card"}`}>
              <div className="prose prose-sm max-w-none dark:prose-invert">
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>
            </Card>
            {msg.role === "user" && (
              <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center shrink-0">
                <User className="h-4 w-4 text-secondary-foreground" />
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center shrink-0">
              <Bot className="h-4 w-4 text-primary-foreground" />
            </div>
            <Card className="p-3">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
            </Card>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="flex gap-2 pt-2 border-t">
        <Input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendMessage()}
          placeholder="Ask a question..."
          disabled={loading}
        />
        <Button onClick={sendMessage} disabled={loading || !input.trim()} className="gradient-primary text-primary-foreground">
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
