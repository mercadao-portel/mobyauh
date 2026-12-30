"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Send, ShieldCheck, User, Users, Bike } from "lucide-react";
import { createClient } from "@supabase/supabase-js";

type Mensagem = {
  id: string;
  remetente_nome: string;
  remetente_perfil: "admin" | "motorista" | "passageiro";
  destinatario_tipo: "admin" | "motorista" | "passageiro" | "coletivo";
  destinatario_nome: string | null;
  publico_alvo: string | null;
  municipio: string | null;
  conteudo: string;
  created_at: string;
};

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export default function ChatPage() {
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [meuPerfil, setMeuPerfil] = useState<"passageiro" | "motorista" | "admin">("passageiro");
  const [meuNome, setMeuNome] = useState("");
  const [destinoTipo, setDestinoTipo] = useState<"admin" | "motorista" | "passageiro" | "coletivo">("admin");
  const [destinoNome, setDestinoNome] = useState("");
  const [publicoAlvo, setPublicoAlvo] = useState<"todos" | "motoristas" | "passageiros" | "municipio">("todos");
  const [municipio, setMunicipio] = useState("Portel");
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  async function carregar() {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data, error } = await supabase
      .from("chat_mensagens")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) setErro(error.message);
    else setMensagens((data as Mensagem[]) || []);
  }

  useEffect(() => {
    carregar();
  }, []);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!texto.trim() || !meuNome.trim()) {
      setErro("Informe seu nome e a mensagem.");
      return;
    }

    const supabase = getSupabase();
    if (!supabase) return;

    const { error } = await supabase.from("chat_mensagens").insert({
      remetente_nome: meuNome.trim(),
      remetente_perfil: meuPerfil,
      destinatario_tipo: destinoTipo,
      destinatario_nome:
        destinoTipo === "admin"
          ? "Suporte MOB'YAUH"
          : destinoTipo === "coletivo"
          ? publicoAlvo === "municipio"
            ? `Coletivo (${municipio})`
            : `Coletivo (${publicoAlvo})`
          : destinoNome.trim() || "Não especificado",
      publico_alvo: destinoTipo === "coletivo" ? publicoAlvo : null,
      municipio: destinoTipo === "coletivo" && publicoAlvo === "municipio" ? municipio : null,
      conteudo: texto.trim(),
    });

    if (error) {
      setErro(error.message);
      return;
    }

    setTexto("");
    carregar();
  }

  return (
    <main className="min-h-screen bg-[#F3F7F7] flex flex-col">
      <header className="bg-[#0F4C5C] text-white px-4 py-4 flex items-center gap-3 shadow-sm">
        <Link href="/" className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-lg font-extrabold leading-tight">Chat Direcionado &amp; Suporte</h1>
          <p className="text-xs text-white/80">Escolha o destinatário ou envie comunicado (Admin)</p>
        </div>
      </header>

      <div className="max-w-lg w-full mx-auto p-4 flex-1 space-y-4">
        <form onSubmit={enviar} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Seu nome</label>
              <input
                value={meuNome}
                onChange={(e) => setMeuNome(e.target.value)}
                placeholder="Ex: Carlos Silva"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0F4C5C]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Seu perfil</label>
              <select
                value={meuPerfil}
                onChange={(e) => setMeuPerfil(e.target.value as "passageiro" | "motorista" | "admin")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white outline-none focus:border-[#0F4C5C]"
              >
                <option value="passageiro">Passageiro</option>
                <option value="motorista">Motorista</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Para quem enviar?</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setDestinoTipo("admin")}
                className={`py-2 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 border ${
                  destinoTipo === "admin"
                    ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                    : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Suporte Admin
              </button>
              <button
                type="button"
                onClick={() => setDestinoTipo("motorista")}
                className={`py-2 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 border ${
                  destinoTipo === "motorista"
                    ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                    : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                <Bike className="w-3.5 h-3.5" /> Motorista
              </button>
              <button
                type="button"
                onClick={() => setDestinoTipo("passageiro")}
                className={`py-2 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 border ${
                  destinoTipo === "passageiro"
                    ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                    : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                <User className="w-3.5 h-3.5" /> Passageiro
              </button>
              {meuPerfil === "admin" && (
                <button
                  type="button"
                  onClick={() => setDestinoTipo("coletivo")}
                  className={`py-2 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 border ${
                    destinoTipo === "coletivo"
                      ? "bg-[#10B981] text-white border-[#10B981]"
                      : "bg-slate-50 text-slate-600 border-slate-200"
                  }`}
                >
                  <Users className="w-3.5 h-3.5" /> Coletivo
                </button>
              )}
            </div>
          </div>

          {(destinoTipo === "motorista" || destinoTipo === "passageiro") && (
            <input
              value={destinoNome}
              onChange={(e) => setDestinoNome(e.target.value)}
              placeholder={`Nome ou WhatsApp do ${destinoTipo}`}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0F4C5C]"
            />
          )}

          {destinoTipo === "coletivo" && meuPerfil === "admin" && (
            <div className="grid grid-cols-2 gap-2">
              <select
                value={publicoAlvo}
                onChange={(e) =>
                  setPublicoAlvo(e.target.value as "todos" | "motoristas" | "passageiros" | "municipio")
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
              >
                <option value="todos">Todos os usuários</option>
                <option value="motoristas">Todos os motoristas</option>
                <option value="passageiros">Todos os passageiros</option>
                <option value="municipio">Por município</option>
              </select>
              {publicoAlvo === "municipio" && (
                <select
                  value={municipio}
                  onChange={(e) => setMunicipio(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
                >
                  <option value="Portel">Portel</option>
                  <option value="Bagre">Bagre</option>
                  <option value="Breves">Breves</option>
                  <option value="Melgaço">Melgaço</option>
                </select>
              )}
            </div>
          )}

          <div className="flex gap-2">
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Escreva sua mensagem..."
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F4C5C]"
            />
            <button
              type="submit"
              className="bg-[#10B981] hover:bg-[#059669] text-white font-bold px-4 rounded-xl text-xs flex items-center gap-1 transition"
            >
              <Send className="w-4 h-4" /> Enviar
            </button>
          </div>

          {erro && <p className="text-xs text-red-600 bg-red-50 rounded-xl p-2">{erro}</p>}
        </form>

        <section className="space-y-2">
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
            Mensagens recentes
          </h2>
          {mensagens.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6 bg-white rounded-2xl border border-slate-100">
              Nenhuma mensagem enviada ainda.
            </p>
          ) : (
            mensagens.map((m) => (
              <div key={m.id} className="bg-white rounded-2xl p-3.5 shadow-sm border border-slate-100 space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-extrabold text-[#0F4C5C]">
                    {m.remetente_nome} ({m.remetente_perfil})
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                      m.destinatario_tipo === "coletivo"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    Para: {m.destinatario_nome || m.destinatario_tipo}
                  </span>
                </div>
                <p className="text-sm text-slate-700">{m.conteudo}</p>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}