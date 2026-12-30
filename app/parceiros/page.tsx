"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Store, MessageCircle, ExternalLink, CheckCircle2, ImagePlus } from "lucide-react";
import { createClient } from "@supabase/supabase-js";

const PAGBANK_ANUNCIO_URL = "https://pag.ae/82uAbUxEu";

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export default function ParceirosPage() {
  const [modo, setModo] = useState<"anunciar" | "suporte">("anunciar");
  const [negocio, setNegocio] = useState("");
  const [municipio, setMunicipio] = useState("Portel");
  const [endereco, setEndereco] = useState("");
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [descricao, setDescricao] = useState("");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!nome.trim() || !telefone.trim()) return;
    if (modo === "anunciar" && !negocio.trim()) return;

    if (modo === "anunciar") {
      setEnviando(true);
      try {
        const supabase = getSupabase();
        if (supabase) {
          let midiaUrl: string | null = null;

          if (arquivo) {
            const ext = arquivo.name.split(".").pop() || "jpg";
            const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
            const { error: uploadErr } = await supabase.storage
              .from("parceiros")
              .upload(fileName, arquivo, { upsert: false });

            if (uploadErr) throw uploadErr;

            const { data: pub } = supabase.storage.from("parceiros").getPublicUrl(fileName);
            midiaUrl = pub?.publicUrl || null;
          }

          const { error } = await supabase.from("parceiros").insert({
            negocio: negocio.trim(),
            municipio,
            endereco: endereco.trim() || null,
            nome_responsavel: nome.trim(),
            telefone: telefone.trim(),
            descricao: descricao.trim() || null,
            midia_url: midiaUrl,
            valor_mensal: 49.9,
            status_assinatura: "pausada",
            ativo: false,
          });
          if (error) throw error;
        }
      } catch (err) {
        setErro(err instanceof Error ? err.message : "Erro ao salvar cadastro.");
        setEnviando(false);
        return;
      }
      setEnviando(false);
    }

    setEnviado(true);
  }

  return (
    <main className="min-h-screen bg-[#F3F7F7] pb-24">
      <header className="bg-[#0F4C5C] text-white px-4 py-4 flex items-center gap-3 shadow-sm">
        <Link href="/" className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-lg font-extrabold leading-tight">Parceiros &amp; Suporte</h1>
          <p className="text-xs text-white/80">Divulgue sua loja por R$ 49,90/mês</p>
        </div>
      </header>

      <div className="max-w-md mx-auto p-4 space-y-4">
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
          <div className="flex gap-2 mb-4">
            <button
              type="button"
              onClick={() => { setModo("anunciar"); setEnviado(false); setErro(null); }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                modo === "anunciar" ? "bg-[#0F4C5C] text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              <Store className="w-4 h-4" /> Anunciar Loja
            </button>
            <button
              type="button"
              onClick={() => { setModo("suporte"); setEnviado(false); setErro(null); }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                modo === "suporte" ? "bg-[#10B981] text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              <MessageCircle className="w-4 h-4" /> Suporte
            </button>
          </div>

          {enviado ? (
            <div className="py-4 space-y-3">
              <div className="text-center space-y-1">
                <CheckCircle2 className="w-10 h-10 text-[#10B981] mx-auto" />
                <p className="font-extrabold text-[#0F4C5C]">
                  {modo === "anunciar" ? "Cadastro enviado (pausado)" : "Mensagem registrada"}
                </p>
                <p className="text-xs text-slate-600">
                  {modo === "anunciar"
                    ? `Conclua o pagamento de R$ 49,90/mês no PagBank para o admin ativar ${negocio} em ${municipio}.`
                    : "Nossa equipe recebeu seu contato e retornará em breve."}
                </p>
              </div>

              {modo === "anunciar" && (
                <a
                  href={PAGBANK_ANUNCIO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-[#10B981] hover:bg-[#059669] text-white font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2 transition"
                >
                  Pagar R$ 49,90 no PagBank <ExternalLink className="w-4 h-4" />
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  setEnviado(false);
                  setNegocio("");
                  setEndereco("");
                  setDescricao("");
                  setArquivo(null);
                }}
                className="w-full text-xs font-bold text-[#0F4C5C] underline py-1"
              >
                Novo envio
              </button>
            </div>
          ) : (
            <form onSubmit={enviar} className="space-y-3">
              {modo === "anunciar" && (
                <>
                  <div className="rounded-xl bg-[#0F4C5C]/5 border border-[#0F4C5C]/15 p-3 text-xs text-[#0F4C5C]">
                    <span className="font-extrabold">Plano Parceiro Local:</span>{" "}
                    <strong>R$ 49,90/mês</strong> — sua loja aparece na vitrine após confirmação no painel.
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nome do negócio / loja</label>
                    <input
                      required
                      value={negocio}
                      onChange={(e) => setNegocio(e.target.value)}
                      placeholder="Ex: Farmácia do Porto"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F4C5C]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Município</label>
                    <select
                      value={municipio}
                      onChange={(e) => setMunicipio(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F4C5C] bg-white"
                    >
                      <option value="Portel">Portel</option>
                      <option value="Bagre">Bagre</option>
                      <option value="Breves">Breves</option>
                      <option value="Melgaço">Melgaço</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Endereço do estabelecimento</label>
                    <input
                      required
                      value={endereco}
                      onChange={(e) => setEndereco(e.target.value)}
                      placeholder="Ex: Av. Floriano Peixoto, 120 - Centro"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F4C5C]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Foto / banner da loja (opcional)
                    </label>
                    <label className="flex items-center gap-2 w-full rounded-xl border border-dashed border-slate-300 px-3 py-3 text-xs text-slate-600 cursor-pointer hover:border-[#0F4C5C] bg-slate-50">
                      <ImagePlus className="w-4 h-4 text-[#0F4C5C]" />
                      <span className="truncate">
                        {arquivo ? arquivo.name : "Toque para enviar imagem ou logo"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => setArquivo(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Seu nome</label>
                <input
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: João Almeida"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F4C5C]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Telefone / WhatsApp</label>
                <input
                  required
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(91) 99999-9999"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F4C5C]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {modo === "anunciar" ? "O que você vende / promoção" : "Como podemos ajudar?"}
                </label>
                <textarea
                  rows={3}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder={modo === "anunciar" ? "Ex: Entrega rápida no centro e bairro" : "Descreva sua dúvida"}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F4C5C]"
                />
              </div>

              {erro && (
                <p className="text-xs text-red-600 bg-red-50 rounded-xl p-2.5">{erro}</p>
              )}

              <button
                type="submit"
                disabled={enviando}
                className="w-full bg-[#0F4C5C] hover:bg-[#0b3945] disabled:opacity-60 text-white font-bold py-3 rounded-xl text-sm transition"
              >
                {enviando
                  ? "Salvando..."
                  : modo === "anunciar"
                  ? "Cadastrar e pagar R$ 49,90"
                  : "Enviar para o suporte"}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}