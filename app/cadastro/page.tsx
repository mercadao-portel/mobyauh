"use client";

import { useState } from "react";
import Link from "next/link";
import { User, Car, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase";

export default function CadastroPage() {
  const [role, setRole] = useState<"passageiro" | "motorista">("passageiro");
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [cpf, setCpf] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [endereco, setEndereco] = useState("");
  const [cnhNumero, setCnhNumero] = useState("");
  const [cnhCategoria, setCnhCategoria] = useState("");
  const [cnhValidade, setCnhValidade] = useState("");

  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setSucesso("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password: senha,
        options: {
          data: {
            role,
            nome_completo: nomeCompleto,
          },
        },
      });

      if (authError) {
        setErro(authError.message);
        setLoading(false);
        return;
      }

      if (authData.user) {
        const { error: profileError } = await supabase.from("profiles").insert({
          id: authData.user.id,
          role,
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
        }
      }

      setSucesso(
        "Cadastro realizado! Verifique sua caixa de entrada (e spam) para confirmar seu e-mail antes de entrar."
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
        {/* Cabecalho */}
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
          {/* Escolha de Perfil */}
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
                  Dados da Habilitação (Motorista)
                </p>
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
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0F4C5C] text-white font-bold py-3 rounded-xl hover:bg-[#0B3A46] transition text-sm shadow-sm disabled:opacity-60"
          >
            {loading ? "Cadastrando..." : `CRIAR CONTA DE ${role.toUpperCase()}`}
          </button>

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