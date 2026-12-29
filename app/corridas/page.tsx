"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bike,
  Car,
  MapPin,
  Navigation,
  Send,
  Play,
  Flag,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase";

interface RideRow {
  id: string;
  passageiro_id: string;
  motorista_id: string | null;
  tipo_veiculo: string;
  embarque: string;
  destino: string;
  embarque_lat?: number | null;
  embarque_lng?: number | null;
  status: string;
  codigo_inicio: string | null;
  preco_acordado: number | null;
  created_at: string;
}

export default function CorridasPage() {
  const router = useRouter();
  const [rides, setRides] = useState<RideRow[]>([]);
  const [filtroVeiculo, setFiltroVeiculo] = useState<"TODOS" | "MOTO" | "CARRO">("TODOS");
  const [userId, setUserId] = useState<string | null>(null);
  const [assinaturaAtiva, setAssinaturaAtiva] = useState<boolean>(true);
  const [propostasEnviadas, setPropostasEnviadas] = useState<Record<string, number>>({});
  const [valores, setValores] = useState<Record<string, string>>({});
  const [codigos, setCodigos] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [acaoId, setAcaoId] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  const carregarCorridas = useCallback(async () => {
    setErro("");
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setUserId(user.id);

      const { data: profile } = await supabase
        .from("profiles")
        .select("role, status_assinatura")
        .eq("id", user.id)
        .maybeSingle();

      if (profile?.role === "motorista") {
        setAssinaturaAtiva(profile.status_assinatura === "ativa");
      }

      const { data, error } = await supabase
        .from("rides")
        .select(
          "id, passageiro_id, motorista_id, tipo_veiculo, embarque, destino, embarque_lat, embarque_lng, status, codigo_inicio, preco_acordado, created_at"
        )
        .in("status", ["aguardando_propostas", "em_negociacao", "aceita", "a_caminho", "em_andamento"])
        .order("created_at", { ascending: false });

      if (error) {
        setErro(error.message);
        return;
      }

      const listaRides = data || [];
      setRides(listaRides);

      if (listaRides.length > 0) {
        const ids = listaRides.map((r) => r.id);
        const { data: minhasPropostas } = await supabase
          .from("ride_proposals")
          .select("ride_id, valor")
          .eq("driver_id", user.id)
          .in("ride_id", ids);

        const mapa: Record<string, number> = {};
        for (const p of minhasPropostas || []) {
          mapa[p.ride_id] = Number(p.valor);
        }
        setPropostasEnviadas(mapa);
      } else {
        setPropostasEnviadas({});
      }
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : "Erro ao carregar corridas.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    carregarCorridas();
    const intervalo = setInterval(() => {
      carregarCorridas();
    }, 4000);
    const aoFocar = () => carregarCorridas();
    window.addEventListener("focus", aoFocar);
    document.addEventListener("visibilitychange", aoFocar);
    return () => {
      clearInterval(intervalo);
      window.removeEventListener("focus", aoFocar);
      document.removeEventListener("visibilitychange", aoFocar);
    };
  }, [carregarCorridas]);

  useEffect(() => {
    const supabase = createClient();
    const canal = supabase
      .channel("fila-corridas-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "rides",
        },
        () => {
          carregarCorridas();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [carregarCorridas]);

  async function enviarProposta(rideId: string) {
    setErro("");
    setMensagem("");
    if (!userId) {
      router.push("/login");
      return;
    }
    if (!assinaturaAtiva) {
      setErro("Assinatura inativa. Regularize no painel para enviar propostas.");
      return;
    }
    if (propostasEnviadas[rideId] !== undefined) {
      setErro("Voce ja enviou proposta para esta corrida.");
      return;
    }

    const bruto = (valores[rideId] || "").replace(",", ".").trim();
    const valorNum = Number(bruto);
    if (!bruto || Number.isNaN(valorNum) || valorNum <= 0) {
      setErro("Informe um valor valido para a proposta.");
      return;
    }

    setAcaoId(rideId);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("ride_proposals").insert({
        ride_id: rideId,
        driver_id: userId,
        valor: valorNum,
        status: "pendente",
      });

      if (error) {
        setErro(error.message);
        return;
      }

      await supabase.from("rides").update({ status: "em_negociacao" }).eq("id", rideId);
      setPropostasEnviadas((prev) => ({ ...prev, [rideId]: valorNum }));
      setMensagem("Proposta enviada com sucesso.");
      setValores((prev) => ({ ...prev, [rideId]: "" }));
      await carregarCorridas();
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : "Erro ao enviar proposta.");
    } finally {
      setAcaoId(null);
    }
  }

  function abrirMaps(
    endereco: string,
    tipoVeiculo?: string,
    lat?: number | null,
    lng?: number | null
  ) {
    const destinoParam =
      typeof lat === "number" && typeof lng === "number"
        ? `${lat},${lng}`
        : encodeURIComponent(/portel|pa\b/i.test(endereco) ? endereco : `${endereco}, Portel - PA`);
    const modo = tipoVeiculo === "MOTO" ? "two_wheeler" : "driving";
    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${destinoParam}&travelmode=${modo}&dir_action=navigate`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function marcarACaminho(rideId: string) {
    setErro("");
    setMensagem("");
    setAcaoId(rideId);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("rides")
        .update({ status: "a_caminho" })
        .eq("id", rideId);

      if (error) {
        setErro(error.message);
        return;
      }

      setMensagem("Status atualizado: você está a caminho do passageiro.");
      await carregarCorridas();
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : "Erro ao atualizar status.");
    } finally {
      setAcaoId(null);
    }
  }

  async function iniciarCorrida(ride: RideRow) {
    setErro("");
    setMensagem("");
    const digitado = (codigos[ride.id] || "").replace(/\D/g, "").slice(0, 4);
    const esperado = (ride.codigo_inicio || "").replace(/\D/g, "").slice(0, 4);
    if (esperado.length !== 4 || digitado !== esperado) {
      setErro("Código de início inválido. Confira os 4 dígitos com o passageiro.");
      return;
    }

    setAcaoId(ride.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("rides")
        .update({ status: "em_andamento" })
        .eq("id", ride.id);

      if (error) {
        setErro(error.message);
        return;
      }

      setMensagem("Corrida iniciada.");
      await carregarCorridas();
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : "Erro ao iniciar corrida.");
    } finally {
      setAcaoId(null);
    }
  }

  async function concluirCorrida(rideId: string) {
    setErro("");
    setMensagem("");
    setAcaoId(rideId);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("rides")
        .update({ status: "concluida" })
        .eq("id", rideId);

      if (error) {
        setErro(error.message);
        return;
      }

      setMensagem("Corrida concluida.");
      await carregarCorridas();
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : "Erro ao concluir corrida.");
    } finally {
      setAcaoId(null);
    }
  }

  useEffect(() => {
    if (!userId) return;
    const corridaAtiva = rides.find(
      (r) =>
        r.motorista_id === userId &&
        (r.status === "aceita" || r.status === "a_caminho")
    );
    if (!corridaAtiva) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) return;

    let ultimoEnvio = 0;
    const supabase = createClient();

    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const agora = Date.now();
        if (agora - ultimoEnvio < 5000) return;
        ultimoEnvio = agora;

        await supabase
          .from("rides")
          .update({
            motorista_lat: pos.coords.latitude,
            motorista_lng: pos.coords.longitude,
            motorista_loc_atualizada_em: new Date().toISOString(),
          })
          .eq("id", corridaAtiva.id);
      },
      () => {},
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [rides, userId]);

  const ridesFiltradas =
    filtroVeiculo === "TODOS"
      ? rides
      : rides.filter((r) => r.tipo_veiculo === filtroVeiculo);

  return (
    <div className="min-h-screen bg-[#F3F6F8] pb-12 flex justify-center">
      <main className="w-full max-w-md min-h-screen bg-[#F3F6F8]">
        <header className="bg-gradient-to-br from-[#0F4C5C] to-[#16697A] px-5 pt-6 pb-8 rounded-b-3xl text-white shadow-md">
          <Link
            href="/painel"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:text-white mb-3"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar ao painel
          </Link>
          <h1 className="text-xl font-extrabold">Fila de Corridas</h1>
          <p className="text-xs text-white/80 mt-1">
            Envie propostas, valide o codigo e conclua corridas.
          </p>

          <div className="grid grid-cols-3 gap-2 mt-4">
            {(["TODOS", "MOTO", "CARRO"] as const).map((tipo) => (
              <button
                key={tipo}
                type="button"
                onClick={() => setFiltroVeiculo(tipo)}
                className={`py-2 rounded-xl text-xs font-bold transition ${
                  filtroVeiculo === tipo
                    ? "bg-[#10B981] text-white shadow"
                    : "bg-white/15 text-white/90 hover:bg-white/25"
                }`}
              >
                {tipo}
              </button>
            ))}
          </div>
        </header>

        <section className="px-4 -mt-4 space-y-3">
          {!assinaturaAtiva && (
            <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 text-amber-800 text-xs p-3 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Sua assinatura de motorista nao esta ativa para enviar propostas.</span>
            </div>
          )}

          {erro && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{erro}</span>
            </div>
          )}
          {mensagem && (
            <div className="flex items-start gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3 rounded-xl">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{mensagem}</span>
            </div>
          )}
          {loading ? (
            <div className="bg-white rounded-2xl p-5 text-center text-xs text-gray-500 shadow-sm">
              Carregando corridas...
            </div>
          ) : ridesFiltradas.length === 0 ? (
            <div className="bg-white rounded-2xl p-5 text-center text-xs text-gray-500 shadow-sm">
              Nenhuma corrida ativa para este filtro.
            </div>
          ) : (
            ridesFiltradas.map((ride) => {
              const valorEnviado = propostasEnviadas[ride.id];
              const jaEnviou = valorEnviado !== undefined;

              return (
                <div
                  key={ride.id}
                  className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F4C5C] bg-[#10B981]/15 px-2.5 py-1 rounded-full">
                      {ride.tipo_veiculo === "CARRO" ? (
                        <Car className="w-3.5 h-3.5" />
                      ) : (
                        <Bike className="w-3.5 h-3.5" />
                      )}
                      {ride.tipo_veiculo}
                    </span>
                    <span className="text-[11px] font-semibold text-gray-500">
                      {ride.status}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-[#111827]">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#10B981] shrink-0" />
                      <span>{ride.embarque}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Navigation className="w-4 h-4 text-[#0F4C5C] shrink-0" />
                      <span>{ride.destino}</span>
                    </p>
                    {ride.preco_acordado !== null && (
                      <p className="font-bold text-[#0F4C5C]">
                        Acordado: R$ {Number(ride.preco_acordado).toFixed(2)}
                      </p>
                    )}
                  </div>

                  {(ride.status === "aguardando_propostas" ||
                    ride.status === "em_negociacao") && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex gap-2">
                        <input
                          type="number"
                          step="0.50"
                          min="1"
                          disabled={jaEnviou}
                          value={valores[ride.id] || ""}
                          onChange={(e) =>
                            setValores((prev) => ({ ...prev, [ride.id]: e.target.value }))
                          }
                          placeholder="Valor R$"
                          className="w-28 bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#10B981] disabled:opacity-60"
                        />
                        <button
                          type="button"
                          disabled={acaoId === ride.id || !assinaturaAtiva || jaEnviou}
                          onClick={() => enviarProposta(ride.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#0F4C5C] text-white font-bold text-xs py-2.5 rounded-xl hover:bg-[#0B3A46] transition disabled:opacity-60"
                        >
                          <Send className="w-3.5 h-3.5" />
                          {jaEnviou
                            ? `Enviada: R$ ${valorEnviado.toFixed(2)}`
                            : acaoId === ride.id
                            ? "Enviando..."
                            : "Enviar proposta"}
                        </button>
                      </div>
                    </div>
                  )}

                  {ride.status === "aceita" && ride.motorista_id === userId && (
                    <div className="space-y-2 pt-1">
                      <button
                        type="button"
                        onClick={() => abrirMaps(ride.embarque, ride.tipo_veiculo, ride.embarque_lat, ride.embarque_lng)}
                        className="w-full inline-flex items-center justify-center gap-1.5 bg-[#0F4C5C] text-white font-bold text-xs py-2.5 rounded-xl hover:bg-[#16697A] transition"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        Abrir rota até o embarque (Maps)
                      </button>
                      <button
                        type="button"
                        disabled={acaoId === ride.id}
                        onClick={() => marcarACaminho(ride.id)}
                        className="w-full inline-flex items-center justify-center gap-1.5 bg-[#F97316] text-white font-bold text-xs py-2.5 rounded-xl hover:bg-[#EA580C] transition disabled:opacity-60"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        {acaoId === ride.id ? "Atualizando..." : "A caminho do passageiro"}
                      </button>
                    </div>
                  )}

                  {ride.status === "a_caminho" && ride.motorista_id === userId && (
                    <div className="space-y-2 pt-1">
                      <button
                        type="button"
                        onClick={() => abrirMaps(ride.embarque, ride.tipo_veiculo, ride.embarque_lat, ride.embarque_lng)}
                        className="w-full inline-flex items-center justify-center gap-1.5 bg-[#0F4C5C] text-white font-bold text-xs py-2.5 rounded-xl hover:bg-[#16697A] transition"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        Abrir rota até o embarque (Maps)
                      </button>
                      <p className="text-[11px] font-semibold text-[#F97316]">
                        Você está a caminho. Peça o código ao chegar no passageiro:
                      </p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength={4}
                          value={codigos[ride.id] || ""}
                          onChange={(e) =>
                            setCodigos((prev) => ({ ...prev, [ride.id]: e.target.value }))
                          }
                          placeholder="Codigo 4 digitos"
                          className="w-36 bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#10B981]"
                        />
                        <button
                          type="button"
                          disabled={acaoId === ride.id}
                          onClick={() => iniciarCorrida(ride)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#10B981] text-white font-bold text-xs py-2.5 rounded-xl hover:bg-[#059669] transition disabled:opacity-60"
                        >
                          <Play className="w-3.5 h-3.5" />
                          {acaoId === ride.id ? "Iniciando..." : "Iniciar corrida"}
                        </button>
                      </div>
                    </div>
                  )}

                  {ride.status === "em_andamento" && ride.motorista_id === userId && (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => abrirMaps(ride.destino, ride.tipo_veiculo)}
                        className="w-full inline-flex items-center justify-center gap-1.5 bg-[#F97316] text-white font-bold text-xs py-2.5 rounded-xl hover:bg-[#EA580C] transition"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        Abrir rota até o destino (Maps)
                      </button>
                      <button
                        type="button"
                        disabled={acaoId === ride.id}
                        onClick={() => concluirCorrida(ride.id)}
                        className="w-full inline-flex items-center justify-center gap-1.5 bg-[#0F4C5C] text-white font-bold text-xs py-2.5 rounded-xl hover:bg-[#0B3A46] transition disabled:opacity-60"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        {acaoId === ride.id ? "Concluindo..." : "Concluir corrida"}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </section>
      </main>
    </div>
  );
}