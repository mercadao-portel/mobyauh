"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bike,
  Car,
  Package,
  DollarSign,
  MapPin,
  Navigation,
  Search,
  Sparkles,
  Store,
  ShieldCheck,
  User,
} from "lucide-react";

export default function HomePage() {
  const [embarque, setEmbarque] = useState("");
  const [destino, setDestino] = useState("");
  const [tipoVeiculo, setTipoVeiculo] = useState<"MOTO" | "CARRO">("MOTO");

  return (
    <div className="min-h-screen bg-[#F3F6F8] pb-28 flex justify-center">
      {/* Container estilo aplicativo movel */}
      <main className="w-full max-w-md bg-[#F3F6F8] min-h-screen shadow-sm relative">
        {/* Cabecalho Exclusivo MOB'YAUH (Azul Petroleo) */}
        <header className="bg-gradient-to-br from-[#0F4C5C] to-[#16697A] px-5 pt-6 pb-10 rounded-b-3xl shadow-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#10B981] text-white flex items-center justify-center font-extrabold text-lg shadow">
                M
              </div>
              <div>
                <p className="text-xs font-semibold text-white/80">MOB&apos;YAUH</p>
                <h1 className="text-xl font-bold text-white">Olá, passageiro!</h1>
              </div>
            </div>
            <Link
              href="/login"
              className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center text-white hover:bg-white/25 transition"
              aria-label="Entrar ou cadastrar"
              title="Entrar ou cadastrar"
            >
              <User className="w-5 h-5" />
            </Link>
          </div>
        </header>

        {/* Card Principal: PRA ONDE VAMOS? */}
        <section className="px-4 -mt-6">
          <div className="bg-white rounded-2xl shadow-md p-4 space-y-3 border border-gray-100">
            <div className="flex items-center gap-2 text-[#0F4C5C] font-extrabold text-lg">
              <Search className="w-5 h-5" />
              <span>PRA ONDE VAMOS?</span>
            </div>

            {/* Campo Embarque */}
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

            {/* Campo Destino */}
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

            {/* Escolha de Veiculo: MOTO ou CARRO */}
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

            <Link
              href="/cadastro"
              className="block text-center w-full bg-[#0F4C5C] text-white font-bold py-3 rounded-xl hover:bg-[#0B3A46] transition text-sm shadow-sm"
            >
              SOLICITAR {tipoVeiculo}
            </Link>
          </div>
        </section>

        {/* Banner de Anuncio Principal */}
        <section className="px-4 mt-5">
          <div className="bg-gradient-to-r from-[#0F4C5C] to-[#10B981] rounded-2xl p-4 shadow-md flex items-center justify-between gap-3 text-white">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 bg-[#F97316] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                <Sparkles className="w-3 h-3" /> DESTAQUE LOCAL
              </span>
              <h2 className="text-lg font-extrabold leading-tight">
                Você negocia o preço da sua corrida!
              </h2>
              <p className="text-xs text-white/90">
                Sem tarifa surpresa. Escolha a melhor proposta.
              </p>
              <Link
                href="/cadastro"
                className="inline-block mt-1 bg-white text-[#0F4C5C] font-bold text-xs px-4 py-1.5 rounded-full shadow-sm hover:bg-gray-50 transition"
              >
                Criar conta
              </Link>
            </div>
            <div className="w-20 h-20 rounded-2xl bg-white/15 text-white flex flex-col items-center justify-center shrink-0 backdrop-blur-sm">
              <Car className="w-9 h-9" />
              <span className="text-[10px] font-bold mt-0.5">MOB&apos;YAUH</span>
            </div>
          </div>
        </section>

        {/* Cards Menores de Anuncios e Parceiros */}
        <section className="px-4 mt-5">
          <h3 className="text-sm font-bold text-[#0F4C5C] mb-3">
            Anúncios e parceiros na sua cidade
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {/* Card 1 */}
            <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-gray-100 flex flex-col justify-between min-h-[125px]">
              <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center mb-2">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#111827]">Anuncie sua loja</p>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Apareça para todos os usuários do MOB&apos;YAUH.
                </p>
              </div>
            </div>

            {/* Card 2 */}
            <Link
              href="/cadastro"
              className="bg-white rounded-2xl p-3.5 shadow-sm border border-gray-100 flex flex-col justify-between min-h-[125px] hover:border-[#10B981] transition"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#10B981] flex items-center justify-center mb-2">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#111827]">Seja Motorista</p>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Moto R$ 79,90 · Carro R$ 124,90/mês.
                </p>
              </div>
            </Link>
          </div>
        </section>

        {/* Barra Inferior em Pilula */}
        <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-white rounded-full shadow-lg border border-gray-200 px-3 py-2 flex items-center gap-2 z-50">
          <Link
            href="/"
            className="flex items-center gap-1.5 bg-[#0F4C5C] text-white font-bold text-xs px-4 py-2.5 rounded-full shadow-sm"
          >
            <Car className="w-4 h-4" />
            <span>Corrida</span>
          </Link>
          <Link
            href="/cadastro"
            className="flex items-center gap-1.5 text-gray-600 hover:text-[#0F4C5C] font-semibold text-xs px-4 py-2.5 rounded-full transition"
          >
            <Package className="w-4 h-4" />
            <span>Entrega</span>
          </Link>
          <Link
            href="/login"
            className="flex items-center gap-1.5 text-gray-600 hover:text-[#0F4C5C] font-semibold text-xs px-4 py-2.5 rounded-full transition"
          >
            <DollarSign className="w-4 h-4" />
            <span>Pay</span>
          </Link>
        </nav>
      </main>
    </div>
  );
}