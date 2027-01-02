"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Store,
  ImagePlus,
  FileCheck2,
  ExternalLink,
  CheckCircle2,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";

const PAGBANK_ANUNCIO_URL = "https://pag.ae/82uAbUxEu";

type ParceiroAtivo = {
  id: string;
  negocio: string;
  municipio: string;
  categoria: string | null;
  endereco: string | null;
  telefone: string;
  descricao: string | null;
  horario_abertura?: string | null;
  horario_fechamento?: string | null;
  atende_madrugada?: boolean | null;
  faz_delivery?: boolean | null;
  midia_url: string | null;
};

function ehVideoArquivo(urlOrName: string | null | undefined, mime?: string | null): boolean {
  if (mime && mime.startsWith("video/")) return true;
  if (!urlOrName) return false;
  return /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(urlOrName);
}

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

function estaAbertoAgora(abertura?: string | null, fechamento?: string | null): boolean | null {
  if (!abertura || !fechamento) return null;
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
  if (minA === minF) return true;
  if (minA < minF) return agora >= minA && agora <= minF;
  return agora >= minA || agora <= minF;
}
export default function ParceirosPage() {
  const [aba, setAba] = useState<"vitrine" | "cadastrar">("vitrine");
  const [ativos, setAtivos] = useState<ParceiroAtivo[]>([]);

  const [negocio, setNegocio] = useState("");
  const [categoria, setCategoria] = useState("Comércio");
  const [municipio, setMunicipio] = useState("Portel");
  const [endereco, setEndereco] = useState("");
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [descricao, setDescricao] = useState("");
  const [horarioAbertura, setHorarioAbertura] = useState("");
  const [horarioFechamento, setHorarioFechamento] = useState("");
  const [atendeMadrugada, setAtendeMadrugada] = useState(false);
  const [fazDelivery, setFazDelivery] = useState(false);
  const [banner, setBanner] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [comprovante, setComprovante] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    supabase
      .from("parceiros")
      .select("id, negocio, municipio, categoria, endereco, telefone, descricao, midia_url, horario_abertura, horario_fechamento, atende_madrugada, faz_delivery")
      .eq("ativo", true)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) setAtivos(data as ParceiroAtivo[]);
      });
  }, []);

  function selecionarBanner(file: File | null) {
    setBanner(file);
    if (file) setBannerPreview(URL.createObjectURL(file));
    else setBannerPreview(null);
  }

  async function uploadArquivo(bucket: string, file: File) {
    const supabase = getSupabase();
    if (!supabase) return null;
    const ext = file.name.split(".").pop() || "jpg";
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(fileName, file, { upsert: false });
    if (error) throw error;
    const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
    return data?.publicUrl || null;
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!negocio.trim() || !nome.trim() || !telefone.trim() || !endereco.trim()) return;
    if (!banner) {
      setErro("Envie o banner/imagem da sua loja para destacar seu anúncio.");
      return;
    }

    setEnviando(true);
    try {
      const supabase = getSupabase();
      if (!supabase) throw new Error("Supabase não configurado.");

      const midiaUrl = await uploadArquivo("parceiros", banner);
      const comprovanteUrl = comprovante
        ? await uploadArquivo("comprovantes-parceiros", comprovante)
        : null;

      const { error } = await supabase.from("parceiros").insert({
        negocio: negocio.trim(),
        categoria,
        municipio,
        endereco: endereco.trim(),
        nome_responsavel: nome.trim(),
        telefone: telefone.trim(),
        descricao: descricao.trim() || null,
        horario_abertura: horarioAbertura || null,
        horario_fechamento: horarioFechamento || null,
        atende_madrugada: atendeMadrugada,
        faz_delivery: fazDelivery,
        midia_url: midiaUrl,
        comprovante_url: comprovanteUrl,
        valor_mensal: 49.9,
        status_assinatura: "pausada",
        ativo: false,
      });

      if (error) throw error;
      setEnviado(true);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao salvar anúncio.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F3F7F7] pb-24">
      <header className="bg-[#0F4C5C] text-white px-4 py-4 flex items-center gap-3 shadow-sm">
        <Link href="/" className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-lg font-extrabold leading-tight">Parceiros MOB&apos;YAUH</h1>
          <p className="text-xs text-white/80">Vitrine local e divulgação por R$ 49,90/mês</p>
        </div>
      </header>

      <div className="max-w-md mx-auto p-4 space-y-4">
        <div className="flex gap-2 bg-white p-1.5 rounded-2xl shadow-sm border border-slate-100">
          <button
            type="button"
            onClick={() => setAba("vitrine")}
            className={`flex-1 py-2.5 rounded-xl text-xs font-extrabold transition ${
              aba === "vitrine" ? "bg-[#0F4C5C] text-white" : "text-slate-600"
            }`}
          >
            Lojas Parceiras ({ativos.length})
          </button>
          <button
            type="button"
            onClick={() => { setAba("cadastrar"); setEnviado(false); }}
            className={`flex-1 py-2.5 rounded-xl text-xs font-extrabold transition ${
              aba === "cadastrar" ? "bg-[#10B981] text-white" : "text-slate-600"
            }`}
          >
            Anunciar minha loja
          </button>
        </div>

        {aba === "vitrine" ? (
          <div className="space-y-3">
            {ativos.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center border border-slate-100 space-y-2">
                <Store className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-[#0F4C5C]">Seja a primeira loja em destaque</p>
                <p className="text-xs text-slate-500">
                  Coloque o banner da sua empresa no MOB&apos;YAUH por <strong>R$ 49,90/mês</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setAba("cadastrar")}
                  className="mt-2 inline-flex items-center justify-center rounded-xl bg-[#10B981] px-4 py-2.5 text-xs font-bold text-white"
                >
                  Anunciar agora
                </button>
              </div>
            ) : (
              ativos.map((p) => {
                const zap = p.telefone.replace(/\D/g, "");
                return (
                  <article
                    key={p.id}
                    className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100"
                  >
                    <div className="h-44 w-full bg-[#0F4C5C]/10 relative">
                      {p.midia_url ? (
                        ehVideoArquivo(p.midia_url) ? (
                          <video
                            src={p.midia_url}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img src={p.midia_url} alt={p.negocio} className="h-full w-full object-cover" />
                        )
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-[#0F4C5C]/40">
                          <Store className="w-10 h-10" />
                        </div>
                      )}
                      {p.categoria && (
                        <span className="absolute top-3 left-3 bg-white/95 text-[#0F4C5C] text-[10px] font-extrabold px-2.5 py-1 rounded-full shadow-sm">
                          {p.categoria}
                        </span>
                      )}
                    </div>
                    <div className="p-4 space-y-2">
                      <h2 className="font-extrabold text-[#0F4C5C] text-base">{p.negocio}</h2>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 shrink-0 text-[#10B981]" />
                        {p.endereco ? `${p.endereco} • ${p.municipio}` : p.municipio}
                      </p>
                      {p.descricao && <p className="text-xs text-slate-600">{p.descricao}</p>}
                      {(() => {
                        const aberto = estaAbertoAgora(p.horario_abertura, p.horario_fechamento);
                        const temHorario = Boolean(p.horario_abertura && p.horario_fechamento);
                        if (!temHorario && !p.atende_madrugada && !p.faz_delivery) return null;
                        return (
                          <div className="flex flex-wrap gap-1.5 pt-1">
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
                                {p.horario_abertura} às {p.horario_fechamento}
                              </span>
                            )}
                            {p.atende_madrugada && (
                              <span className="inline-flex items-center rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                                Madrugada
                              </span>
                            )}
                            {p.faz_delivery && (
                              <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                Delivery
                              </span>
                            )}
                          </div>
                        );
                      })()}
                      <a
                        href={`https://wa.me/55${zap}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#10B981] py-2.5 text-xs font-bold text-white hover:bg-[#059669] transition"
                      >
                        <MessageCircle className="w-4 h-4" /> Chamar no WhatsApp
                      </a>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        ) : enviado ? (
          <section className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 space-y-3 text-center">
            <CheckCircle2 className="w-12 h-12 text-[#10B981] mx-auto" />
            <h2 className="font-extrabold text-[#0F4C5C] text-base">Banner e cadastro enviados!</h2>
            <p className="text-xs text-slate-600">
              Seu anúncio de <strong>{negocio}</strong> ({municipio}) entrou como <strong>pausado</strong>. Conclua o pagamento de <strong>R$ 49,90/mês</strong> no PagBank para o admin ativar na vitrine.
            </p>
            <a
              href={PAGBANK_ANUNCIO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-[#10B981] hover:bg-[#059669] text-white font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2 transition"
            >
              Pagar R$ 49,90 no PagBank <ExternalLink className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={() => { setEnviado(false); setAba("vitrine"); }}
              className="text-xs font-bold text-[#0F4C5C] underline"
            >
              Voltar para a vitrine
            </button>
          </section>
        ) : (
          <form onSubmit={enviar} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 space-y-3">
            <div className="rounded-xl bg-[#0F4C5C]/5 border border-[#0F4C5C]/15 p-3 text-xs text-[#0F4C5C]">
              <strong>Plano Parceiro Profissional — R$ 49,90/mês</strong><br />
              Seu banner em destaque na vitrine com botão direto para o seu WhatsApp.
            </div>

            {bannerPreview && (
              <div className="rounded-2xl overflow-hidden border border-slate-200">
                <p className="text-[10px] font-bold uppercase tracking-wide bg-slate-50 px-3 py-1.5 text-slate-500">
                  Pré-visualização do banner no app
                </p>
                {ehVideoArquivo(banner?.name || bannerPreview, banner?.type) ? (
                  <video
                    src={bannerPreview}
                    controls
                    playsInline
                    muted
                    className="h-40 w-full object-cover bg-black"
                  />
                ) : (
                  <img src={bannerPreview} alt="Prévia do banner" className="h-40 w-full object-cover" />
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Banner / imagem da loja *</label>
              <label className="flex items-center gap-2 w-full rounded-xl border-2 border-dashed border-[#10B981]/50 px-3 py-3 text-xs text-[#0F4C5C] cursor-pointer bg-[#10B981]/5 hover:bg-[#10B981]/10 transition">
                <ImagePlus className="w-4 h-4 text-[#10B981] shrink-0" />
                <span className="truncate font-bold">
                  {banner ? banner.name : "Selecionar banner da loja (JPG/PNG)"}
                </span>
                <input
                  type="file"
                  accept="image/*,video/mp4,video/webm,video/quicktime"
                  className="hidden"
                  onChange={(e) => selecionarBanner(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Categoria</label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white outline-none focus:border-[#0F4C5C]"
                >
                  <option value="Comércio">Comércio</option>
                  <option value="Alimentação">Alimentação</option>
                  <option value="Farmácia">Farmácia</option>
                  <option value="Serviços">Serviços</option>
                  <option value="Moda">Moda</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Município</label>
                <select
                  value={municipio}
                  onChange={(e) => setMunicipio(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white outline-none focus:border-[#0F4C5C]"
                >
                  <option value="Portel">Portel</option>
                  <option value="Bagre">Bagre</option>
                  <option value="Breves">Breves</option>
                  <option value="Melgaço">Melgaço</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nome do negócio / loja *</label>
              <input
                required
                value={negocio}
                onChange={(e) => setNegocio(e.target.value)}
                placeholder="Ex: Restaurante Sabor do Marajó"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F4C5C]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Endereço completo *</label>
              <input
                required
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
                placeholder="Ex: Av. Duque de Caxias, 45 - Centro"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F4C5C]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Responsável *</label>
                <input
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F4C5C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp *</label>
                <input
                  required
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(91) 99999-9999"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F4C5C]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Descrição / promoção</label>
              <textarea
                rows={2}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Ex: Delivery grátis acima de R$ 30"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F4C5C]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Abre às</label>
                <input
                  type="time"
                  value={horarioAbertura}
                  onChange={(e) => setHorarioAbertura(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F4C5C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Fecha às</label>
                <input
                  type="time"
                  value={horarioFechamento}
                  onChange={(e) => setHorarioFechamento(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F4C5C]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={atendeMadrugada}
                  onChange={(e) => setAtendeMadrugada(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#0F4C5C] focus:ring-[#0F4C5C]"
                />
                Atende na madrugada (após 1h)
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fazDelivery}
                  onChange={(e) => setFazDelivery(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#10B981] focus:ring-[#10B981]"
                />
                Faz delivery / entrega
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Comprovante de pagamento (opcional)
              </label>
              <label className="flex items-center gap-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs text-slate-600 cursor-pointer bg-slate-50">
                <FileCheck2 className="w-4 h-4 text-[#0F4C5C] shrink-0" />
                <span className="truncate">
                  {comprovante ? comprovante.name : "Anexar comprovante (imagem/PDF)"}
                </span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => setComprovante(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            {erro && (
              <p className="text-xs text-red-600 bg-red-50 rounded-xl p-2.5">{erro}</p>
            )}

            <button
              type="submit"
              disabled={enviando}
              className="w-full bg-[#0F4C5C] hover:bg-[#0b3945] disabled:opacity-60 text-white font-bold py-3 rounded-xl text-sm transition"
            >
              {enviando ? "Enviando banner..." : "Salvar anúncio e pagar R$ 49,90"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}