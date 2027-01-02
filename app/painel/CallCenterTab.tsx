"use client";

import { useEffect, useState } from "react";
import {
  FileCheck2,
  MessageCircle,
  Upload,
  RefreshCw,
  ShoppingBag,
  Ship,
  ExternalLink,
  Save,
} from "lucide-react";
import { createClient } from "@/lib/supabase";

export type PedidoAssistido = {
  id: string;
  tipo_servico: "compra" | "passagem";
  status: string;
  cliente_nome: string;
  cliente_whatsapp: string;
  endereco_entrega: string | null;
  empresa_nome: string;
  descricao_pedido: string;
  valor_estimado: number | null;
  taxa_entrega: number | null;
  dados_pagamento_empresa: string | null;
  comprovante_pagamento_url: string | null;
  comprovante_embarque_url: string | null;
  observacoes_equipe: string | null;
  created_at: string;
};

const STATUS_OPCOES = [
  { value: "novo", label: "Novo", cor: "bg-blue-100 text-blue-800" },
  { value: "em_cotacao", label: "Em cotação", cor: "bg-amber-100 text-amber-800" },
  { value: "aguardando_pagamento", label: "Aguardando pagamento", cor: "bg-orange-100 text-orange-800" },
  { value: "pago", label: "Pago (conferir)", cor: "bg-emerald-100 text-emerald-800" },
  { value: "em_entrega", label: "Em entrega / embarque", cor: "bg-indigo-100 text-indigo-800" },
  { value: "concluido", label: "Concluído", cor: "bg-slate-200 text-slate-700" },
  { value: "cancelado", label: "Cancelado", cor: "bg-red-100 text-red-700" },
];

