"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bike,
  Car,
  Clock,
  ExternalLink,
  History,
  LogOut,
  MapPin,
  Users,
  Wallet,
} from "lucide-react";
import { createClient } from "@/lib/supabase";
import CallCenterTab from "./CallCenterTab";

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

type MotoristaItem = {
  id: string;
  role: string;
  status_assinatura: string | null;
  cidade?: string | null;
  veiculo_placa?: string | null;
  veiculo_modelo?: string | null;
};

type MunicipioItem = {
  id: string;
  nome: string;
  ativo: boolean;
};

const FILTROS_STATUS = ["Ativas", "Concluídas", "Canceladas", "Todas"] as const;
const LINK_PAGAMENTO_MOTO = "https://pag.ae/82usd-Gm9";
const LINK_PAGAMENTO_CARRO = "https://pag.ae/82useRihM";

export default function PainelPage() {
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [enviandoAvatar, setEnviandoAvatar] = useState(false);
  const [statusAssinatura, setStatusAssinatura] = useState<string | null>(null);
  const [rides, setRides] = useState<RideItem[]>([]);
  const [motoristas, setMotoristas] = useState<MotoristaItem[]>([]);
  const [municipios, setMunicipios] = useState<MunicipioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [aviso, setAviso] = useState("");
  const [atualizandoId, setAtualizandoId] = useState<string | null>(null);

  const [mostrarHistorico, setMostrarHistorico] = useState(false);

  const [abaAdmin, setAbaAdmin] = useState<"corridas" | "motoristas" | "municipios" | "callcenter">("corridas");
  const [cidadeFiltro, setCidadeFiltro] = useState<string>("Todas");
  const [statusFiltro, setStatusFiltro] = useState<string>("Todas");
  const [novoMunicipio, setNovoMunicipio] = useState<string>("");
  const [adicionandoMunicipio, setAdicionandoMunicipio] = useState<boolean>(false);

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

      const { data: profile } = await supabase
        .from("profiles")
        .select("role, status_assinatura, avatar_url")
        .eq("id", user.id)
        .maybeSingle();

      const papel = profile?.role || (user.email === "ibftap@gmail.com" ? "admin" : "passageiro");
      setRole(papel);
      setStatusAssinatura(profile?.status_assinatura || "pausada");

      const { data: munData } = await supabase
        .from("municipios")
        .select("id, nome, ativo")
        .order("nome", { ascending: true });
      setMunicipios((munData as MunicipioItem[]) || []);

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

      if (papel === "admin") {
        const { data: perfis, error: errPerfis } = await supabase
          .from("profiles")
          .select("id, role, status_assinatura, cidade, veiculo_placa, veiculo_modelo")
          .eq("role", "motorista");

        if (errPerfis) {
          setAviso(errPerfis.message);
        } else {
          setMotoristas((perfis as MotoristaItem[]) || []);
        }
      }

      setLoading(false);
    }

    carregar();
  }, [router]);

  async function alternarStatusMotorista(motorista: MotoristaItem) {
    if (role !== "admin") return;
    setAtualizandoId(motorista.id);
    setAviso("");
    const novoStatus = motorista.status_assinatura === "ativa" ? "pausada" : "ativa";

    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ status_assinatura: novoStatus })
      .eq("id", motorista.id);

    if (error) {
      setAviso(error.message);
    } else {
      setMotoristas((prev) =>
        prev.map((m) =>
          m.id === motorista.id ? { ...m, status_assinatura: novoStatus } : m
        )
      );
      setAviso(`Motorista ${novoStatus === "ativa" ? "ativado" : "pausado"} com sucesso.`);
    }
    setAtualizandoId(null);
  }

  async function alterarCidadeMotorista(motoristaId: string, novaCidade: string) {
    if (role !== "admin") return;
    setAtualizandoId(motoristaId);
    setAviso("");

    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ cidade: novaCidade })
      .eq("id", motoristaId);

    if (error) {
      setAviso(error.message);
    } else {
      setMotoristas((prev) =>
        prev.map((m) => (m.id === motoristaId ? { ...m, cidade: novaCidade } : m))
      );
      setAviso(`Município do motorista atualizado para ${novaCidade}.`);
    }
    setAtualizandoId(null);
  }

  async function alternarMunicipio(mun: MunicipioItem) {
    if (role !== "admin") return;
    setAtualizandoId(mun.id);
    setAviso("");
    const novoAtivo = !mun.ativo;

    const supabase = createClient();
    const { error } = await supabase
      .from("municipios")
      .update({ ativo: novoAtivo })
      .eq("id", mun.id);

    if (error) {
      setAviso(error.message);
    } else {
      setMunicipios((prev) =>
        prev.map((item) =>
          item.id === mun.id ? { ...item, ativo: novoAtivo } : item
        )
      );
      setAviso(`${mun.nome} ${novoAtivo ? "ativado" : "pausado"}.`);
    }
    setAtualizandoId(null);
  }

  async function adicionarMunicipio() {
    if (role !== "admin") return;
    const nome = novoMunicipio.trim();
    if (!nome) return;
    setAdicionandoMunicipio(true);
    setAviso("");

    const supabase = createClient();
    const { data, error } = await supabase
      .from("municipios")
      .insert({ nome, ativo: false })
      .select("id, nome, ativo")
      .single();

    if (error) {
      setAviso(error.message);
    } else if (data) {
      setMunicipios((prev) =>
        [...prev, data as MunicipioItem].sort((a, b) => a.nome.localeCompare(b.nome))
      );
      setNovoMunicipio("");
      setAviso(`${nome} adicionado (pausado). Clique em Ativar quando estiver pronto.`);
    }
    setAdicionandoMunicipio(false);
  }

  async function sair() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  }

  const municipiosAtivos = useMemo(
    () => municipios.filter((m) => m.ativo).map((m) => m.nome),
    [municipios]
  );

  const opcoesFiltroCidade = useMemo(() => {
    if (municipiosAtivos.length <= 1) return municipiosAtivos;
    return ["Todas", ...municipiosAtivos];
  }, [municipiosAtivos]);

  const ridesPorCidade = useMemo(() => {
    if (cidadeFiltro === "Todas" || municipiosAtivos.length <= 1) return rides;
    return rides.filter(
      (r) => (r.cidade || "Portel").toLowerCase() === cidadeFiltro.toLowerCase()
    );
  }, [rides, cidadeFiltro, municipiosAtivos.length]);

  const motoristasPorCidade = useMemo(() => {
    if (cidadeFiltro === "Todas" || municipiosAtivos.length <= 1) return motoristas;
    return motoristas.filter(
      (m) => (m.cidade || "Portel").toLowerCase() === cidadeFiltro.toLowerCase()
    );
  }, [motoristas, cidadeFiltro, municipiosAtivos.length]);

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
  const ehMotorista = role === "motorista";

  async function handleUploadAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    setEnviandoAvatar(true);
    try {
      const supabase = createClient();
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${userId}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("avatares")
        .upload(path, file, { upsert: true });
      if (upErr) throw upErr;

      const { data: pub } = supabase.storage.from("avatares").getPublicUrl(path);
      const urlPublica = pub.publicUrl;

      const { error: dbErr } = await supabase
        .from("profiles")
        .update({ avatar_url: urlPublica })
        .eq("id", userId);
      if (dbErr) throw dbErr;

      setAvatarUrl(urlPublica);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Erro ao enviar foto de perfil.");
    } finally {
      setEnviandoAvatar(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F1F5F9] pb-10">
        {userId && (
          <section className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Foto de perfil"
                  className="w-14 h-14 rounded-full object-cover border-2 border-[#0F4C5C] shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-[#0F4C5C] text-white font-extrabold text-lg flex items-center justify-center shrink-0">
                  {(role || "U").charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900">Foto de perfil</p>
                <p className="text-xs text-slate-500">
                  {role === "motorista"
                    ? "Exibida para o passageiro nas propostas e corridas."
                    : "Identifica sua conta no MOB'YAUH."}
                </p>
              </div>
            </div>
            <label className="cursor-pointer bg-[#0F4C5C] hover:bg-[#0B3A46] text-white text-xs font-bold px-3.5 py-2 rounded-xl shrink-0">
              {enviandoAvatar ? "Enviando..." : "Trocar foto"}
              <input
                type="file"
                accept="image/*"
                onChange={handleUploadAvatar}
                disabled={enviandoAvatar}
                className="hidden"
              />
            </label>
          </section>
        )}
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
                {!ehAdmin && ehMotorista && statusAssinatura
                  ? ` · Status: ${statusAssinatura === "ativa" ? "Ativo" : "Pausado"}`
                  : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {(ehAdmin || ehMotorista) && (
                <Link
                  href="/corridas"
                  className="bg-[#10B981] hover:bg-[#059669] text-white font-bold text-xs px-3.5 py-2 rounded-xl transition"
                >
                  Fila
                </Link>
              )}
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

          {ehMotorista && statusAssinatura !== "ativa" && (
            <div className="mt-3 bg-white rounded-2xl p-3.5 text-slate-800 space-y-2.5">
              <p className="text-xs font-extrabold text-[#0F4C5C]">
                Mensalidade do motorista
              </p>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Seu cadastro está <strong>pausado</strong>. Realize o pagamento da mensalidade para que o administrador ative sua conta:
              </p>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={LINK_PAGAMENTO_MOTO}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 bg-[#0F4C5C] hover:bg-[#16697A] text-white font-bold text-[11px] py-2.5 px-2 rounded-xl transition"
                >
                  <Bike className="w-3.5 h-3.5" />
                  Pagar Moto
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={LINK_PAGAMENTO_CARRO}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 bg-[#F97316] hover:bg-[#EA580C] text-white font-bold text-[11px] py-2.5 px-2 rounded-xl transition"
                >
                  <Car className="w-3.5 h-3.5" />
                  Pagar Carro
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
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

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setAbaAdmin("corridas")}
                  className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
                    abaAdmin === "corridas"
                      ? "bg-[#0F4C5C] text-white shadow-sm"
                      : "bg-white text-slate-700 border border-slate-200"
                  }`}
                >
                  Corridas
                </button>
                <button
                  type="button"
                  onClick={() => setAbaAdmin("motoristas")}
                  className={`inline-flex items-center justify-center gap-1 py-2.5 rounded-xl text-xs font-extrabold transition ${
                    abaAdmin === "motoristas"
                      ? "bg-[#0F4C5C] text-white shadow-sm"
                      : "bg-white text-slate-700 border border-slate-200"
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  Motoristas ({motoristasPorCidade.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAbaAdmin("municipios")}
                  className={`inline-flex items-center justify-center gap-1 py-2.5 rounded-xl text-xs font-extrabold transition ${
                    abaAdmin === "municipios"
                      ? "bg-[#0F4C5C] text-white shadow-sm"
                      : "bg-white text-slate-700 border border-slate-200"
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Cidades ({municipiosAtivos.length})
                </button>
                <Link
                  href="/painel/parceiros"
                  className="inline-flex items-center justify-center rounded-xl bg-[#10B981] px-3 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#059669] transition"
                >
                  Parceiros
                </Link>
                <button
                  type="button"
                  onClick={() => setAbaAdmin("callcenter")}
                  className={`inline-flex items-center justify-center gap-1 py-2.5 rounded-xl text-xs font-extrabold transition ${
                    abaAdmin === "callcenter"
                      ? "bg-[#0F4C5C] text-white shadow-sm"
                      : "bg-white text-slate-700 border border-slate-200"
                  }`}
                >
                  Call Center
                </button>
              </div>

              {abaAdmin !== "municipios" && abaAdmin !== "callcenter" && (
                <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm space-y-2.5">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-500 mb-1.5 inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> Município em execução
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {opcoesFiltroCidade.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCidadeFiltro(c)}
                          className={`text-[11px] font-bold px-3 py-1.5 rounded-xl transition ${
                            (opcoesFiltroCidade.length === 1 ? opcoesFiltroCidade[0] : cidadeFiltro) === c
                              ? "bg-[#0F4C5C] text-white"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  {abaAdmin === "corridas" && (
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
                  )}
                </div>
              )}
            </>
          )}

          {loading ? (
            <div className="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 shadow-sm">
              Carregando...
            </div>
          ) : ehAdmin && abaAdmin === "municipios" ? (
            <>
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-center gap-2">
                <input
                  type="text"
                  value={novoMunicipio}
                  onChange={(e) => setNovoMunicipio(e.target.value)}
                  placeholder="Nome do novo município (ex: Bagre)"
                  className="flex-1 bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#10B981]"
                />
                <button
                  type="button"
                  disabled={adicionandoMunicipio || !novoMunicipio.trim()}
                  onClick={adicionarMunicipio}
                  className="bg-[#0F4C5C] hover:bg-[#16697A] text-white font-bold text-xs px-4 py-2 rounded-xl transition disabled:opacity-60"
                >
                  {adicionandoMunicipio ? "Salvando..." : "+ Adicionar"}
                </button>
              </div>
              {municipios.map((mun) => (
                <div
                  key={mun.id}
                  className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-extrabold text-[#0F4C5C]">{mun.nome}</p>
                    <p className="text-[11px] text-slate-500">
                      {mun.ativo ? "Em execução (visível no app)" : "Pausado (oculto no app)"}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={atualizandoId === mun.id}
                    onClick={() => alternarMunicipio(mun)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition disabled:opacity-60 ${
                      mun.ativo
                        ? "bg-orange-600 hover:bg-orange-700"
                        : "bg-emerald-600 hover:bg-emerald-700"
                    }`}
                  >
                    {atualizandoId === mun.id ? "Salvando..." : mun.ativo ? "Pausar" : "Ativar"}
                  </button>
                </div>
              ))}
            </>
          ) : ehAdmin && abaAdmin === "callcenter" ? (
            <CallCenterTab />
          ) : ehAdmin && abaAdmin === "motoristas" ? (
            motoristasPorCidade.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 shadow-sm">
                Nenhum motorista encontrado.
              </div>
            ) : (
              motoristasPorCidade.map((m) => {
                const ativo = m.status_assinatura === "ativa";
                return (
                  <div
                    key={m.id}
                    className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-[#0F4C5C]">
                          Motorista #{m.id.slice(0, 8)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {[m.veiculo_modelo, m.veiculo_placa].filter(Boolean).join(" · ") ||
                            "Veículo não informado"}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                          ativo
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {ativo ? "Ativo" : "Pausado"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={m.cidade || "Portel"}
                        disabled={atualizandoId === m.id}
                        onChange={(e) => alterarCidadeMotorista(m.id, e.target.value)}
                        className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 bg-white"
                      >
                        {municipios.map((mun) => (
                          <option key={mun.id} value={mun.nome}>
                            {mun.nome}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={atualizandoId === m.id}
                        onClick={() => alternarStatusMotorista(m)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition disabled:opacity-60 ${
                          ativo
                            ? "bg-orange-600 hover:bg-orange-700"
                            : "bg-emerald-600 hover:bg-emerald-700"
                        }`}
                      >
                        {atualizandoId === m.id ? "Salvando..." : ativo ? "Pausar" : "Ativar"}
                      </button>
                    </div>
                  </div>
                );
              })
            )
          ) : !ehAdmin && !mostrarHistorico ? (
            <button
              type="button"
              onClick={() => setMostrarHistorico(true)}
              className="w-full bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex items-center justify-between hover:border-[#0F4C5C] transition"
            >
              <span className="inline-flex items-center gap-2 text-sm font-extrabold text-[#0F4C5C]">
                <History className="w-4 h-4 text-[#10B981]" />
                Histórico ({ridesFiltradas.length})
              </span>
              <span className="text-xs font-bold text-slate-500">Ver corridas</span>
            </button>
          ) : (
            <div className="space-y-3">
              {!ehAdmin && (
                <button
                  type="button"
                  onClick={() => setMostrarHistorico(false)}
                  className="w-full bg-white rounded-2xl px-4 py-3 shadow-sm border border-slate-200 flex items-center justify-between hover:border-[#0F4C5C] transition"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0F4C5C]">
                    <History className="w-4 h-4 text-[#10B981]" />
                    Histórico ({ridesFiltradas.length})
                  </span>
                  <span className="text-xs font-bold text-slate-500">Ocultar</span>
                </button>
              )}

              {ridesFiltradas.length === 0 ? (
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
            </div>
          )}
        </section>
      </div>
    </main>
  );
}