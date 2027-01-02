"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ShoppingBag,
  Ship,
  FileCheck2,
  CheckCircle2,
  Send,
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function PedidoPage() {
  const [tipoServico, setTipoServico] = useState<"compra" | "passagem">("compra");
  const [clienteNome, setClienteNome] = useState("");
  const [clienteWhatsapp, setClienteWhatsapp] = useState("");
  const [enderecoEntrega, setEnderecoEntrega] = useState("");
  const [empresaNome, setEmpresaNome] = useState("");
  const [descricaoPedido, setDescricaoPedido] = useState("");
  const [comprovante, setComprovante] = useState<File | null>(null);

  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [protocolo, setProtocolo] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);

    if (
      !clienteNome.trim() ||
      !clienteWhatsapp.trim() ||
      !empresaNome.trim() ||
      !descricaoPedido.trim()
    ) {
      setErro("Preencha seu nome, WhatsApp, loja/embarcação e a descrição do pedido.");
      return;
    }

    setEnviando(true);
    let comprovanteUrl: string | null = null;

    if (comprovante) {
      const ext = comprovante.name.split(".").pop() || "jpg";
      const fileName = `pagamento_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("comprovantes")
        .upload(fileName, comprovante, { upsert: false });

      if (uploadError) {
        setEnviando(false);
        setErro("Erro ao enviar comprovante: " + uploadError.message);
        return;
      }

      const { data: pubData } = supabase.storage
        .from("comprovantes")
        .getPublicUrl(fileName);
      comprovanteUrl = pubData.publicUrl;
    }

    const { data, error } = await supabase
      .from("pedidos_assistidos")
      .insert({
        tipo_servico: tipoServico,
        status: comprovanteUrl ? "pago" : "novo",
        cliente_nome: clienteNome.trim(),
        cliente_whatsapp: clienteWhatsapp.trim(),
        endereco_entrega: tipoServico === "compra" ? enderecoEntrega.trim() || null : null,
        empresa_nome: empresaNome.trim(),
        descricao_pedido: descricaoPedido.trim(),
        comprovante_pagamento_url: comprovanteUrl,
      })
      .select("id")
      .single();

    setEnviando(false);

    if (error) {
      setErro("Erro ao registrar pedido: " + error.message);
      return;
    }

    setProtocolo(data.id.slice(0, 8).toUpperCase());
    setClienteNome("");
    setClienteWhatsapp("");
    setEnderecoEntrega("");
    setEmpresaNome("");
    setDescricaoPedido("");
    setComprovante(null);
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <header className="sticky top-0 z-20 bg-[#0F4C5C] text-white shadow-sm">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3.5">
          <Link
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition"
            aria-label="Voltar para início"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-base font-extrabold leading-tight">
              Fazer Pedido / Suporte
            </h1>
            <p className="text-[11px] text-white/80">
              Compras, entregas e passagens com apoio da equipe MOB&apos;YAUH
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        {protocolo ? (
          <div className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm space-y-3">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#10B981]" />
            <h2 className="text-lg font-extrabold text-[#0F4C5C]">
              Pedido enviado com sucesso!
            </h2>
            <p className="text-xs text-slate-600">
              Protocolo:{" "}
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono font-bold text-[#0F4C5C]">
                #{protocolo}
              </span>
            </p>
            <p className="text-xs text-slate-600">
              Nossa equipe já recebeu seu pedido. O pagamento é feito{" "}
              <strong>direto para a empresa</strong> e, se ainda não anexou o comprovante,
              você pode enviar quando receber os dados pelo WhatsApp.
            </p>
            <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => setProtocolo(null)}
                className="rounded-xl bg-[#0F4C5C] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0c3d4a] transition"
              >
                Fazer outro pedido
              </button>
              <Link
                href="/"
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                Voltar para início
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4"
          >
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                O que você precisa hoje?
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setTipoServico("compra")}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-bold transition ${
                    tipoServico === "compra"
                      ? "border-[#0F4C5C] bg-[#0F4C5C]/10 text-[#0F4C5C]"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <ShoppingBag className="h-4 w-4" />
                  Compra / Entrega
                </button>
                <button
                  type="button"
                  onClick={() => setTipoServico("passagem")}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-bold transition ${
                    tipoServico === "passagem"
                      ? "border-[#0F4C5C] bg-[#0F4C5C]/10 text-[#0F4C5C]"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Ship className="h-4 w-4" />
                  Passagem Fluvial
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Seu nome *
                </label>
                <input
                  required
                  type="text"
                  value={clienteNome}
                  onChange={(e) => setClienteNome(e.target.value)}
                  placeholder="Nome completo"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-[#0F4C5C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Seu WhatsApp *
                </label>
                <input
                  required
                  type="text"
                  value={clienteWhatsapp}
                  onChange={(e) => setClienteWhatsapp(e.target.value)}
                  placeholder="(91) 99999-9999"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-[#0F4C5C]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tipoServico === "compra"
                  ? "Loja / Empresa onde comprar *"
                  : "Barco / Navio / Lancha *"}
              </label>
              <input
                required
                type="text"
                value={empresaNome}
                onChange={(e) => setEmpresaNome(e.target.value)}
                placeholder={
                  tipoServico === "compra"
                    ? "Ex: Supermercado Portel"
                    : "Ex: Navio Comandante Souza"
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-[#0F4C5C]"
              />
            </div>

            {tipoServico === "compra" && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Endereço de entrega
                </label>
                <input
                  type="text"
                  value={enderecoEntrega}
                  onChange={(e) => setEnderecoEntrega(e.target.value)}
                  placeholder="Rua, número, bairro e ponto de referência"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-[#0F4C5C]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tipoServico === "compra"
                  ? "Lista de compras / detalhes *"
                  : "Rota, data e nome(s) do(s) passageiro(s) *"}
              </label>
              <textarea
                required
                rows={4}
                value={descricaoPedido}
                onChange={(e) => setDescricaoPedido(e.target.value)}
                placeholder={
                  tipoServico === "compra"
                    ? "Ex: 2kg arroz, 1 óleo, 1 bandeja de ovos..."
                    : "Ex: Portel -> Belém, saída dia 10/01, passageiro João Silva (CPF/RG se necessário)"
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-[#0F4C5C]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Comprovante de pagamento direto à empresa (opcional)
              </label>
              <p className="text-[11px] text-slate-500 mb-1.5">
                Se você já pagou direto para a loja ou embarcação, anexe aqui para nossa
                equipe fazer a prestação de contas e liberar o envio/bilhete.
              </p>
              <label className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-600 hover:bg-slate-100 transition">
                <FileCheck2 className="h-4 w-4 shrink-0 text-[#0F4C5C]" />
                <span className="truncate">
                  {comprovante
                    ? comprovante.name
                    : "Anexar comprovante (imagem ou PDF)"}
                </span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => setComprovante(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            {erro && (
              <p className="rounded-xl bg-red-50 p-2.5 text-xs text-red-600">{erro}</p>
            )}

            <button
              type="submit"
              disabled={enviando}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] py-3 text-xs font-bold text-white shadow-sm hover:bg-emerald-600 disabled:opacity-60 transition"
            >
              <Send className="h-4 w-4" />
              {enviando ? "Enviando pedido..." : "Enviar pedido para a equipe"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
