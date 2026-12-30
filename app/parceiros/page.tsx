"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Store, MessageCircle, ExternalLink, CheckCircle2 } from "lucide-react";

const PAGBANK_ANUNCIO_URL = "https://pag.ae/82uAbUxEu";

export default function ParceirosPage() {
  const [modo, setModo] = useState<"anunciar" | "suporte">("anunciar");
  const [negocio, setNegocio] = useState("");
  const [municipio, setMunicipio] = useState("Portel");
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [descricao, setDescricao] = useState("");
  const [enviado, setEnviado] = useState(false);

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim() || !telefone.trim()) return;
    if (modo === "anunciar" && !negocio.trim()) return;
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
          <p className="text-xs text-white/80">Cadastro de lojas (ativação no painel) e atendimento</p>
        </div>
      </header>

      <div className="max-w-md mx-auto p-4 space-y-4">
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
          <div className="flex gap-2 mb-4">
            <button
              type="button"
              onClick={() => { setModo("anunciar"); setEnviado(false); }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                modo === "anunciar" ? "bg-[#0F4C5C] text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              <Store className="w-4 h-4" /> Anunciar Loja
            </button>
            <button
              type="button"
              onClick={() => { setModo("suporte"); setEnviado(false); }}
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
                  {modo === "anunciar" ? "Cadastro enviado (status: pausada)" : "Mensagem registrada"}
                </p>
                <p className="text-xs text-slate-600">
                  {modo === "anunciar"
                    ? `Conclua o pagamento no PagBank para o admin ativar ${negocio} em ${municipio}.`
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
                  Pagar anúncio no PagBank <ExternalLink className="w-4 h-4" />
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  setEnviado(false);
                  setNegocio("");
                  setDescricao("");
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

              {modo === "anunciar" && (
                <p className="text-[11px] text-slate-500 bg-slate-50 rounded-xl p-2.5">
                  Após enviar, você será direcionado ao PagBank (<strong>{PAGBANK_ANUNCIO_URL}</strong>). O anúncio entra como <strong>pausado</strong> até sua ativação no <strong>/painel</strong>.
                </p>
              )}

              <button
                type="submit"
                className="w-full bg-[#0F4C5C] hover:bg-[#0b3945] text-white font-bold py-3 rounded-xl text-sm transition"
              >
                {modo === "anunciar" ? "Cadastrar e ir para pagamento" : "Enviar para o suporte"}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}