export default function CallCenterTab() {
  const [pedidos, setPedidos] = useState<PedidoAssistido[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [salvandoId, setSalvandoId] = useState<string | null>(null);
  const [enviandoBilheteId, setEnviandoBilheteId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [formValor, setFormValor] = useState("");
  const [formTaxa, setFormTaxa] = useState("");
  const [formDadosPag, setFormDadosPag] = useState("");
  const [formObs, setFormObs] = useState("");
  const [formStatus, setFormStatus] = useState("novo");

  async function carregarPedidos() {
    setCarregando(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("pedidos_assistidos")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setPedidos(data as PedidoAssistido[]);
    }
    setCarregando(false);
  }

  useEffect(() => {
    carregarPedidos();
  }, []);

  function abrirEdicao(p: PedidoAssistido) {
    setEditandoId(p.id);
    setFormStatus(p.status);
    setFormValor(p.valor_estimado != null ? String(p.valor_estimado) : "");
    setFormTaxa(p.taxa_entrega != null ? String(p.taxa_entrega) : "");
    setFormDadosPag(p.dados_pagamento_empresa || "");
    setFormObs(p.observacoes_equipe || "");
    setMsg(null);
  }

  async function salvarPedido(id: string) {
    setSalvandoId(id);
    setMsg(null);
    const supabase = createClient();
    const { error } = await supabase
      .from("pedidos_assistidos")
      .update({
        status: formStatus,
        valor_estimado: formValor ? Number(formValor.replace(",", ".")) : null,
        taxa_entrega: formTaxa ? Number(formTaxa.replace(",", ".")) : null,
        dados_pagamento_empresa: formDadosPag.trim() || null,
        observacoes_equipe: formObs.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    setSalvandoId(null);
    if (error) {
      setMsg("Erro ao salvar: " + error.message);
      return;
    }
    setMsg("Pedido atualizado com sucesso!");
    setEditandoId(null);
    await carregarPedidos();
  }

  async function uploadComprovanteEmbarque(pedido: PedidoAssistido, file: File) {
    setEnviandoBilheteId(pedido.id);
    setMsg(null);
    const supabase = createClient();
    const ext = file.name.split(".").pop() || "pdf";
    const fileName = `embarque_${pedido.id.slice(0, 8)}_${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("comprovantes")
      .upload(fileName, file, { upsert: false });

    if (uploadError) {
      setEnviandoBilheteId(null);
      setMsg("Erro ao enviar comprovante: " + uploadError.message);
      return;
    }

    const { data: pubData } = supabase.storage
      .from("comprovantes")
      .getPublicUrl(fileName);

    const { error: updateError } = await supabase
      .from("pedidos_assistidos")
      .update({
        comprovante_embarque_url: pubData.publicUrl,
        status: "concluido",
        updated_at: new Date().toISOString(),
      })
      .eq("id", pedido.id);

    setEnviandoBilheteId(null);
    if (updateError) {
      setMsg("Erro ao vincular comprovante: " + updateError.message);
      return;
    }

    setMsg("Comprovante de embarque/entrega salvo e pedido marcado como concluído!");
    await carregarPedidos();
  }

  const filtrados =
    filtroStatus === "todos"
      ? pedidos
      : pedidos.filter((p) => p.status === filtroStatus);

  function badgeStatus(status: string) {
    const found = STATUS_OPCOES.find((s) => s.value === status);
    return found || { value: status, label: status, cor: "bg-slate-100 text-slate-700" };
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setFiltroStatus("todos")}
            className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
              filtroStatus === "todos"
                ? "bg-[#0F4C5C] text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            Todos ({pedidos.length})
          </button>
          {STATUS_OPCOES.map((st) => {
            const qtd = pedidos.filter((p) => p.status === st.value).length;
            return (
              <button
                key={st.value}
                type="button"
                onClick={() => setFiltroStatus(st.value)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  filtroStatus === st.value
                    ? "bg-[#0F4C5C] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {st.label} ({qtd})
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={carregarPedidos}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Atualizar
        </button>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {msg}
        </div>
      )}

      {carregando ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
          Carregando fila do Call Center...
        </div>
      ) : filtrados.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
          Nenhum pedido encontrado neste filtro.
        </div>
      ) : (
        <div className="space-y-3">
          {filtrados.map((p) => {
            const st = badgeStatus(p.status);
            const zap = p.cliente_whatsapp.replace(/\D/g, "");
            const proto = p.id.slice(0, 8).toUpperCase();
            const isEditing = editandoId === p.id;

            const textoZap = [
              `Olá, ${p.cliente_nome}! Aqui é da equipe MOB'YAUH sobre seu pedido #${proto} (${p.empresa_nome}).`,
              p.valor_estimado != null ? `Valor: R$ ${Number(p.valor_estimado).toFixed(2)}` : null,
              p.taxa_entrega != null ? `Taxa de entrega/serviço: R$ ${Number(p.taxa_entrega).toFixed(2)}` : null,
              p.dados_pagamento_empresa ? `Pagamento direto à empresa: ${p.dados_pagamento_empresa}` : null,
              p.comprovante_embarque_url ? `Seu comprovante de embarque/entrega: ${p.comprovante_embarque_url}` : null,
            ]
              .filter(Boolean)
              .join("\n");

            return (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#0F4C5C]/10 px-2 py-0.5 text-[10px] font-bold text-[#0F4C5C]">
                        {p.tipo_servico === "passagem" ? (
                          <Ship className="h-3 w-3" />
                        ) : (
                          <ShoppingBag className="h-3 w-3" />
                        )}
                        {p.tipo_servico === "passagem" ? "Passagem" : "Compra / Entrega"}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${st.cor}`}>
                        {st.label}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">#{proto}</span>
                    </div>
                    <h3 className="text-sm font-extrabold text-[#0F4C5C]">
                      {p.empresa_nome} — {p.cliente_nome}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      WhatsApp: {p.cliente_whatsapp}
                      {p.endereco_entrega ? ` • Entrega: ${p.endereco_entrega}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {zap && (
                      <a
                        href={`https://wa.me/55${zap}?text=${encodeURIComponent(textoZap)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl bg-[#10B981] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-600 transition"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditandoId(null) : abrirEdicao(p))}
                      className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition"
                    >
                      {isEditing ? "Fechar" : "Atender / Editar"}
                    </button>
                  </div>
                </div>

                <p className="whitespace-pre-line rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  {p.descricao_pedido}
                </p>

                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  {p.comprovante_pagamento_url && (
                    <a
                      href={p.comprovante_pagamento_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700 hover:bg-emerald-100 transition"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      Comprovante do cliente
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  {p.comprovante_embarque_url && (
                    <a
                      href={p.comprovante_embarque_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700 hover:bg-indigo-100 transition"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      Bilhete / nota enviado
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50 transition">
                    <Upload className="h-3.5 w-3.5 text-[#0F4C5C]" />
                    {enviandoBilheteId === p.id
                      ? "Enviando..."
                      : p.comprovante_embarque_url
                      ? "Trocar bilhete/nota"
                      : "Anexar bilhete / nota"}
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadComprovanteEmbarque(p, f);
                      }}
                    />
                  </label>
                </div>

                {isEditing && (
                  <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                          Status
                        </label>
                        <select
                          value={formStatus}
                          onChange={(e) => setFormStatus(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#0F4C5C]"
                        >
                          {STATUS_OPCOES.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                          Valor (R$)
                        </label>
                        <input
                          type="text"
                          value={formValor}
                          onChange={(e) => setFormValor(e.target.value)}
                          placeholder="Ex: 120.00"
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#0F4C5C]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                          Taxa entrega/serviço (R$)
                        </label>
                        <input
                          type="text"
                          value={formTaxa}
                          onChange={(e) => setFormTaxa(e.target.value)}
                          placeholder="Ex: 10.00"
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#0F4C5C]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                        Dados de pagamento direto da empresa (Pix / link)
                      </label>
                      <input
                        type="text"
                        value={formDadosPag}
                        onChange={(e) => setFormDadosPag(e.target.value)}
                        placeholder="Ex: Chave Pix CNPJ da loja ou link de pagamento"
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#0F4C5C]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                        Observações internas da equipe
                      </label>
                      <textarea
                        rows={2}
                        value={formObs}
                        onChange={(e) => setFormObs(e.target.value)}
                        placeholder="Anotações para prestação de contas..."
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#0F4C5C]"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={salvandoId === p.id}
                      onClick={() => salvarPedido(p.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F4C5C] px-3 py-2 text-xs font-bold text-white hover:bg-[#0c3d4a] disabled:opacity-60 transition"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {salvandoId === p.id ? "Salvando..." : "Salvar atendimento"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
