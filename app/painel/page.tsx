"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Car,
  Bike,
  CheckCircle2,
  Clock,
  Wallet,
  LogOut,
  ShieldCheck,
  Star,
} from "lucide-react";
import { createClient } from "@/lib/supabase";

interface RidePainel {
  id: string;
  tipo_veiculo: string;
  embarque: string;
  destino: string;
  status: string;
  preco_acordado: number | null;
  codigo_inicio: string | null;
  avaliacao_nota: number | null;
  created_at: string;
}

interface PropostaResumo {
  ride_id: string;
  valor: number;
  status: string;
}

export default function PainelPage() {
  const router = useRouter();
  const [rides, setRides] = useState<RidePainel[]>([]);
  const [propostasPorRide, setPropostasPorRide] = useState<Record<string, PropostaResumo>>({});
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [role, setRole] = useState<string>("");
  const [statusAssinatura, setStatusAssinatura] = useState<string>("");
  const [salvandoAssinatura, setSalvandoAssinatura] = useState(false);
  const [avaliandoId, setAvaliandoId] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");

  const carregar = useCallback(async () => {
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

    if (profile) {
      setRole(profile.role || "");
      setStatusAssinatura(profile.status_assinatura || "");
    }

    const { data: minhasPropostas } = await supabase
      .from("ride_proposals")
      .select("ride_id, valor, status")
      .eq("driver_id", user.id);

    const mapaPropostas: Record<string, PropostaResumo> = {};
    const rideIdsPropostos: string[] = [];
    for (const p of minhasPropostas || []) {
      mapaPropostas[p.ride_id] = {
        ride_id: p.ride_id,
        valor: Number(p.valor),
        status: p.status,
      };
      rideIdsPropostos.push(p.ride_id);
    }
    setPropostasPorRide(mapaPropostas);

    let query = supabase
      .from("rides")
      .select(
        "id, tipo_veiculo, embarque, destino, status, preco_acordado, codigo_inicio, avaliacao_nota, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(20);

    if (rideIdsPropostos.length > 0) {
      query = query.or(
        `passageiro_id.eq.${user.id},motorista_id.eq.${user.id},id.in.(${rideIdsPropostos.join(",")})`
      );
    } else {
      query = query.or(`passageiro_id.eq.${user.id},motorista_id.eq.${user.id}`);
    }

    const { data } = await query;
    setRides((data as RidePainel[]) || []);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function alternarAssinatura() {
    if (!userId) return;
    setAviso("");
    setSalvandoAssinatura(true);
    try {
      const supabase = createClient();
      const novoStatus = statusAssinatura === "ativa" ? "pendente" : "ativa";
      const { error } = await supabase
        .from("profiles")
        .update({ status_assinatura: novoStatus })
        .eq("id", userId);

      if (error) {
        setAviso(error.message);
        return;
      }
      setRole("motorista");
      setStatusAssinatura(novoStatus);
      setAviso(`Assinatura atualizada para: ${novoStatus}.`);
    } finally {
      setSalvandoAssinatura(false);
    }
  }

  async function avaliarCorrida(rideId: string, nota: number) {
    setAviso("");
    setAvaliandoId(rideId);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("rides")
        .update({ avaliacao_nota: nota })
        .eq("id", rideId);

      if (error) {
        setAviso(error.message);
        return;
      }
      setRides((prev) =>
        prev.map((r) => (r.id === rideId ? { ...r, avaliacao_nota: nota } : r))
      );
      setAviso(`Avaliação ${nota}/5 salva.`);
    } finally {
      setAvaliandoId(null);
    }
  }

  async function sair() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  }

  const totalConcluidas = rides
    .filter((r) => r.status === "concluida" && r.preco_acordado !== null)
    .reduce((acc, r) => acc + Number(r.preco_acordado || 0), 0);

  return (
    <div className="min-h-screen bg-[#F3F6F8] pb-12 flex justify-center">
      <main className="w-full max-w-md min-h-screen bg-[#F3F6F8]">
        <header className="bg-gradient-to-br from-[#0F4C5C] to-[#16697A] px-5 pt-6 pb-8 rounded-b-3xl text-white shadow-md">
          <div className="flex items-center justify-between mb-3">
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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-extrabold">Painel MOB&apos;YAUH</h1>
              <p className="text-xs text-white/80 mt-1">
                {role ? `Perfil: ${role}` : "Histórico e status das suas corridas."}
                {role !== "admin" && statusAssinatura ? ` · Assinatura: ${statusAssinatura}` : ""}
              </p>
            </div>
            <Link
              href="/corridas"
              className="bg-[#10B981] text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow"
            >
              Fila
            </Link>
            <Link
              href="/chat"
              className="bg-white/15 hover:bg-white/25 text-white font-bold text-xs px-3 py-2 rounded-xl transition"
            >
              Chat
            </Link>
          </div>

          <div className="mt-4 bg-white/15 rounded-2xl p-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold">
              <Wallet className="w-4 h-4" /> Total concluído
            </span>
            <span className="text-sm font-extrabold">R$ {totalConcluidas.toFixed(2)}</span>
          </div>

          {role !== "admin" && (<button
            type="button"
            disabled={salvandoAssinatura}
            onClick={alternarAssinatura}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 bg-white text-[#0F4C5C] font-bold text-xs py-2.5 rounded-xl hover:bg-gray-50 transition disabled:opacity-60"
          >
            <ShieldCheck className="w-4 h-4 text-[#10B981]" />
            {salvandoAssinatura
              ? "Atualizando..."
              : statusAssinatura === "ativa"
              ? "Pausar assinatura de motorista"
              : "Ativar assinatura de motorista"}
          </button>)}

          {aviso && <p className="text-[11px] text-emerald-200 mt-2">{aviso}</p>}
        </header>

        <section className="px-4 -mt-4 space-y-3">
          {loading ? (
            <div className="bg-white rounded-2xl p-5 text-center text-xs text-gray-500 shadow-sm">
              Carregando...
            </div>
          ) : rides.length === 0 ? (
            <div className="bg-white rounded-2xl p-5 text-center text-xs text-gray-500 shadow-sm">
              Nenhuma corrida registrada.
            </div>
          ) : (
            rides.map((r) => {
              const proposta = propostasPorRide[r.id];
              return (
                <div
                  key={r.id}
                  className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F4C5C] bg-[#10B981]/15 px-2.5 py-1 rounded-full">
                      {r.tipo_veiculo === "CARRO" ? (
                        <Car className="w-3.5 h-3.5" />
                      ) : (
                        <Bike className="w-3.5 h-3.5" />
                      )}
                      {r.tipo_veiculo}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F4C5C]">
                      {r.status === "concluida" ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-[#F97316]" />
                      )}
                      {r.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#111827] font-semibold">
                    {r.embarque} → {r.destino}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-gray-500">
                    <span>
                      {r.preco_acordado !== null
                        ? `Acordado: R$ ${Number(r.preco_acordado).toFixed(2)}`
                        : proposta
                        ? `Proposta: R$ ${proposta.valor.toFixed(2)} (${proposta.status})`
                        : "Aguardando valor"}
                    </span>
                    {r.codigo_inicio && <span>Código: {r.codigo_inicio}</span>}
                  </div>

                  {r.status === "concluida" && (
                    <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-gray-600">
                        {r.avaliacao_nota ? `Nota: ${r.avaliacao_nota}/5` : "Avaliar corrida:"}
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((nota) => (
                          <button
                            key={nota}
                            type="button"
                            disabled={avaliandoId === r.id}
                            onClick={() => avaliarCorrida(r.id, nota)}
                            className={`p-1 rounded transition ${
                              (r.avaliacao_nota || 0) >= nota
                                ? "text-amber-500"
                                : "text-gray-300 hover:text-amber-400"
                            }`}
                            aria-label={`Avaliar ${nota} estrelas`}
                          >
                            <Star className="w-4 h-4 fill-current" />
                          </button>
                        ))}
                      </div>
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