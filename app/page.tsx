"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bike,
  Car,
  Package,
  MapPin,
  Navigation,
  Search,
  Sparkles,
  Store,
  User,
  CheckCircle2,
  AlertCircle,
  XCircle,
  MessageCircle,
  Headset,
  Ship,
  ShoppingBag,
} from "lucide-react";
import { createClient } from "@/lib/supabase";

interface RideCriada {
  id: string;
  tipo_veiculo: string;
  embarque: string;
  destino: string;
  status: string;
  embarque_lat?: number | null;
  embarque_lng?: number | null;
  motorista_lat?: number | null;
  motorista_lng?: number | null;
  codigo_inicio: string | null;
  preco_acordado: number | null;
}

interface PropostaRow {
  id: string;
  ride_id: string;
  driver_id: string;
  valor: number;
  status: string;
  driver_nome?: string | null;
  driver_avatar?: string | null;
}

interface ParceiroHome {
  id: string;
  negocio: string;
  municipio: string;
  categoria: string | null;
  endereco: string | null;
  telefone: string;
  descricao: string | null;
  midia_url: string | null;
}

function normalizarLinkExterno(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const limpo = valor.trim();
  if (!limpo || limpo === "#") return null;
  return /^https?:\/\//i.test(limpo) ? limpo : `https://${limpo}`;
}
function isVideoUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const limpa = url.split("?")[0].split("#")[0].toLowerCase();
  return /\.(mp4|webm|mov|m4v|ogg|ogv)$/.test(limpa) || url.toLowerCase().includes("/video");
}

