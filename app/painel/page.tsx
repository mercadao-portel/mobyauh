"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bike,
  Car,
  Clock,
  LogOut,
  MapPin,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { createClient } from "@/lib/supabase";

type RideItem = {
  id: string;
  tipo_veiculo: string;
  embarque: string;
  destino: string;
  status: string;
  preco_acordado: number | null;
  cidade?: string | null;
  created_at?: string;
};

const CIDADES = ["Todas", "Portel", "Breves", "Melgaço"] as const;
const FILTROS_STATUS = ["Ativas", "Concluídas", "Canceladas", "Todas"] as const;

export default function PainelPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [statusAssinatura, setStatusAssinatura] = useState<string | null>(null);
  const [rides, setRides] = useState<RideItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [aviso, setAviso] = useState("");
  const [atualizandoAssinatura, setAtualizandoAssinatura] = useState(false);

  const [cidadeFiltro, setCidadeFiltro] = useState<string>("Todas");
  const [statusFiltro, setStatusFiltro] = useState<string>("Todas");

  useEffect(() => {
    const supabase = createClient();

    async function carregar() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      setUserId(user.id);

      const { data: profile } = await supabase
        .from("profiles")
        .select("role, status_assinatura")
        .eq("id", user.id)
        .maybeSingle();

      const papel = profile?.role || "passageiro";
      setRole(papel);
      setStatusAssinatura(profile?.status_assinatura || "pendente");

      let query = supabase
        .from("rides")
        .select("id, tipo_veiculo, embarque, destino, status, preco_acordado, cidade, created_at")
        .order("created_at", { ascending: false });

      if (papel !== "admin") {
        query = query.or(`passageiro_id.eq.${user.id},motorista_id.eq.${user.id}`);
      }

      const { data, error } = await query;
      if (error) {
        setAviso(error.message);
      } else {
        setRides((data as RideItem[]) || []);
      }

      setLoading(false);
    }

    carregar();
  }, [router]);

  async function alternarAssinatura() {
    if (!userId || role === "admin") return;
    setAtualizandoAssinatura(true);
    setAviso("");
    const novoStatus = statusAssinatura === "ativa" ? "pausada" : "ativa";

    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ status_assinatura: novoStatus })
      .eq("id", userId);

    if (error) {
      setAviso(error.message);
    } else {
      setStatusAssinatura(novoStatus);
      setAviso(
        novoStatus === "ativa"
          ? "Assinatura ativada com sucesso!"
          : "Assinatura pausada."
      );
    }
    setAtualizandoAssinatura(false);
  }

  async function sair() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  }

  const ridesPorCidade = useMemo(() => {
    if (cidadeFiltro === "Todas") return rides;
    return rides.filter(
      (r) => (r.cidade || "Portel").toLowerCase() === cidadeFiltro.toLowerCase()
    );
  }, [rides, cidadeFiltro]);

  const resumo = useMemo(() => {
    const ativas = ridesPorCidade.filter((r) =>
      ["aguardando_propostas", "em_negociacao", "aceita", "a_caminho", "em_andamento"].includes(
        r.status
      )
    ).length;
    const concluidas = ridesPorCidade.filter((r) => r.status === "concluida");
    const canceladas = ridesPorCidade.filter((r) => r.status === "cancelada").length;
    const totalConcluido = concluidas.reduce(
      (acc, r) => acc + Number(r.preco_acordado || 0),
      0
    );

    return {
      ativas,
      concluidas: concluidas.length,
      canceladas,
      totalConcluido,
    };
  }, [ridesPorCidade]);

  const ridesFiltradas = useMemo(() => {
    if (statusFiltro === "Ativas") {
      return ridesPorCidade.filter((r) =>
        ["aguardando_propostas", "em_negociacao", "aceita", "a_caminho", "em_andamento"].includes(
          r.status
        )
      );
    }
    if (statusFiltro === "Concluídas") {
      return ridesPorCidade.filter((r) => r.status === "concluida");
    }
    if (statusFiltro === "Canceladas") {
      return ridesPorCidade.filter((r) => r.status === "cancelada");
    }
    return ridesPorCidade;
  }, [ridesPorCidade, statusFiltro]);

  const ehAdmin = role === "admin";

  return (
    <main className="min-h-screen bg-[#F1F5F9] pb-10">
      <div className="max-w-xl mx-auto">
        <header className="bg-gradient-to-br from-[#0F4C5C] to-[#16697A] px-5 pt-6 pb-8 rounded-b-3xl text-white shadow-md">
          <div className="flex items-center justify-between mb-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" /> Voltar ao início
            </Link>
            <button
              type="button"
              onClick={sair}
              className="inline-flex items-center gap-1 text-xs font-semibold text-white/90 hover:text-white"
            >
              <LogOut className="w-4 h-4" /> Sair
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">
                {ehAdmin ? "Gestão MOB'YAUH" : "Painel MOB'YAUH"}
              </h1>
              <p className="text-xs text-white/80 mt-0.5">
                {role ? `Perfil: ${role}` : "Histórico e status das suas corridas."}
                {!ehAdmin && statusAssinatura ? ` · Assinatura: ${statusAssinatura}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/corridas"
                className="bg-[#10B981] hover:bg-[#059669] text-white font-bold text-xs px-3.5 py-2 rounded-xl transition"
              >
                Fila
              </Link>
              <Link
                href="/chat"
                className="bg-white/15 hover:bg-white/25 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition"
              >
                Chat
              </Link>
            </div>
          </div>

          <div className="mt-4 bg-white/10 rounded-2xl px-4 py-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-white/90">
              <Wallet className="w-4 h-4" /> Total concluído
            </span>
            <span className="text-base font-extrabold">
              R$ {resumo.totalConcluido.toFixed(2)}
            </span>
          </div>

          {!ehAdmin && (
            <button
              type="button"
              disabled={atualizandoAssinatura}
              onClick={alternarAssinatura}
              className="w-full mt-3 inline-flex items-center justify-center gap-2 bg-white text-[#0F4C5C] font-bold text-xs py-2.5 rounded-xl hover:bg-slate-100 transition disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              {atualizandoAssinatura
                ? "Atualizando..."
                : statusAssinatura === "ativa"
                ? "Pausar assinatura de motorista"
                : "Ativar assinatura de motorista"}
            </button>
          )}

          {aviso && <p className="text-[11px] text-emerald-200 mt-2">{aviso}</p>}
        </header>

        <section className="px-4 -mt-4 space-y-3">
          {ehAdmin && (
            <>
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-white border border-slate-200 rounded-2xl p-3 text-center shadow-sm">
                  <p className="text-[10px] font-bold uppercase text-slate-500">Ativas</p>
                  <p className="text-lg font-extrabold text-[#0F4C5C]">{resumo.ativas}</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-3 text-center shadow-sm">
                  <p className="text-[10px] font-bold uppercase text-slate-500">Concluídas</p>
                  <p className="text-lg font-extrabold text-emerald-600">{resumo.concluidas}</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-3 text-center shadow-sm">
                  <p className="text-[10px] font-bold uppercase text-slate-500">Canceladas</p>
                  <p className="text-lg font-extrabold text-orange-600">{resumo.canceladas}</p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm space-y-2.5">
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-500 mb-1.5 inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> Cidade
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {CIDADES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCidadeFiltro(c)}
                        className={`text-[11px] font-bold px-3 py-1.5 rounded-xl transition ${
                          cidadeFiltro === c
                            ? "bg-[#0F4C5C] text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-500 mb-1.5">
                    Status
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {FILTROS_STATUS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStatusFiltro(s)}
                        className={`text-[11px] font-bold px-3 py-1.5 rounded-xl transition ${
                          statusFiltro === s
                            ? "bg-[#F97316] text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {loading ? (
            <div className="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 shadow-sm">
              Carregando corridas...
            </div>
          ) : ridesFiltradas.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 shadow-sm">
              Nenhuma corrida encontrada para o filtro selecionado.
            </div>
          ) : (
            ridesFiltradas.map((ride) => (
              <div
                key={ride.id}
                className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-[#0F4C5C] font-extrabold text-[11px] px-2.5 py-1 rounded-full">
                      {ride.tipo_veiculo === "MOTO" ? (
                        <Bike className="w-3.5 h-3.5" />
                      ) : (
                        <Car className="w-3.5 h-3.5" />
                      )}
                      {ride.tipo_veiculo}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                      {ride.cidade || "Portel"}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600">
                    <Clock className="w-3.5 h-3.5" />
                    {ride.status}
                  </span>
                </div>

                <p className="text-xs font-bold text-slate-800">
                  {ride.embarque} → {ride.destino}
                </p>

                <p className="text-[11px] text-slate-500">
                  {ride.preco_acordado !== null
                    ? `Valor: R$ ${Number(ride.preco_acordado).toFixed(2)}`
                    : "Aguardando valor"}
                </p>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}