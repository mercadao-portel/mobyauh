"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Store, Power, RefreshCw } from "lucide-react";
import { createClient } from "@supabase/supabase-js";

type Parceiro = {
  id: string;
  negocio: string;
  municipio: string;
  nome_responsavel: string;
  telefone: string;
  endereco: string | null;
  midia_url: string | null;
  descricao: string | null;
  valor_mensal: number;
  status_assinatura: "pausada" | "ativa";
  ativo: boolean;
  created_at: string;
};

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export default function PainelParceirosPage() {
  const [itens, setItens] = useState<Parceiro[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  async function carregar() {
    setCarregando(true);
    setErro(null);
    const supabase = getSupabase();
    if (!supabase) {
      setErro("Variáveis do Supabase não configuradas.");
      setCarregando(false);
      return;
    }
    const { data, error } = await supabase
      .from("parceiros")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setErro(error.message);
    } else {
      setItens((data as Parceiro[]) || []);
    }
    setCarregando(false);
  }

  async function alternarAtivo(p: Parceiro) {
    const supabase = getSupabase();
    if (!supabase) return;
    const novoAtivo = !p.ativo;
    const { error } = await supabase
      .from("parceiros")
      .update({
        ativo: novoAtivo,
        status_assinatura: novoAtivo ? "ativa" : "pausada",
      })
      .eq("id", p.id);

    if (error) {
      setErro(error.message);
      return;
    }
    setItens((prev) =>
      prev.map((item) =>
        item.id === p.id
          ? { ...item, ativo: novoAtivo, status_assinatura: novoAtivo ? "ativa" : "pausada" }
          : item
      )
    );
  }

  useEffect(() => {
    carregar();
  }, []);

  return (
    <main className="min-h-screen bg-[#F3F7F7] pb-16">
      <header className="bg-[#0F4C5C] text-white px-4 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <Link href="/painel" className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-lg font-extrabold leading-tight">Parceiros (Anúncios)</h1>
            <p className="text-xs text-white/80">Plano R$ 49,90/mês — ative após pagamento</p>
          </div>
        </div>
        <button
          type="button"
          onClick={carregar}
          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition"
          aria-label="Atualizar lista"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-3">
        {erro && (
          <div className="bg-red-50 text-red-700 text-xs rounded-xl p-3 border border-red-100">
            {erro}
          </div>
        )}

        {carregando ? (
          <p className="text-sm text-slate-500 text-center py-8">Carregando parceiros...</p>
        ) : itens.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center border border-slate-100">
            <Store className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">Nenhum anúncio cadastrado ainda</p>
            <p className="text-xs text-slate-500 mt-1">
              Os cadastros feitos em <strong>/parceiros</strong> aparecerão aqui como pausados.
            </p>
          </div>
        ) : (
          itens.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-extrabold text-[#0F4C5C] text-sm">{p.negocio}</h2>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      p.ativo
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {p.ativo ? "ATIVO" : "PAUSADO"}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  {p.municipio} • {p.nome_responsavel} • {p.telefone}
                </p>
                {p.endereco && (<p className="text-xs text-slate-500">Endereço: {p.endereco}</p>)}
                {p.midia_url && (<img src={p.midia_url} alt={p.negocio} className="mt-2 h-24 w-auto rounded-xl object-cover border border-slate-100" />)}
                <p className="hidden">
                </p>
                {p.descricao && (
                  <p className="text-xs text-slate-500">{p.descricao}</p>
                )}
                <p className="text-[11px] font-bold text-slate-500">
                  R$ {Number(p.valor_mensal || 49.9).toFixed(2).replace(".", ",")}/mês
                </p>
              </div>

              <button
                type="button"
                onClick={() => alternarAtivo(p)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
                  p.ativo
                    ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                    : "bg-[#10B981] text-white hover:bg-[#059669]"
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {p.ativo ? "Pausar" : "Ativar"}
              </button>
            </div>
          ))
        )}
      </div>
    </main>
  );
}