function extrairUrlLimpa(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const v = valor.trim();
  if (!v || v === "#") return null;
  if (/^https?:\/\//i.test(v)) return v;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(v)) return `https://${v}`;
  return null;
}
function estaAbertoAgora(abertura?: unknown, fechamento?: unknown): boolean | null {
  if (typeof abertura !== "string" || typeof fechamento !== "string") return null;
  const a = abertura.trim();
  const f = fechamento.trim();
  if (!/^\d{2}:\d{2}$/.test(a) || !/^\d{2}:\d{2}$/.test(f)) return null;
  const toMin = (h: string) => {
    const [hh, mm] = h.split(":").map(Number);
    return hh * 60 + mm;
  };
  const now = new Date();
  const agora = now.getHours() * 60 + now.getMinutes();
  const minA = toMin(a);
  const minF = toMin(f);
  if (minA === minF) return true; // 24h
  if (minA < minF) return agora >= minA && agora <= minF;
  return agora >= minA || agora <= minF; // vira a madrugada
}
export default function HomePage() {
  function obterGpsAtual(): Promise<{ lat: number; lng: number } | null> {
    return new Promise((resolve) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    });
  }

  const router = useRouter();
  const [embarque, setEmbarque] = useState("");
  const [destino, setDestino] = useState("");
  const [tipoVeiculo, setTipoVeiculo] = useState<"MOTO" | "CARRO">("MOTO");
  const [nomeUsuario, setNomeUsuario] = useState<string | null>(null);
  const [roleUsuario, setRoleUsuario] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [erro, setErro] = useState("");
  const [rideCriada, setRideCriada] = useState<RideCriada | null>(null);
  const [propostas, setPropostas] = useState<PropostaRow[]>([]);
  const [aceitandoId, setAceitandoId] = useState<string | null>(null);
  const [parceirosAtivos, setParceirosAtivos] = useState<ParceiroHome[]>([]);
  const [carrosselIdx, setCarrosselIdx] = useState(0);
  const [somAtivoId, setSomAtivoId] = useState<string | null>(null);
  const [videoTravadoId, setVideoTravadoId] = useState<string | null>(null);
  const [pausarCarrossel, setPausarCarrossel] = useState(false);
  const [buscaCatalogo, setBuscaCatalogo] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("Todos");
  const [soAbertos, setSoAbertos] = useState(false);
  const [soDelivery, setSoDelivery] = useState(false);

  useEffect(() => {
    setCarrosselIdx(0);
  }, [parceirosAtivos.length, buscaCatalogo, categoriaFiltro, soAbertos, soDelivery]);

  useEffect(() => {
    if (pausarCarrossel || somAtivoId !== null || videoTravadoId !== null || totalAtivos <= 1) return;
    const timer = setInterval(() => {
    if (pausarCarrossel || somAtivoId !== null || videoTravadoId !== null) return;
    setCarrosselIdx((prev) => (prev + 1) % Math.max(totalAtivos, 1));
  }, 7000);
    return () => clearInterval(timer);
  }, [parceirosAtivos.length, pausarCarrossel, somAtivoId, videoTravadoId]);

  const carregarPropostas = useCallback(async (rideId: string) => {
    const supabase = createClient();
    const { data } = await supabase
      .from("ride_proposals")
      .select("id, ride_id, driver_id, valor, status")
      .eq("ride_id", rideId)
      .order("valor", { ascending: true });

    setPropostas(data || []);
  }, []);

  const carregarRideAtiva = useCallback(
    async (userId: string) => {
      const supabase = createClient();
      const { data: rideAtiva } = await supabase
        .from("rides")
        .select(
          "id, tipo_veiculo, embarque, destino, embarque_lat, embarque_lng, motorista_lat, motorista_lng, status, codigo_inicio, preco_acordado"
        )
        .eq("passageiro_id", userId)
        .in("status", ["aguardando_propostas", "em_negociacao", "aceita", "em_andamento"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (rideAtiva) {
        setRideCriada(rideAtiva);
        await carregarPropostas(rideAtiva.id);
      } else {
        setRideCriada(null);
        setPropostas([]);
      }
    },
    [carregarPropostas]
  );

  useEffect(() => {
    let ativo = true;

    async function carregarParceiros() {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from("parceiros")
          .select("id, negocio, municipio, categoria, endereco, telefone, descricao, midia_url, horario_abertura, horario_fechamento, atende_madrugada, faz_delivery")
          .eq("ativo", true)
          .order("created_at", { ascending: false })
          .limit(3);

        if (ativo && data) setParceirosAtivos(data as ParceiroHome[]);
      } catch {
        // Silencioso se a tabela ainda estiver vazia
      }
    }

    async function carregarUsuario() {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user || !ativo) return;

        const { data: perfilRole } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();
        if (ativo && perfilRole?.role) setRoleUsuario(perfilRole.role);

        
        

        const { data: profile } = await supabase
          .from("profiles")
          .select("nome_completo")
          .eq("id", user.id)
          .maybeSingle();

        if (!ativo) return;

        const nome =
          profile?.nome_completo?.trim() ||
          user.email?.split("@")[0] ||
          "passageiro";
        setNomeUsuario(nome.split(" ")[0]);

        await carregarRideAtiva(user.id);
      } catch {
        // Mantem saudacao padrao se nao houver sessao
      }
    }

    carregarParceiros();
    carregarUsuario();
    return () => {
      ativo = false;
    };
  }, [carregarRideAtiva, router]);

  useEffect(() => {
    if (!rideCriada?.id) return;

    const supabase = createClient();
    const canal = supabase
      .channel(`ride-sync-${rideCriada.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "ride_proposals",
          filter: `ride_id=eq.${rideCriada.id}`,
        },
        () => {
          carregarPropostas(rideCriada.id);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "rides",
          filter: `id=eq.${rideCriada.id}`,
        },
        (payload) => {
          const nova = payload.new as RideCriada;
          if (nova.status === "concluida" || nova.status === "cancelada") {
            setRideCriada(null);
            setPropostas([]);
          } else {
            setRideCriada(nova);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [rideCriada?.id, carregarPropostas]);

  async function handleSolicitarCorrida() {
    setErro("");
    setRideCriada(null);
    setPropostas([]);

    const origemLimpa = embarque.trim();
    const destinoLimpo = destino.trim();

    if (!origemLimpa || !destinoLimpo) {
      setErro("Preencha o local de embarque e o destino.");
      return;
    }

    setEnviando(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.push("/login");
        return;
      }

      const coords = await obterGpsAtual();

      const { data, error } = await supabase
        .from("rides")
        .insert({
          passageiro_id: user.id,
          tipo_veiculo: tipoVeiculo,
          embarque: origemLimpa,
          destino: destinoLimpo,
          embarque_lat: coords?.lat ?? null,
          embarque_lng: coords?.lng ?? null,
          status: "aguardando_propostas",
        })
        .select(
          "id, tipo_veiculo, embarque, destino, embarque_lat, embarque_lng, motorista_lat, motorista_lng, status, codigo_inicio, preco_acordado"
        )
        .single();

      if (error) {
        setErro(error.message);
        return;
      }

      setRideCriada(data);
      setEmbarque("");
      setDestino("");
      await carregarPropostas(data.id);
    } catch (err: unknown) {
      setErro(
        err instanceof Error ? err.message : "Erro ao solicitar a corrida."
      );
    } finally {
      setEnviando(false);
    }
  }

  async function cancelarCorrida() {
    if (!rideCriada) return;
    setErro("");
    setCancelando(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("rides")
        .update({ status: "cancelada" })
        .eq("id", rideCriada.id);

      if (error) {
        setErro(error.message);
        return;
      }

      setRideCriada(null);
      setPropostas([]);
    } catch (err: unknown) {
      setErro(
        err instanceof Error ? err.message : "Erro ao cancelar a corrida."
      );
    } finally {
      setCancelando(false);
    }
  }

  async function aceitarProposta(proposta: PropostaRow) {
    if (!rideCriada) return;
    setErro("");
    setAceitandoId(proposta.id);

    try {
      const supabase = createClient();
      const codigoInicio = String(Math.floor(1000 + Math.random() * 9000));

      const { error: propErr } = await supabase
        .from("ride_proposals")
        .update({ status: "aceita" })
        .eq("id", proposta.id);

      if (propErr) {
        setErro(propErr.message);
        return;
      }

      const { data: rideAtualizada, error: rideErr } = await supabase
        .from("rides")
        .update({
          motorista_id: proposta.driver_id,
          preco_acordado: proposta.valor,
          codigo_inicio: codigoInicio,
          status: "aceita",
        })
        .eq("id", rideCriada.id)
        .select(
          "id, tipo_veiculo, embarque, destino, embarque_lat, embarque_lng, motorista_lat, motorista_lng, status, codigo_inicio, preco_acordado"
        )
        .single();

      if (rideErr) {
        setErro(`Falha ao gravar código de início: ${rideErr.message}`);
        return;
      }

      if (!rideAtualizada?.codigo_inicio) {
        setErro(
          "Código de início não foi persistido no banco. Verifique coluna e RLS de rides."
        );
        return;
      }

      setRideCriada(rideAtualizada);
      await carregarPropostas(rideCriada.id);
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : "Erro ao aceitar proposta.");
    } finally {
      setAceitandoId(null);
    }
  }

    const termosBusca = buscaCatalogo.trim().toLowerCase();
  const parceirosFiltrados = parceirosAtivos.filter((p) => {
    const rec = p as unknown as Record<string, unknown>;
    const texto = [p.negocio, p.categoria, p.endereco, p.municipio, rec.descricao]
      .map((v) => (typeof v === "string" ? v.toLowerCase() : ""))
      .join(" ");
    const bateBusca = !termosBusca || texto.includes(termosBusca);
    const bateCategoria = categoriaFiltro === "Todos" || texto.includes(categoriaFiltro.toLowerCase());
    const aberto = estaAbertoAgora(rec.horario_abertura, rec.horario_fechamento);
    const bateAberto = !soAbertos || aberto === true;
    const bateDelivery = !soDelivery || rec.faz_delivery === true;
    return bateBusca && bateCategoria && bateAberto && bateDelivery;
  });
  const totalAtivos = parceirosFiltrados.length;
  const ordenados =
    totalAtivos > 0
      ? Array.from({ length: totalAtivos }, (_, i) => parceirosFiltrados[(carrosselIdx + i) % totalAtivos])
      : [];

  const destaque = ordenados[0] || null;
  const secundario1 = totalAtivos >= 2 ? ordenados[1] : null;
  const secundario2 = totalAtivos >= 3 ? ordenados[2] : null;

  return (
    <div className="min-h-screen bg-[#F3F6F8] pb-28 flex justify-center">
      <main className="w-full max-w-md bg-[#F3F6F8] min-h-screen shadow-sm relative">
        <header className="bg-gradient-to-br from-[#0F4C5C] to-[#16697A] px-5 pt-6 pb-10 rounded-b-3xl shadow-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#10B981] text-white flex items-center justify-center font-extrabold text-lg shadow">
                M
              </div>
              <div>
                <p className="text-xs font-semibold text-white/80">MOB&apos;YAUH</p>
                <h1 className="text-xl font-bold text-white">
                  {nomeUsuario ? `Olá, ${nomeUsuario}!` : "Olá, passageiro!"}
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/chat"
                className="inline-flex items-center gap-1.5 h-10 px-3 rounded-full bg-white/15 text-white text-xs font-bold hover:bg-white/25 transition"
                aria-label="Abrir suporte"
                title="Suporte"
              >
                <Headset className="w-4 h-4" />
                <span>Suporte</span>
              </Link>
              <Link
                href="/painel"
                className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center text-white hover:bg-white/25 transition"
                aria-label="Abrir painel"
                title="Abrir painel"
              >
                <User className="w-5 h-5" />
              </Link>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
            {(roleUsuario === "motorista" || roleUsuario === "admin") && (
              <Link
                href="/corridas"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F97316] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#EA580C] transition shrink-0"
              >
                Fila
              </Link>
            )}
            <Link
              href="/painel"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/25 transition shrink-0"
            >
              Histórico
            </Link>
            <Link
              href="/chat"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/25 transition shrink-0"
            >
              Chat
            </Link>
          </div>
        </header>

        <section className="px-4 -mt-6">
          <div className="bg-white rounded-2xl shadow-md p-4 space-y-3 border border-gray-100">
            <div className="flex items-center gap-2 text-[#0F4C5C] font-extrabold text-lg">
              <Search className="w-5 h-5" />
              <span>PRA ONDE VAMOS?</span>
            </div>

            <div className="flex items-center gap-2 bg-[#F3F6F8] rounded-xl px-3 py-2.5 border border-gray-200 focus-within:border-[#10B981]">
              <MapPin className="w-5 h-5 text-[#10B981] shrink-0" />
              <input
                type="text"
                value={embarque}
                onChange={(e) => setEmbarque(e.target.value)}
                placeholder="ESCREVA SEU LUGAR DE EMBARQUE"
                className="w-full bg-transparent text-sm outline-none placeholder:text-gray-500 text-[#111827]"
              />
            </div>

            <div className="flex items-center gap-2 bg-[#F3F6F8] rounded-xl px-3 py-2.5 border border-gray-200 focus-within:border-[#0F4C5C]">
              <Navigation className="w-5 h-5 text-[#0F4C5C] shrink-0" />
              <input
                type="text"
                value={destino}
                onChange={(e) => setDestino(e.target.value)}
                placeholder="ESCREVA SEU LUGAR DE DESTINO"
                className="w-full bg-transparent text-sm outline-none placeholder:text-gray-500 text-[#111827]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setTipoVeiculo("MOTO")}
                className={`flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition border ${
                  tipoVeiculo === "MOTO"
                    ? "bg-[#10B981]/15 border-[#10B981] text-[#0F4C5C] shadow-sm"
                    : "bg-[#F3F6F8] border-gray-200 text-gray-600"
                }`}
              >
                <Bike className="w-5 h-5" />
                MOTO
              </button>
              <button
                type="button"
                onClick={() => setTipoVeiculo("CARRO")}
                className={`flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition border ${
                  tipoVeiculo === "CARRO"
                    ? "bg-[#10B981]/15 border-[#10B981] text-[#0F4C5C] shadow-sm"
                    : "bg-[#F3F6F8] border-gray-200 text-gray-600"
                }`}
              >
                <Car className="w-5 h-5" />
                CARRO
              </button>
            </div>

            <button
              type="button"
              onClick={handleSolicitarCorrida}
              disabled={enviando}
              className="block text-center w-full bg-[#0F4C5C] text-white font-bold py-3 rounded-xl hover:bg-[#0B3A46] transition text-sm shadow-sm disabled:opacity-60"
            >
              {enviando ? "SOLICITANDO..." : `SOLICITAR ${tipoVeiculo}`}
            </button>

            {erro && (
              <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{erro}</span>
              </div>
            )}

            {rideCriada && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs p-3 rounded-xl space-y-2">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                  <div className="space-y-0.5 flex-1">
                    <p className="font-bold">Corrida ({rideCriada.tipo_veiculo})</p>
                    <p>
                      {rideCriada.embarque} → {rideCriada.destino}
                    </p>
                    <p className="text-[11px] text-emerald-700">
                      Status:{" "}
                      {rideCriada.status === "a_caminho"
                        ? "Motorista a caminho"
                        : rideCriada.status}{" "}
                      · ID: {rideCriada.id.slice(0, 8)}
                    </p>
                    {(rideCriada.status === "aceita" ||
                      rideCriada.status === "a_caminho") && (
                      <div className="mt-2 space-y-2">
                        {rideCriada.status === "a_caminho" && (
                          <div className="rounded-xl bg-orange-50 border border-orange-200 px-3 py-2 text-xs font-bold text-[#EA580C]">
                            O motorista está a caminho! Ao encontrá-lo, informe o
                            código {rideCriada.codigo_inicio}.
                          </div>
                        )}
                        {rideCriada.motorista_lat != null &&
                          rideCriada.motorista_lng != null && (
                            <button
                              type="button"
                              onClick={() => {
                                const origem = `${rideCriada.motorista_lat},${rideCriada.motorista_lng}`;
                                const destinoNav =
                                  rideCriada.embarque_lat != null &&
                                  rideCriada.embarque_lng != null
                                    ? `${rideCriada.embarque_lat},${rideCriada.embarque_lng}`
                                    : encodeURIComponent(
                                        /portel|pa\b/i.test(rideCriada.embarque)
                                          ? rideCriada.embarque
                                          : `${rideCriada.embarque}, Portel - PA`
                                      );
                                const modo =
                                  rideCriada.tipo_veiculo === "MOTO"
                                    ? "two_wheeler"
                                    : "driving";
                                window.open(
                                  `https://www.google.com/maps/dir/?api=1&origin=${origem}&destination=${destinoNav}&travelmode=${modo}&dir_action=navigate`,
                                  "_blank",
                                  "noopener,noreferrer"
                                );
                              }}
                              className="w-full inline-flex items-center justify-center gap-1.5 bg-[#0F4C5C] text-white font-bold text-xs py-2.5 rounded-xl hover:bg-[#16697A] transition"
                            >
                              <MapPin className="w-3.5 h-3.5" />
                              Acompanhar motorista no Maps
                            </button>
                          )}
                        <a
                          href={`/chat?rideId=${rideCriada.id}`}
                          className="w-full inline-flex items-center justify-center gap-1.5 bg-white border border-[#0F4C5C] text-[#0F4C5C] font-bold text-xs py-2.5 rounded-xl hover:bg-slate-50 transition"
                        >
                          Abrir chat com o motorista
                        </a>
                      </div>
                    )}
                    {rideCriada.codigo_inicio && (
                      <p className="text-xs font-extrabold text-[#0F4C5C] pt-1">
                        Código de início: {rideCriada.codigo_inicio}
                        {rideCriada.preco_acordado !== null
                          ? ` · Acordado: R$ ${Number(
                              rideCriada.preco_acordado
                            ).toFixed(2)}`
                          : ""}
                      </p>
                    )}
                  </div>
                </div>

                {(rideCriada.status === "aguardando_propostas" ||
                  rideCriada.status === "em_negociacao" ||
                  rideCriada.status === "aceita") && (
                  <button
                    type="button"
                    disabled={cancelando}
                    onClick={cancelarCorrida}
                    className="w-full inline-flex items-center justify-center gap-1.5 bg-white border border-red-200 text-red-700 font-bold text-[11px] py-2 rounded-lg hover:bg-red-50 transition disabled:opacity-60"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    {cancelando ? "Cancelando..." : "Cancelar corrida"}
                  </button>
                )}

                {propostas.length > 0 && (
                  <div className="space-y-1.5 pt-1 border-t border-emerald-200">
                    <p className="font-bold text-[11px]">Propostas recebidas:</p>
                    {propostas.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between bg-white rounded-lg px-2.5 py-2 border border-emerald-100"
                      >
                        <span className="font-bold text-[#0F4C5C]">
                          R$ {Number(p.valor).toFixed(2)} · {p.status}
                        </span>
                        {rideCriada.status !== "aceita" &&
                          rideCriada.status !== "em_andamento" &&
                          p.status === "pendente" && (
                            <button
                              type="button"
                              disabled={aceitandoId === p.id}
                              onClick={() => aceitarProposta(p)}
                              className="bg-[#10B981] text-white font-bold text-[11px] px-3 py-1 rounded-lg hover:bg-[#059669] disabled:opacity-60"
                            >
                              {aceitandoId === p.id ? "Aceitando..." : "Aceitar"}
                            </button>
                          )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* CARD DE ANÚNCIO 1 (EM CIMA — onde você circulou em vermelho) */}
        <section className="px-4 mt-5">
          {destaque ? (
            <div className="block bg-white rounded-2xl overflow-hidden shadow-md border border-gray-100 hover:border-[#10B981] transition">
              <div className="h-36 w-full bg-[#0F4C5C]/10 relative">
                {destaque.midia_url ? (
                  isVideoUrl(destaque.midia_url) ? (
                    <>
                      <video preload="metadata"
                        src={destaque.midia_url}
                        autoPlay
                        loop
                        playsInline
                        muted={somAtivoId !== destaque.id}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSomAtivoId((prev) => {
    const next = prev === destaque.id ? null : destaque.id;
    setVideoTravadoId(next);
    document.querySelectorAll("video").forEach((el) => {
    const isCurrent = el.getAttribute("src") === destaque.midia_url;
    el.muted = !isCurrent || next === null;
    if (!isCurrent && next !== null) el.pause();
  });
    return next;
  });
                        }}
                        aria-label={somAtivoId === destaque.id ? "Desativar som" : "Ativar som"}
                        className="absolute top-3 right-3 z-10 bg-black/65 hover:bg-black/80 text-white text-[11px] font-bold px-2.5 py-1 rounded-full backdrop-blur-sm"
                      >
                        {somAtivoId === destaque.id ? "Som ON" : "Sem som"}
                      </button>
                    </>
                  ) : (
                    <img
                      src={destaque.midia_url}
                      alt={destaque.negocio}
                      className="h-full w-full object-cover"
                    />
                  )
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-[#0F4C5C]/40">
                    <Store className="w-10 h-10" />
                  </div>
                )}
                <span className="absolute top-3 left-3 bg-[#F97316] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                  DESTAQUE • {destaque.categoria || "Parceiro"}
                </span>
              </div>
              <div className="p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-[#0F4C5C] truncate">
                    {destaque.negocio}
                  </p>
                                    {(() => {
                    const rec = destaque as unknown as Record<string, unknown>;
                    const linkUrl = extrairUrlLimpa(rec.link_url ?? rec.site_url ?? rec.url ?? rec.link ?? destaque.endereco);
                    if (!linkUrl) return null;
                    return (
                      <a
                        href={linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-[11px] text-[#0F4C5C] underline hover:opacity-80 truncate block"
                      >
                        {linkUrl}
                      </a>
                    );
                  })()}
                  {(() => {
                    const rec = destaque as unknown as Record<string, unknown>;
                    const abertura = rec.horario_abertura as string | null | undefined;
                    const fechamento = rec.horario_fechamento as string | null | undefined;
                    const madrugada = rec.atende_madrugada === true;
                    const delivery = rec.faz_delivery === true;
                    const aberto = estaAbertoAgora(abertura, fechamento);
                    const temHorario = Boolean(abertura && fechamento);
                    if (!temHorario && !madrugada && !delivery) return null;
                    return (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {aberto !== null && (
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              aberto
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {aberto ? "Aberto agora" : "Fechado"}
                          </span>
                        )}
                        {temHorario && (
                          <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                            {abertura} às {fechamento}
                          </span>
                        )}
                        {madrugada && (
                          <span className="inline-flex items-center rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                            Madrugada
                          </span>
                        )}
                        {delivery && (
                          <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            Delivery
                          </span>
                        )}
                      </div>
                    );
                  })()}
                </div>
                <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                  {destaque.telefone && (
                    <a
                      href={`https://wa.me/55${String(destaque.telefone).replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 inline-flex items-center gap-1 bg-[#10B981] text-white font-bold text-[11px] px-3 py-1.5 rounded-full hover:opacity-90"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                    </a>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <Link
              href="/parceiros"
              className="block bg-gradient-to-r from-[#0F4C5C] to-[#10B981] rounded-2xl p-4 shadow-md text-white hover:opacity-95 transition"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1 bg-[#F97316] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                    <Sparkles className="w-3 h-3" /> ESPAÇO DE ANÚNCIO
                  </span>
                  <h2 className="text-lg font-extrabold leading-tight">
                    Sua loja em destaque aqui!
                  </h2>
                  <p className="text-xs text-white/90">
                    Coloque seu banner e fale direto no WhatsApp com clientes de
                    toda a cidade.
                  </p>
                  <span className="inline-block mt-1 bg-white text-[#0F4C5C] font-bold text-xs px-4 py-1.5 rounded-full shadow-sm">
                    Anunciar agora
                  </span>
                </div>
                <div className="w-20 h-20 rounded-2xl bg-white/15 text-white flex flex-col items-center justify-center shrink-0 backdrop-blur-sm">
                  <Store className="w-9 h-9" />
                  <span className="text-[10px] font-bold mt-0.5">ANÚNCIO</span>
                </div>
              </div>
            </Link>
          )}
        </section>

        {/* CARDS DE ANÚNCIOS 2 (EM BAIXO — onde você marcou os dois X em vermelho) */}
        <section className="px-4 mt-5">
          <div className="mb-3 space-y-2">
            <input
              type="text"
              value={buscaCatalogo}
              onChange={(e) => setBuscaCatalogo(e.target.value)}
              placeholder="Buscar lanchonete, açaí, mercado, navio..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
            />
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSoAbertos((v) => !v)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  soAbertos
                    ? "bg-emerald-600 text-white"
                    : "border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                }`}
              >
                Aberto agora
              </button>
              <button
                type="button"
                onClick={() => setSoDelivery((v) => !v)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  soDelivery
                    ? "bg-amber-500 text-white"
                    : "border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                }`}
              >
                Faz delivery
              </button>
              {["Todos", "Lanchonete", "Açaí", "Mercado", "Delivery", "Barco"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoriaFiltro(cat)}
                  className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    categoriaFiltro === cat
                      ? "bg-[#0F4C5C] text-white"
                      : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-bold text-[#0F4C5C] whitespace-nowrap">
              Anúncios e parceiros na sua cidade
            </h3>
            <Link
              href="/parceiros"
              className="text-xs font-bold text-[#10B981] shrink-0 whitespace-nowrap hover:underline"
            >
              Ver todos
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[secundario1, secundario2].map((p, idx) =>
              p ? (
                <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 flex flex-col hover:border-[#10B981] transition">
                  <div className="h-24 w-full bg-[#0F4C5C]/10 relative">
                    {p.midia_url ? (
                      isVideoUrl(p.midia_url) ? (
                        <video preload="metadata"
                          src={p.midia_url}
                          autoPlay
                          loop={videoTravadoId !== p.id}
                          playsInline
                          muted={somAtivoId !== p.id}
                          onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
    setSomAtivoId((prev) => {
      const next = prev === p.id ? null : p.id;
      setVideoTravadoId(next);
      document.querySelectorAll("video").forEach((el) => {
    const isCurrent = el.getAttribute("src") === p.midia_url;
    el.muted = !isCurrent || next === null;
    if (!isCurrent && next !== null) el.pause();
  });
      return next;
    });
  }}
                          onEnded={() => {
                            setVideoTravadoId((prev) => (prev === p.id ? null : prev));
                            setSomAtivoId((prev) => (prev === p.id ? null : prev));
                          }}
                          className="h-full w-full object-cover cursor-pointer"
                        />
                      ) : (
                        <img
                          src={p.midia_url}
                          alt={p.negocio}
                          className="h-full w-full object-cover"
                        />
                      )
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-[#0F4C5C]/40">
                        <Store className="w-6 h-6" />
                      </div>
                    )}
                  </div>
                  <div className="p-2.5 space-y-0.5">
                    <p className="text-xs font-extrabold text-[#111827] truncate">
                      {p.negocio}
                    </p>
                    <p className="text-[10px] text-gray-500 truncate">
                      {p.categoria || "Parceiro"}
                    </p>
                      {(() => {
                        const rec = p as unknown as Record<string, unknown>;
                        const linkUrl = extrairUrlLimpa(rec.link_url ?? rec.site_url ?? rec.url ?? rec.link ?? p.endereco);
                        if (!linkUrl) return null;
                        return (
                          <a
                            href={linkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="mt-1 block truncate text-[10px] font-medium text-[#0F4C5C] underline hover:opacity-80"
                          >
                            {linkUrl}
                          </a>
                        );
                      })()}
                      <div className="mt-2 flex flex-col gap-1.5" onClick={(e) => e.stopPropagation()}>
                        {p.telefone && (
                          <a
                            href={`https://wa.me/55${String(p.telefone).replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#10B981] px-2 py-1.5 text-[10px] font-extrabold text-white shadow-sm hover:opacity-90"
                          >
                            <MessageCircle className="w-3 h-3" /> WhatsApp
                          </a>
                        )}
                      </div>
                  </div>
                </div>
              ) : (
                <Link
                  key={`slot-${idx}`}
                  href="/parceiros"
                  className="bg-white rounded-2xl p-3.5 shadow-sm border border-dashed border-gray-200 flex flex-col justify-between min-h-[125px] hover:border-[#F97316] transition"
                >
                  <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center mb-2">
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#111827]">
                      Anuncie sua loja
                    </p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Espaço disponível para o seu banner.
                    </p>
                  </div>
                </Link>
              )
            )}
          </div>
        </section>

        <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-white rounded-full shadow-lg border border-gray-200 px-3 py-2 flex items-center gap-2 z-50">
          <Link
            href="/corridas?modo=entrega"
            className="flex items-center gap-1.5 text-gray-600 hover:text-[#0F4C5C] font-semibold text-xs px-4 py-2.5 rounded-full transition"
          >
            <Package className="w-4 h-4" />
            <span>Entregador</span>
          </Link>
          <Link
            href="/parceiros"
            className="flex items-center gap-1.5 text-gray-600 hover:text-[#0F4C5C] font-semibold text-xs px-4 py-2.5 rounded-full transition"
          >
            <Store className="w-4 h-4" />
            <span>Parceiros</span>
          </Link>
          <Link
            href="/barcos"
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 transition shrink-0 whitespace-nowrap"
          >
            <Ship className="h-4 w-4 text-[#0F4C5C]" />
            <span>Barcos</span>
          </Link>
          <Link
            href="/pedido"
            className="flex items-center gap-1.5 rounded-full bg-[#10B981] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-600 transition shrink-0 whitespace-nowrap"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Pedido</span>
          </Link>
        </nav>
      </main>
    </div>
  );
}