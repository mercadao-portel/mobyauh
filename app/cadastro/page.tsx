"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { User, Car, Bike, Package, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase";

type Plano = {
  tipo_veiculo: "MOTO" | "CARRO";
  valor_padrao: number;
  valor_promocional: number | null;
  promo_ativa: boolean;
};

export default function CadastroPage() {
  const [role, setRole] = useState<"passageiro" | "motorista">("passageiro");
  const [modalidade, setModalidade] = useState<"corrida" | "entrega" | "ambos">("corrida");
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [cpf, setCpf] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [endereco, setEndereco] = useState("");
  const [cnhNumero, setCnhNumero] = useState("");
  const [cnhCategoria, setCnhCategoria] = useState("");
  const [cnhValidade, setCnhValidade] = useState("");
  const [tipoVeiculo, setTipoVeiculo] = useState<"MOTO" | "CARRO">("MOTO");
  const [cidade, setCidade] = useState("Portel");
  const [municipiosAtivos, setMunicipiosAtivos] = useState<string[]>(["Portel"]);
  const [veiculoMarca, setVeiculoMarca] = useState("");
  const [veiculoModelo, setVeiculoModelo] = useState("");
  const [veiculoPlaca, setVeiculoPlaca] = useState("");
  const [linkPagamento, setLinkPagamento] = useState<string | null>(null);

  const [planos, setPlanos] = useState<Record<"MOTO" | "CARRO", Plano>>({
    MOTO: { tipo_veiculo: "MOTO", valor_padrao: 79.9, valor_promocional: 49.9, promo_ativa: true },
    CARRO: { tipo_veiculo: "CARRO", valor_padrao: 124.9, valor_promocional: 79.9, promo_ativa: true },
  });

  const [loading, setLoading] = useState(false);
  const [fotoPerfil, setFotoPerfil] = useState<File | null>(null);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  useEffect(() => {
    async function carregarMunicipios() {
      const supabase = createClient();
      const { data } = await supabase
        .from("municipios")
        .select("nome")
        .eq("ativo", true)
        .order("nome", { ascending: true });
      if (data && data.length > 0) {
        const nomes = data.map((item: { nome: string }) => item.nome);
        setMunicipiosAtivos(nomes);
        setCidade(nomes[0]);
      }
    }
    carregarMunicipios();

    async function carregarPlanos() {
      const supabase = createClient();
      const { data } = await supabase
        .from("subscription_plans")
        .select("tipo_veiculo, valor_padrao, valor_promocional, promo_ativa");

      if (data && data.length > 0) {
        const mapa = { ...planos };
        for (const row of data as Plano[]) {
          mapa[row.tipo_veiculo] = row;
        }
        setPlanos(mapa);
      }
    }
    carregarPlanos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function precoVigente(tipo: "MOTO" | "CARRO") {
    const p = planos[tipo];
    if (p.promo_ativa && p.valor_promocional && p.valor_promocional > 0) {
      return Number(p.valor_promocional);
    }
    return Number(p.valor_padrao);
  }

  function labelModalidade(m: "corrida" | "entrega" | "ambos") {
    if (m === "entrega") return "Entregador";
    if (m === "ambos") return "Corrida e Entregador";
    return "Corrida";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (role === "motorista") {
      setLinkPagamento(tipoVeiculo === "MOTO" ? "https://pag.ae/82usd-Gm9" : "https://pag.ae/82useRihM");
    }
    setSucesso("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password: senha,
        options: {
          emailRedirectTo: `${window.location.origin}/painel`,
          data: {
            role,
            modalidade: role === "motorista" ? modalidade : null,
            cidade,
            status_assinatura: role === "motorista" ? "pausada" : null,
            veiculo_marca: role === "motorista" ? veiculoMarca.trim() : null,
            veiculo_modelo: role === "motorista" ? veiculoModelo.trim() : null,
            veiculo_placa: role === "motorista" ? veiculoPlaca.trim().toUpperCase() : null,
            nome_completo: nomeCompleto,
            tipo_veiculo: role === "motorista" ? tipoVeiculo : null,
          },
        },
      });

      if (authError) {
        setErro(authError.message);
        setLoading(false);
        return;
      }

      if (authData.user && authData.session) {
let avatarUrl: string | null = null;
        if (fotoPerfil) {
          const ext = (fotoPerfil.name.split(".").pop() || "jpg").toLowerCase();
          const path = `${authData.user.id}/avatar-${Date.now()}.${ext}`;
          const { error: upErr } = await supabase.storage
            .from("avatares")
            .upload(path, fotoPerfil, { upsert: true });
          if (!upErr) {
            const { data: pub } = supabase.storage.from("avatares").getPublicUrl(path);
            avatarUrl = pub.publicUrl;
          }
        }

        const { error: profileError } = await supabase.from("profiles").insert({
          id: authData.user.id,
          role,
          avatar_url: avatarUrl,
          cidade,
          status_assinatura: role === "motorista" ? "pausada" : null,
          veiculo_marca: role === "motorista" ? veiculoMarca.trim() : null,
          veiculo_modelo: role === "motorista" ? veiculoModelo.trim() : null,
          veiculo_placa: role === "motorista" ? veiculoPlaca.trim().toUpperCase() : null,
          nome_completo: nomeCompleto,
          cpf,
          data_nascimento: dataNascimento || null,
          email,
          endereco,
        });

        if (profileError) {
          setErro("Conta criada, mas erro ao salvar perfil: " + profileError.message);
          setLoading(false);
          return;
        }

        if (role === "motorista") {
          const { error: driverError } = await supabase.from("drivers").insert({
            id: authData.user.id,
            cnh_numero: cnhNumero,
            cnh_categoria: cnhCategoria,
            cnh_validade: cnhValidade || null,
            aprovado: false,
            ativo: false,
          });

          if (driverError) {
            setErro("Perfil salvo, mas erro ao salvar dados de motorista: " + driverError.message);
            setLoading(false);
            return;
          }

          const valorMensal = precoVigente(tipoVeiculo);
          const { error: subError } = await supabase.from("subscriptions").insert({
            driver_id: authData.user.id,
            tipo_veiculo: tipoVeiculo,
            valor_mensal: valorMensal,
            status: "pendente",
          });

          if (subError) {
            setErro("Motorista salvo, mas erro ao registrar assinatura: " + subError.message);
            setLoading(false);
            return;
          }
        }
      }

      if (role === "motorista") {
        setLinkPagamento(tipoVeiculo === "MOTO" ? "https://pag.ae/82usd-Gm9" : "https://pag.ae/82useRihM");
      }
      setSucesso(
        role === "motorista"
          ? `Cadastro de motorista (${labelModalidade(modalidade)} · ${tipoVeiculo} · R$ ${precoVigente(tipoVeiculo).toFixed(2)}/mês) enviado! Confirme seu e-mail e aguarde aprovação ON/OFF.`
          : "Cadastro realizado! Verifique sua caixa de entrada (e spam) para confirmar seu e-mail antes de entrar."
      );
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : "Erro inesperado ao cadastrar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F3F6F8] py-6 px-4 flex justify-center">
      <main className="w-full max-w-md bg-white rounded-3xl shadow-md border border-gray-100 overflow-hidden">
        <header className="bg-gradient-to-br from-[#0F4C5C] to-[#16697A] p-5 text-white">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:text-white mb-3"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar ao início
          </Link>
          <h1 className="text-xl font-extrabold">Criar conta no MOB&apos;YAUH</h1>
          <p className="text-xs text-white/80 mt-1">
            Cadastro exclusivo por e-mail. Não exigimos telefone.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole("passageiro")}
              className={`flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm border transition ${
                role === "passageiro"
                  ? "bg-[#10B981]/15 border-[#10B981] text-[#0F4C5C]"
                  : "bg-[#F3F6F8] border-gray-200 text-gray-600"
              }`}
            >
              <User className="w-4 h-4" />
              Passageiro
            </button>
            <button
              type="button"
              onClick={() => setRole("motorista")}
              className={`flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm border transition ${
                role === "motorista"
                  ? "bg-[#10B981]/15 border-[#10B981] text-[#0F4C5C]"
                  : "bg-[#F3F6F8] border-gray-200 text-gray-600"
              }`}
            >
              <Car className="w-4 h-4" />
              Motorista
            </button>
          </div>

          {erro && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{erro}</span>
            </div>
          )}

          {sucesso && (
            <div className="flex items-start gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3 rounded-xl">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{sucesso}</span>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-[#0F4C5C] mb-1">Nome completo</label>
              <input
                type="text"
                required
                value={nomeCompleto}
                onChange={(e) => setNomeCompleto(e.target.value)}
                placeholder="Digite seu nome completo"
                className="w-full bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#10B981]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#0F4C5C] mb-1">CPF</label>
                <input
                  type="text"
                  required
                  value={cpf}
                  onChange={(e) => setCpf(e.target.value)}
                  placeholder="000.000.000-00"
                  className="w-full bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#10B981]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F4C5C] mb-1">Data de nasc.</label>
                <input
                  type="date"
                  required
                  value={dataNascimento}
                  onChange={(e) => setDataNascimento(e.target.value)}
                  className="w-full bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#10B981]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C5C] mb-1">E-mail</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seuemail@exemplo.com"
                className="w-full bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#10B981]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C5C] mb-1">Senha</label>
              <input
                type="password"
                required
                minLength={6}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#10B981]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C5C] mb-1">Endereço completo</label>
              <input
                type="text"
                required
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
                placeholder="Rua, número, bairro, cidade"
                className="w-full bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#10B981]"
              />
            </div>

            {role === "motorista" && (
              <div className="pt-2 border-t border-gray-100 space-y-3">
                <p className="text-xs font-extrabold text-[#F97316]">
                  Modalidade, Veículo e Habilitação
                </p>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#0F4C5C]">
                    Como você deseja atuar?
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setModalidade("corrida")}
                      className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-[11px] transition ${
                        modalidade === "corrida"
                          ? "bg-[#0F4C5C]/10 border-[#0F4C5C] text-[#0F4C5C] font-extrabold"
                          : "bg-[#F3F6F8] border-gray-200 text-gray-600 font-semibold"
                      }`}
                    >
                      <Car className="w-4 h-4 mb-1" />
                      Corrida
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalidade("entrega")}
                      className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-[11px] transition ${
                        modalidade === "entrega"
                          ? "bg-[#F97316]/15 border-[#F97316] text-[#EA580C] font-extrabold"
                          : "bg-[#F3F6F8] border-gray-200 text-gray-600 font-semibold"
                      }`}
                    >
                      <Package className="w-4 h-4 mb-1" />
                      Entregador
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalidade("ambos")}
                      className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-[11px] transition ${
                        modalidade === "ambos"
                          ? "bg-[#10B981]/15 border-[#10B981] text-[#0F4C5C] font-extrabold"
                          : "bg-[#F3F6F8] border-gray-200 text-gray-600 font-semibold"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 mb-1" />
                      Ambos
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTipoVeiculo("MOTO")}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs transition ${
                      tipoVeiculo === "MOTO"
                        ? "bg-[#10B981]/15 border-[#10B981] text-[#0F4C5C] font-extrabold"
                        : "bg-[#F3F6F8] border-gray-200 text-gray-600 font-semibold"
                    }`}
                  >
                    <Bike className="w-5 h-5 mb-1" />
                    <span>MOTO</span>
                    <span className="text-[11px] opacity-85">
                      R$ {precoVigente("MOTO").toFixed(2)}/mês
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipoVeiculo("CARRO")}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs transition ${
                      tipoVeiculo === "CARRO"
                        ? "bg-[#10B981]/15 border-[#10B981] text-[#0F4C5C] font-extrabold"
                        : "bg-[#F3F6F8] border-gray-200 text-gray-600 font-semibold"
                    }`}
                  >
                    <Car className="w-5 h-5 mb-1" />
                    <span>CARRO</span>
                    <span className="text-[11px] opacity-85">
                      R$ {precoVigente("CARRO").toFixed(2)}/mês
                    </span>
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0F4C5C] mb-1">Número da CNH</label>
                  <input
                    type="text"
                    required
                    value={cnhNumero}
                    onChange={(e) => setCnhNumero(e.target.value)}
                    placeholder="Número de registro da CNH"
                    className="w-full bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#10B981]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#0F4C5C] mb-1">Categoria</label>
                    <input
                      type="text"
                      required
                      value={cnhCategoria}
                      onChange={(e) => setCnhCategoria(e.target.value.toUpperCase())}
                      placeholder="Ex: A, B, AB"
                      className="w-full bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#10B981]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0F4C5C] mb-1">Validade</label>
                    <input
                      type="date"
                      required
                      value={cnhValidade}
                      onChange={(e) => setCnhValidade(e.target.value)}
                      className="w-full bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#10B981]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0F4C5C] mb-1">Município em execução</label>
                  <select
                    value={cidade}
                    onChange={(e) => setCidade(e.target.value)}
                    className="w-full bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#10B981]"
                  >
                    {municipiosAtivos.map((mun) => (
                      <option key={mun} value={mun}>
                        {mun}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#0F4C5C] mb-1">Marca</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Honda, Fiat"
                      value={veiculoMarca}
                      onChange={(e) => setVeiculoMarca(e.target.value)}
                      className="w-full bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#10B981]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0F4C5C] mb-1">Modelo</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Fan 160, Argo"
                      value={veiculoModelo}
                      onChange={(e) => setVeiculoModelo(e.target.value)}
                      className="w-full bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#10B981]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0F4C5C] mb-1">Placa</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: ABC1D23"
                    value={veiculoPlaca}
                    onChange={(e) => setVeiculoPlaca(e.target.value.toUpperCase())}
                    className="w-full bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2.5 text-sm uppercase outline-none focus:border-[#10B981]"
                  />
                </div>
              </div>
            )}
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">
              Foto de perfil {role === "motorista" ? "(obrigatória para aparecer ao passageiro)" : "(opcional)"}
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setFotoPerfil(e.target.files?.[0] ?? null)}
              className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:font-bold file:bg-[#0F4C5C] file:text-white hover:file:bg-[#0B3A46]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0F4C5C] text-white font-bold py-3 rounded-xl hover:bg-[#0B3A46] transition text-sm shadow-sm disabled:opacity-60"
          >
            {loading
              ? "Cadastrando..."
              : role === "motorista"
              ? `CRIAR CONTA DE ${labelModalidade(modalidade).toUpperCase()} (${tipoVeiculo})`
              : "CRIAR CONTA DE PASSAGEIRO"}
          </button>

          {linkPagamento && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-2.5 text-center">
              <p className="text-xs font-extrabold text-[#0F4C5C]">
                Cadastro realizado! Sua conta aguarda ativação.
              </p>
              <p className="text-[11px] text-slate-600">
                Clique abaixo para pagar a mensalidade ({tipoVeiculo}) via PagBank:
              </p>
              <a
                href={linkPagamento}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full bg-[#F97316] hover:bg-[#EA580C] text-white font-bold text-xs py-3 rounded-xl transition"
              >
                PAGAR MENSALIDADE ({tipoVeiculo}) NO PAGBANK
              </a>
              <Link
                href="/painel"
                className="block w-full bg-[#0F4C5C] hover:bg-[#16697A] text-white font-bold text-xs py-2.5 rounded-xl transition"
              >
                Ir para o painel
              </Link>
            </div>
          )}

          <p className="text-center text-xs text-gray-600 pt-1">
            Já tem conta?{" "}
            <Link href="/login" className="font-bold text-[#0F4C5C] hover:underline">
              Entrar
            </Link>
          </p>
        </form>
      </main>
    </div>
  );
}