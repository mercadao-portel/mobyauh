"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Store,
  Power,
  RefreshCw,
  FileCheck2,
  MapPin,
  Pencil,
  X,
  ImagePlus,
  Trash2,
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";

type Parceiro = {
  id: string;
  negocio: string;
  categoria: string | null;
  municipio: string;
  endereco: string | null;
  nome_responsavel: string;
  telefone: string;
  descricao: string | null;
  midia_url: string | null;
  comprovante_url: string | null;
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
  const [editando, setEditando] = useState<Parceiro | null>(null);
  const [novoBanner, setNovoBanner] = useState<File | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function carregar() {
    setCarregando(true);
    setErro(null);
    const supabase = getSupabase();
    if (!supabase) {
      alert("Supabase não configurado no navegador.");
      return;
    }
    if (!supabase) {
      setErro("Supabase não configurado.");
      setCarregando(false);
      return;
    }
    const { data, error } = await supabase
      .from("parceiros")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) setErro(error.message);
    else setItens((data as Parceiro[]) || []);
    setCarregando(false);
  }

  async function alternarAtivo(p: Parceiro) {
    const supabase = getSupabase();
    if (!supabase) {
      alert("Supabase não configurado no navegador.");
      return;
    }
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

  async function salvarEdicao(e: React.FormEvent) {
    e.preventDefault();
    if (!editando) return;
    const supabase = getSupabase();
    if (!supabase) {
      alert("Supabase não configurado no navegador.");
      return;
    }
    if (!supabase) return;

    setSalvando(true);
    setErro(null);
    try {
      let midiaUrl = editando.midia_url;

      if (novoBanner) {
        const ext = novoBanner.name.split(".").pop() || "jpg";
        const fileName = `admin-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("parceiros")
          .upload(fileName, novoBanner, { upsert: false });
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from("parceiros").getPublicUrl(fileName);
        midiaUrl = pub?.publicUrl || midiaUrl;
      }

      const { error } = await supabase
        .from("parceiros")
        .update({
          negocio: editando.negocio.trim(),
          categoria: editando.categoria || "Comércio",
          municipio: editando.municipio,
          endereco: editando.endereco?.trim() || null,
          telefone: editando.telefone.trim(),
          descricao: editando.descricao?.trim() || null,
          midia_url: midiaUrl,
        })
        .eq("id", editando.id);

      if (error) throw error;

      setEditando(null);
      setNovoBanner(null);
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao salvar edição.");
    } finally {
      setSalvando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  async function excluirParceiro(p: { id: string; negocio: string }) {
    const ok = window.confirm(`Deseja realmente excluir o anúncio "${p.negocio}"? Essa ação não pode ser desfeita.`);
    if (!ok) return;
    const supabase = getSupabase();
    if (!supabase) {
      alert("Supabase não configurado no navegador.");
      return;
    }
    const { error } = await supabase.from("parceiros").delete().eq("id", p.id);
    if (error) {
      alert("Erro ao excluir anúncio: " + error.message);
      return;
    }
    setItens((prev: Parceiro[]) => prev.filter((item: Parceiro) => item.id !== p.id));
  }

  return (
    <main className="min-h-screen bg-[#F3F7F7] pb-16">
      <header className="bg-[#0F4C5C] text-white px-4 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <Link href="/painel" className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-lg font-extrabold leading-tight">Gestão de Parceiros</h1>
            <p className="text-xs text-white/80">Ative, pause ou edite banners e dados</p>
          </div>
        </div>
        <button
          type="button"
          onClick={carregar}
          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-3">
        {erro && (
          <div className="bg-red-50 text-red-700 text-xs rounded-xl p-3 border border-red-100">{erro}</div>
        )}

        {carregando ? (
          <p className="text-sm text-slate-500 text-center py-8">Carregando parceiros...</p>
        ) : itens.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center border border-slate-100">
            <Store className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">Nenhum anúncio cadastrado ainda</p>
          </div>
        ) : (
          itens.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100"
            >
              {p.midia_url && (
                <img src={p.midia_url} alt={p.negocio} className="h-44 w-full object-cover border-b border-slate-100" />
              )}
              <div className="p-4 flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-extrabold text-[#0F4C5C] text-sm">{p.negocio}</h2>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        p.ativo ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {p.ativo ? "ATIVO NA VITRINE" : "PAUSADO"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {p.categoria || "Comércio"} • {p.nome_responsavel} • {p.telefone}
                  </p>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    {p.endereco ? `${p.endereco} — ${p.municipio}` : p.municipio}
                  </p>
                  {p.descricao && <p className="text-xs text-slate-500">{p.descricao}</p>}
                  {p.comprovante_url && (
                    <a
                      href={p.comprovante_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0F4C5C] underline mt-1"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" /> Ver comprovante
                    </a>
                  )}
                </div>

                <div className="flex flex-col gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => alternarAtivo(p)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
                      p.ativo
                        ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                        : "bg-[#10B981] text-white hover:bg-[#059669]"
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {p.ativo ? "Pausar" : "Ativar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => excluirParceiro(p)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 text-xs font-bold border border-red-200 transition"
                    title="Excluir anúncio"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Excluir
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditando(p);
                      setNovoBanner(null);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 text-[#0F4C5C] hover:bg-slate-200 transition"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Editar
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal de Edição de Anúncio */}
      {editando && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={salvarEdicao}
            className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-4 space-y-3 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-[#0F4C5C] text-base">Editar anúncio</h2>
              <button
                type="button"
                onClick={() => setEditando(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Trocar banner (opcional)
              </label>
              <label className="flex items-center gap-2 w-full rounded-xl border-2 border-dashed border-[#10B981]/50 px-3 py-2.5 text-xs text-[#0F4C5C] cursor-pointer bg-[#10B981]/5">
                <ImagePlus className="w-4 h-4 text-[#10B981]" />
                <span className="truncate font-bold">
                  {novoBanner ? novoBanner.name : "Selecionar novo banner"}
                </span>
                <input
                  type="file"
                  accept="image/*,video/mp4,video/webm,video/quicktime"
                  className="hidden"
                  onChange={(e) => setNovoBanner(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nome da loja</label>
              <input
                required
                value={editando.negocio}
                onChange={(e) => setEditando({ ...editando, negocio: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Categoria</label>
                <select
                  value={editando.categoria || "Comércio"}
                  onChange={(e) => setEditando({ ...editando, categoria: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  <option value="Comércio">Comércio</option>
                  <option value="Alimentação">Alimentação</option>
                  <option value="Farmácia">Farmácia</option>
                  <option value="Serviços">Serviços</option>
                  <option value="Moda">Moda</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Município</label>
                <select
                  value={editando.municipio}
                  onChange={(e) => setEditando({ ...editando, municipio: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  <option value="Portel">Portel</option>
                  <option value="Bagre">Bagre</option>
                  <option value="Breves">Breves</option>
                  <option value="Melgaço">Melgaço</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Endereço</label>
              <input
                value={editando.endereco || ""}
                onChange={(e) => setEditando({ ...editando, endereco: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp</label>
              <input
                required
                value={editando.telefone}
                onChange={(e) => setEditando({ ...editando, telefone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Descrição</label>
              <textarea
                rows={2}
                value={editando.descricao || ""}
                onChange={(e) => setEditando({ ...editando, descricao: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={salvando}
              className="w-full bg-[#0F4C5C] text-white font-bold py-3 rounded-xl text-sm disabled:opacity-60"
            >
              {salvando ? "Salvando..." : "Salvar alterações"}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}