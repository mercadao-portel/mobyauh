"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, Send, MessageCircle } from "lucide-react";

type Mensagem = {
  id: string;
  ride_id: string | null;
  sender_id: string;
  sender_role: string;
  recipient_id: string | null;
  mensagem: string;
  created_at: string;
};

function ChatConteudo() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const rideId = searchParams.get("rideId");
  const recipientId = searchParams.get("recipientId");

  const [userId, setUserId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string>("passageiro");
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  const carregarMensagens = useCallback(async (uid: string, role: string) => {
    const supabase = createClient();
    let query = supabase
      .from("chat_messages")
      .select("id, ride_id, sender_id, sender_role, recipient_id, mensagem, created_at")
      .order("created_at", { ascending: true });

    if (rideId) {
      query = query.eq("ride_id", rideId);
    } else if (role !== "admin") {
      query = query.or(`sender_id.eq.${uid},recipient_id.eq.${uid}`);
    }

    const { data, error } = await query;
    if (error) {
      setErro(error.message);
      return;
    }
    setMensagens(data || []);
  }, [rideId]);

  useEffect(() => {
    const supabase = createClient();
    let ativo = true;

    async function iniciar() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/login");
        return;
      }
      const { data: perfil } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      const role = perfil?.role || "passageiro";
      if (!ativo) return;
      setUserId(user.id);
      setUserRole(role);
      await carregarMensagens(user.id, role);
    }

    iniciar();
    const timer = setInterval(() => {
      if (userId) carregarMensagens(userId, userRole);
    }, 3000);

    return () => {
      ativo = false;
      clearInterval(timer);
    };
  }, [router, carregarMensagens, userId, userRole]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!texto.trim() || !userId) return;
    setEnviando(true);
    setErro("");

    const supabase = createClient();
    const { error } = await supabase.from("chat_messages").insert({
      ride_id: rideId || null,
      sender_id: userId,
      sender_role: userRole,
      recipient_id: recipientId || null,
      mensagem: texto.trim(),
    });

    if (error) {
      setErro(error.message);
    } else {
      setTexto("");
      await carregarMensagens(userId, userRole);
    }
    setEnviando(false);
  }

  return (
    <main className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <header className="bg-[#0F4C5C] text-white px-4 py-3 flex items-center gap-3 shadow">
        <button
          type="button"
          onClick={() => router.back()}
          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-2">
          <MessageCircle className="w-4 h-4" />
          <div>
            <h1 className="text-sm font-bold leading-tight">
              {rideId ? "Chat da Corrida" : "Chat / Suporte"}
            </h1>
            <p className="text-[11px] text-white/80">
              {rideId ? `Corrida #${rideId.slice(0, 8)}` : "Contato entre usuários, motoristas e admin"}
            </p>
          </div>
        </div>
      </header>

      <section className="flex-1 overflow-y-auto p-4 space-y-2.5 max-w-2xl w-full mx-auto">
        {erro && (
          <div className="text-xs bg-red-50 border border-red-200 text-red-700 p-2.5 rounded-xl">
            {erro}
          </div>
        )}
        {mensagens.length === 0 ? (
          <p className="text-center text-xs text-slate-500 mt-8">
            Nenhuma mensagem ainda. Inicie a conversa abaixo.
          </p>
        ) : (
          mensagens.map((m) => {
            const souEu = m.sender_id === userId;
            return (
              <div
                key={m.id}
                className={`flex ${souEu ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs shadow-sm ${
                    souEu
                      ? "bg-[#0F4C5C] text-white rounded-br-sm"
                      : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm"
                  }`}
                >
                  <p className={`text-[10px] font-bold mb-0.5 ${souEu ? "text-white/80" : "text-[#F97316]"}`}>
                    {souEu ? "Você" : m.sender_role.toUpperCase()}
                  </p>
                  <p className="whitespace-pre-wrap">{m.mensagem}</p>
                </div>
              </div>
            );
          })
        )}
      </section>

      <form
        onSubmit={enviar}
        className="bg-white border-t border-slate-200 p-3 flex gap-2 max-w-2xl w-full mx-auto"
      >
        <input
          type="text"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Digite sua mensagem..."
          className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#0F4C5C]"
        />
        <button
          type="submit"
          disabled={enviando || !texto.trim()}
          className="inline-flex items-center gap-1.5 bg-[#F97316] text-white font-bold text-xs px-4 py-2 rounded-xl hover:bg-[#EA580C] disabled:opacity-60"
        >
          <Send className="w-3.5 h-3.5" />
          Enviar
        </button>
      </form>
    </main>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-xs text-slate-500">Carregando chat...</div>}>
      <ChatConteudo />
    </Suspense>
  );
}