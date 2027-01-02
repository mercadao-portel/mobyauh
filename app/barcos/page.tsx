"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Ship,
  Clock,
  MapPin,
  MessageCircle,
  Search,
  Calendar,
  Plus,
  X,
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface SaidaBarco {
  id: string;
  embarcacao: string;
  tipo: string | null;
  origem: string | null;
  destino: string;
  dias_semana: string;
  horario_saida: string;
  porto_embarque: string | null;
  preco: string | null;
  telefone_whatsapp: string | null;
  observacoes: string | null;
}

const TIPOS = ["Todos", "Barco", "Navio", "Lancha"];

export default function BarcosPage() {
  const [saidas, setSaidas] = useState<SaidaBarco[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState("Todos");

  // Estados do formulário de cadastro rápido
  const [mostrarForm, setMostrarForm] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [sucessoForm, setSucessoForm] = useState(false);

  const [embarcacao, setEmbarcacao] = useState("");
  const [tipo, setTipo] = useState("Barco");
  const [origem, setOrigem] = useState("Portel");
  const [destino, setDestino] = useState("");
  const [diasSemana, setDiasSemana] = useState("");
  const [horarioSaida, setHorarioSaida] = useState("");
  const [portoEmbarque, setPortoEmbarque] = useState("");
  const [preco, setPreco] = useState("");
  const [telefoneWhatsapp, setTelefoneWhatsapp] = useState("");
  const [observacoes, setObservacoes] = useState("");

  async function carregar() {
    setCarregando(true);
    const { data, error } = await supabase
      .from("saidas_barcos")
      .select(
        "id, embarcacao, tipo, origem, destino, dias_semana, horario_saida, porto_embarque, preco, telefone_whatsapp, observacoes"
      )
      .eq("ativo", true)
      .order("horario_saida", { ascending: true });

    if (!error && data) {
      setSaidas(data as SaidaBarco[]);
    }
    setCarregando(false);
  }

  useEffect(() => {
    carregar();
  }, []);

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    setErroForm(null);
    setSucessoForm(false);

    if (!embarcacao.trim() || !destino.trim() || !diasSemana.trim() || !horarioSaida.trim()) {
      setErroForm("Preencha embarcação, destino, dias da semana e horário de saída.");
      return;
    }

    setSalvando(true);
    const { error } = await supabase.from("saidas_barcos").insert({
      embarcacao: embarcacao.trim(),
      tipo,
      origem: origem.trim() || "Portel",
      destino: destino.trim(),
      dias_semana: diasSemana.trim(),
      horario_saida: horarioSaida.trim(),
      porto_embarque: portoEmbarque.trim() || null,
      preco: preco.trim() || null,
      telefone_whatsapp: telefoneWhatsapp.trim() || null,
      observacoes: observacoes.trim() || null,
      ativo: true,
    });

    setSalvando(false);

    if (error) {
      setErroForm("Erro ao salvar saída: " + error.message);
      return;
    }

    setEmbarcacao("");
    setTipo("Barco");
    setOrigem("Portel");
    setDestino("");
    setDiasSemana("");
    setHorarioSaida("");
    setPortoEmbarque("");
    setPreco("");
    setTelefoneWhatsapp("");
    setObservacoes("");
    setSucessoForm(true);
    setMostrarForm(false);
    await carregar();
  }

  const termo = busca.trim().toLowerCase();
  const filtradas = saidas.filter((s) => {
    const bateTipo =
      tipoFiltro === "Todos" || (s.tipo || "Barco").toLowerCase() === tipoFiltro.toLowerCase();
    const texto = [s.embarcacao, s.origem, s.destino, s.dias_semana, s.porto_embarque]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    const bateBusca = !termo || texto.includes(termo);
    return bateTipo && bateBusca;
  });

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <header className="sticky top-0 z-20 bg-[#0F4C5C] text-white shadow-sm">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition"
              aria-label="Voltar para início"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="truncate text-sm sm:text-base font-extrabold leading-tight">Barcos e Navios</h1>
              <p className="text-[11px] text-white/80">
                Saídas e horários fluviais a partir de Portel
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setMostrarForm((v) => !v);
              setSucessoForm(false);
              setErroForm(null);
            }}
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-[#10B981] px-3 py-1.5 text-[11px] sm:text-xs font-bold text-white shadow-sm hover:bg-emerald-600 transition"
          >
            {mostrarForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {mostrarForm ? "Fechar" : "Cadastrar saída"}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        {sucessoForm && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
            Saída cadastrada com sucesso! Ela já está visível na lista abaixo.
          </div>
        )}

        {mostrarForm && (
          <form
            onSubmit={handleSalvar}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
          >
            <h2 className="text-sm font-extrabold text-[#0F4C5C]">Cadastrar nova saída fluvial</h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nome da embarcação *
                </label>
                <input
                  required
                  type="text"
                  value={embarcacao}
                  onChange={(e) => setEmbarcacao(e.target.value)}
                  placeholder="Ex: Navio Comandante Souza"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0F4C5C]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tipo</label>
                <select
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#0F4C5C]"
                >
                  <option value="Barco">Barco</option>
                  <option value="Navio">Navio</option>
                  <option value="Lancha">Lancha</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Origem</label>
                <input
                  type="text"
                  value={origem}
                  onChange={(e) => setOrigem(e.target.value)}
                  placeholder="Portel"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0F4C5C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Destino *</label>
                <input
                  required
                  type="text"
                  value={destino}
                  onChange={(e) => setDestino(e.target.value)}
                  placeholder="Ex: Belém, Breves"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0F4C5C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Dias da semana *
                </label>
                <input
                  required
                  type="text"
                  value={diasSemana}
                  onChange={(e) => setDiasSemana(e.target.value)}
                  placeholder="Ex: Seg, Qua e Sex"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0F4C5C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Horário de saída *
                </label>
                <input
                  required
                  type="time"
                  value={horarioSaida}
                  onChange={(e) => setHorarioSaida(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0F4C5C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Porto / Trapiche
                </label>
                <input
                  type="text"
                  value={portoEmbarque}
                  onChange={(e) => setPortoEmbarque(e.target.value)}
                  placeholder="Ex: Trapiche Municipal de Portel"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0F4C5C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Preço (opcional)
                </label>
                <input
                  type="text"
                  value={preco}
                  onChange={(e) => setPreco(e.target.value)}
                  placeholder="Ex: R$ 120,00"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0F4C5C]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                WhatsApp para contato (opcional)
              </label>
              <input
                type="text"
                value={telefoneWhatsapp}
                onChange={(e) => setTelefoneWhatsapp(e.target.value)}
                placeholder="(91) 99999-9999"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0F4C5C]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Observações (opcional)
              </label>
              <textarea
                rows={2}
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Ex: Saída sujeita à maré, chegar 30 min antes"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0F4C5C]"
              />
            </div>

            {erroForm && (
              <p className="rounded-xl bg-red-50 p-2.5 text-xs text-red-600">{erroForm}</p>
            )}

            <button
              type="submit"
              disabled={salvando}
              className="w-full rounded-xl bg-[#0F4C5C] py-2.5 text-xs font-bold text-white hover:bg-[#0c3d4a] disabled:opacity-60 transition"
            >
              {salvando ? "Salvando..." : "Salvar saída"}
            </button>
          </form>
        )}

        <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar destino, barco ou dia (ex: Belém, Breves, Seg)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {TIPOS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTipoFiltro(t)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  tipoFiltro === t
                    ? "bg-[#0F4C5C] text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {carregando ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            Carregando saídas de barcos e navios...
          </div>
        ) : filtradas.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-1">
            <Ship className="mx-auto h-7 w-7 text-slate-300" />
            <p className="text-sm font-bold text-slate-700">Nenhuma saída encontrada</p>
            <p className="text-xs text-slate-500">
              Tente outro destino, limpe os filtros ou clique em &quot;Cadastrar saída&quot;.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtradas.map((s) => {
              const zap = s.telefone_whatsapp ? s.telefone_whatsapp.replace(/\D/g, "") : "";
              return (
                <div
                  key={s.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center rounded-full bg-[#0F4C5C]/10 px-2 py-0.5 text-[10px] font-bold text-[#0F4C5C] mb-1">
                        {s.tipo || "Barco"}
                      </span>
                      <h2 className="text-sm font-extrabold text-[#0F4C5C]">{s.embarcacao}</h2>
                      <p className="text-xs font-semibold text-slate-700">
                        {s.origem || "Portel"} → {s.destino}
                      </p>
                    </div>
                    {s.preco && (
                      <span className="shrink-0 rounded-xl bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                        {s.preco}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 text-xs text-slate-600 sm:grid-cols-2">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                      <span>{s.dias_semana}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                      <span>Saída: <strong>{s.horario_saida}</strong></span>
                    </div>
                    {s.porto_embarque && (
                      <div className="flex items-center gap-1.5 sm:col-span-2">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>{s.porto_embarque}</span>
                      </div>
                    )}
                  </div>

                  {s.observacoes && (
                    <p className="rounded-xl bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600">
                      {s.observacoes}
                    </p>
                  )}

                  {zap && (
                    <a
                      href={`https://wa.me/55${zap}?text=${encodeURIComponent(
                        `Olá! Vi no MOB'YAUH a saída do ${s.embarcacao} (${s.origem || "Portel"} → ${s.destino}) às ${s.horario_saida}. Pode confirmar vaga e horário?`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-3 py-2 text-xs font-bold text-white hover:bg-emerald-600 transition"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Confirmar no WhatsApp
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
