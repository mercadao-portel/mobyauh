"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  LogOut,
  ShieldCheck,
  User,
  Car,
  Bike,
  CheckCircle2,
  Clock,
  Tag,
} from "lucide-react";
import { createClient } from "@/src/lib/supabase";

type Perfil = {
  id: string;
  role: "passageiro" | "motorista" | "administrador";
  nome_completo: string;
  email: string;
  cpf: string | null;
  endereco: string | null;
};

type MotoristaDados = {
  cnh_numero: string | null;
  cnh_categoria: string | null;
  cnh_validade: string | null;
  aprovado: boolean;
  ativo: boolean;
};

type AssinaturaDados = {
  tipo_veiculo: "MOTO" | "CARRO";
  valor_mensal: number;
  status: "pendente" | "ativa" | "vencida" | "cancelada";
  vencimento: string | null;
};

type PlanoAdmin = {
  tipo_veiculo: "MOTO" | "CARRO";
  valor_padrao: number;
  valor_promocional: number | null;
  promo_ativa: boolean;
};

type MotoristaAdmin = {
  id: string;
  nome_completo: string;
  email: string;
  aprovado: boolean;
  ativo: boolean;
  cnh_categoria: string | null;
};

export default function PainelPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [motorista, setMotorista] = useState<MotoristaDados | null>(null);
  const [assinatura, setAssinatura] = useState<AssinaturaDados | null>(null);
  const [salvandoStatus, setSalvandoStatus] = useState(false);

  const [planosAdmin, setPlanosAdmin] = useState<PlanoAdmin[]>([]);
  const [motoristasAdmin, setMotoristasAdmin] = useState<MotoristaAdmin[]>([]);

  async function carregarAdmin(supabase: ReturnType<typeof createClient>) {
    const { data: planosData } = await supabase
      .from("subscription_plans")
      .select("tipo_veiculo, valor_padrao, valor_promocional, promo_ativa")
      .order("tipo_veiculo");

    if (planosData) setPlanosAdmin(planosData as PlanoAdmin[]);

    const { data: driversRows } = await supabase
      .from("drivers")
      .select("id, aprovado, ativo, cnh_categoria");

    const { data: profilesRows } = await supabase
      .from("profiles")
      .select("id, nome_completo, email")
      .eq("role", "motorista");

    if (driversRows && profilesRows) {
      const perfMap = new Map(profilesRows.map((p) => [p.id, p]));
      const lista: MotoristaAdmin[] = driversRows.map((d) => {
        const p = perfMap.get(d.id);
        return {
          id: d.id,
          nome_completo: p?.nome_completo || "Motorista",
          email: p?.email || "",
          aprovado: Boolean(d.aprovado),
          ativo: Boolean(d.ativo),
          cnh_categoria: d.cnh_categoria || null,
        };
      });
      setMotoristasAdmin(lista);
    }
  }

  useEffect(() => {
    async function carregarSessao() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profileData } = await supabase
        .from("profiles")
        .select("id, role, nome_completo, email, cpf, endereco")
        .eq("id", user.id)
        .single();

      if (profileData) {
        setPerfil(profileData as Perfil);

        if (profileData.role === "motorista") {
          const { data: driverData } = await supabase
            .from("drivers")
            .select("cnh_numero, cnh_categoria, cnh_validade, aprovado, ativo")
            .eq("id", user.id)
            .single();

          if (driverData) setMotorista(driverData as MotoristaDados);

          const { data: subData } = await supabase
            .from("subscriptions")
            .select("tipo_veiculo, valor_mensal, status, vencimento")
            .eq("driver_id", user.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          if (subData) setAssinatura(subData as AssinaturaDados);
        }

        if (profileData.role === "administrador") {
          await carregarAdmin(supabase);
        }
      }

      setLoading(false);
    }

    carregarSessao();
  }, [router]);

  async function alternarAtividade() {
    if (!perfil || !motorista || !motorista.aprovado) return;
    setSalvandoStatus(true);
    const supabase = createClient();
    const novoStatus = !motorista.ativo;
    const { error } = await supabase
      .from("drivers")
      .update({ ativo: novoStatus })
      .eq("id", perfil.id);

    if (!error) setMotorista({ ...motorista, ativo: novoStatus });
    setSalvandoStatus(false);
  }

  async function toggleAprovacaoMotorista(m: MotoristaAdmin) {
    const supabase = createClient();
    const novoAprovado = !m.aprovado;
    const { error } = await supabase
      .from("drivers")
      .update({ aprovado: novoAprovado, ativo: novoAprovado ? m.ativo : false })
      .eq("id", m.id);

    if (!error) {
      setMotoristasAdmin((prev) =>
        prev.map((item) =>
          item.id === m.id
            ? { ...item, aprovado: novoAprovado, ativo: novoAprovado ? item.ativo : false }
            : item
        )
      );
    }
  }

  async function togglePromoPlano(plano: PlanoAdmin) {
    const supabase = createClient();
    const novaPromo = !plano.promo_ativa;
    const { error } = await supabase
      .from("subscription_plans")
      .update({ promo_ativa: novaPromo, updated_at: new Date().toISOString() })
      .eq("tipo_veiculo", plano.tipo_veiculo);

    if (!error) {
      setPlanosAdmin((prev) =>
        prev.map((item) =>
          item.tipo_veiculo === plano.tipo_veiculo ? { ...item, promo_ativa: novaPromo } : item
        )
      );
    }
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F3F6F8] flex items-center justify-center p-4">
        <p className="text-sm font-bold text-[#0F4C5C]">Carregando seu painel...</p>
      </div>
    );
  }

  if (!perfil) {
    return (
      <div className="min-h-screen bg-[#F3F6F8] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-6 max-w-sm w-full text-center space-y-3 shadow">
          <p className="text-sm font-bold text-[#0F4C5C]">Sessão não encontrada.</p>
          <Link
            href="/login"
            className="inline-block bg-[#0F4C5C] text-white text-xs font-bold px-5 py-2.5 rounded-xl"
          >
            Ir para Login
          </Link>
        </div>
      </div>
    );
  }

  const papelTitulo =
    perfil.role === "administrador"
      ? "Administrador"
      : perfil.role === "motorista"
      ? "Motorista Parceiro"
      : "Passageiro";

  return (
    <div className="min-h-screen bg-[#F3F6F8] py-6 px-4 flex justify-center">
      <main className="w-full max-w-md bg-white rounded-3xl shadow-md border border-gray-100 overflow-hidden">
        <header className="bg-gradient-to-br from-[#0F4C5C] to-[#16697A] p-5 text-white">
          <div className="flex items-center justify-between mb-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" /> Início
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white text-xs font-bold px-3 py-1.5 rounded-full transition"
            >
              <LogOut className="w-3.5 h-3.5" /> Sair
            </button>
          </div>
          <span className="inline-flex items-center gap-1 bg-[#10B981] text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase">
            {perfil.role === "administrador" ? (
              <ShieldCheck className="w-3 h-3" />
            ) : (
              <User className="w-3 h-3" />
            )}
            {papelTitulo}
          </span>
          <h1 className="text-xl font-extrabold mt-2">{perfil.nome_completo}</h1>
          <p className="text-xs text-white/80">{perfil.email}</p>
        </header>

        <section className="p-5 space-y-4">
          <div className="bg-[#F3F6F8] rounded-2xl p-4 space-y-1.5 text-xs">
            <p className="font-extrabold text-[#0F4C5C] uppercase text-[11px]">Dados da conta</p>
            <p className="text-gray-700">
              <span className="font-semibold">CPF:</span> {perfil.cpf || "Não informado"}
            </p>
            <p className="text-gray-700">
              <span className="font-semibold">Endereço:</span> {perfil.endereco || "Não informado"}
            </p>
          </div>

          {perfil.role === "motorista" && (
            <div className="border border-gray-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-[#0F4C5C] uppercase">Status do Motorista</p>
                {motorista?.aprovado ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Aprovado (ON)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">
                    <Clock className="w-3.5 h-3.5" /> Pendente (OFF)
                  </span>
                )}
              </div>

              {assinatura && (
                <div className="bg-[#F3F6F8] rounded-xl p-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-bold text-[#0F4C5C]">
                    {assinatura.tipo_veiculo === "MOTO" ? (
                      <Bike className="w-4 h-4 text-[#10B981]" />
                    ) : (
                      <Car className="w-4 h-4 text-[#0F4C5C]" />
                    )}
                    <span>
                      {assinatura.tipo_veiculo} · R$ {Number(assinatura.valor_mensal).toFixed(2)}/mês
                    </span>
                  </div>
                  <span className="uppercase text-[10px] font-extrabold text-[#F97316]">
                    {assinatura.status}
                  </span>
                </div>
              )}

              <button
                type="button"
                disabled={!motorista?.aprovado || salvandoStatus}
                onClick={alternarAtividade}
                className="w-full py-2.5 rounded-xl text-xs font-extrabold border border-[#0F4C5C] text-[#0F4C5C] disabled:opacity-50"
              >
                {motorista?.aprovado
                  ? motorista.ativo
                    ? "FICAR FORA DE ATIVIDADE"
                    : "FICAR ATIVO PARA CORRIDAS"
                  : "AGUARDANDO APROVAÇÃO DO ADMIN"}
              </button>
            </div>
          )}

          {perfil.role === "administrador" && (
            <div className="space-y-4">
              <div className="border border-gray-200 rounded-2xl p-4 space-y-2.5">
                <p className="text-xs font-extrabold text-[#0F4C5C] uppercase flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-[#F97316]" /> Promoção de Lançamento (ON/OFF)
                </p>
                {planosAdmin.map((plano) => (
                  <div
                    key={plano.tipo_veiculo}
                    className="flex items-center justify-between bg-[#F3F6F8] rounded-xl px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#0F4C5C]">{plano.tipo_veiculo}</p>
                      <p className="text-[11px] text-gray-600">
                        Promo: R$ {Number(plano.valor_promocional ?? plano.valor_padrao).toFixed(2)} ·
                        Padrão: R$ {Number(plano.valor_padrao).toFixed(2)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePromoPlano(plano)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold ${
                        plano.promo_ativa
                          ? "bg-[#10B981] text-white"
                          : "bg-gray-300 text-gray-800"
                      }`}
                    >
                      {plano.promo_ativa ? "PROMO ON" : "PROMO OFF"}
                    </button>
                  </div>
                ))}
              </div>

              <div className="border border-gray-200 rounded-2xl p-4 space-y-2.5">
                <p className="text-xs font-extrabold text-[#0F4C5C] uppercase">
                  Aprovação de Motoristas (ON/OFF)
                </p>
                {motoristasAdmin.length === 0 ? (
                  <p className="text-xs text-gray-500">Nenhum motorista cadastrado ainda.</p>
                ) : (
                  motoristasAdmin.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between bg-[#F3F6F8] rounded-xl px-3 py-2 text-xs gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#0F4C5C] truncate">{m.nome_completo}</p>
                        <p className="text-[11px] text-gray-500 truncate">
                          Cat. {m.cnh_categoria || "-"} · {m.email}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleAprovacaoMotorista(m)}
                        className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-extrabold ${
                          m.aprovado
                            ? "bg-[#10B981] text-white"
                            : "bg-[#F97316] text-white"
                        }`}
                      >
                        {m.aprovado ? "APROVADO ON" : "APROVAR OFF"}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          <Link
            href="/"
            className="block text-center w-full bg-[#0F4C5C] text-white font-bold py-3 rounded-xl hover:bg-[#0B3A46] transition text-sm"
          >
            IR PARA SOLICITAÇÃO DE CORRIDAS
          </Link>
        </section>
      </main>
    </div>
  );
}