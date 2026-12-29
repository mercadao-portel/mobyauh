"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password: senha,
      });

      if (error) {
        setErro(error.message);
        setLoading(false);
        return;
      }

      router.push("/painel");
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : "Erro ao entrar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F3F6F8] py-8 px-4 flex justify-center items-start">
      <main className="w-full max-w-md bg-white rounded-3xl shadow-md border border-gray-100 overflow-hidden">
        <header className="bg-gradient-to-br from-[#0F4C5C] to-[#16697A] p-5 text-white">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:text-white mb-3"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar ao início
          </Link>
          <h1 className="text-xl font-extrabold">Entrar no MOB&apos;YAUH</h1>
          <p className="text-xs text-white/80 mt-1">Acesse com seu e-mail e senha.</p>
        </header>

        <form onSubmit={handleLogin} className="p-5 space-y-4">
          {erro && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{erro}</span>
            </div>
          )}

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
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Sua senha"
              className="w-full bg-[#F3F6F8] border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#10B981]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0F4C5C] text-white font-bold py-3 rounded-xl hover:bg-[#0B3A46] transition text-sm shadow-sm disabled:opacity-60"
          >
            {loading ? "Entrando..." : "ENTRAR"}
          </button>

          <p className="text-center text-xs text-gray-600 pt-1">
            Ainda não tem conta?{" "}
            <Link href="/cadastro" className="font-bold text-[#10B981] hover:underline">
              Cadastre-se aqui
            </Link>
          </p>
        </form>
      </main>
    </div>
  );
}