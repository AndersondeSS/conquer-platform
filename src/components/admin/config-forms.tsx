'use client'

import { useEffect, useRef, useState } from 'react'
import { Globe, Link2, Palette, Video, LayoutTemplate, Save, Film, Bell, Copy, KeyRound, Send } from 'lucide-react'
import { usePush } from '@/components/shared/pwa'
import { Card } from '@/components/ui/card'
import { BackgroundVideo } from '@/components/shared/background-video'
import { Field, Notice, inputCls } from '@/components/ui/form'
import { useSupabase } from '@/lib/use-session'
import { salvarConfig } from '@/app/admin/configuracoes/actions'
import { DEFAULT_CONTACT, DEFAULT_FEATURES, DEFAULT_MENTORIA, DEFAULT_THEME, THEME_PRESETS, handle, waLink, waPretty, type Contact, type Features, type Mentoria, type Theme, DEFAULT_HERO_VIDEO, DEFAULT_SCREEN_VIDEO, mergeHeroVideo, videoSource, type HeroVideo, type ScreenVideo } from '@/lib/site-config'

type Msg = { t: 'ok' | 'erro'; s: string } | null

function useBlock<T extends Record<string, unknown>>(key: string, def: T) {
  const supabase = useSupabase()
  const [v, setV] = useState<T>(def)
  useEffect(() => { supabase.from('site_settings').select('value').eq('key', key).maybeSingle().then(({ data }) => { if (data?.value) setV({ ...def, ...(data.value as Partial<T>) }) }) }, [supabase, key]) // eslint-disable-line react-hooks/exhaustive-deps
  return [v, setV] as const
}

function SaveBar({ onSave, msg, busy }: { onSave: () => void; msg: Msg; busy: boolean }) {
  return (
    <div className="mt-5 flex items-center gap-3 flex-wrap">
      <button type="button" disabled={busy} onClick={onSave} className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[var(--gold)] text-black text-sm font-semibold uppercase tracking-wider disabled:opacity-50"><Save className="w-4 h-4" />{busy ? 'Salvando...' : 'Salvar'}</button>
      {msg && <Notice type={msg.t}>{msg.s}</Notice>}
    </div>
  )
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 p-3 bg-[var(--graphite)] rounded-lg border border-[var(--gray-dark)]">
      <div><p className="text-sm font-medium">{label}</p><p className="text-xs text-[var(--gray-text)]">{hint}</p></div>
      <label className="relative inline-flex items-center cursor-pointer shrink-0">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only peer" />
        <div className="w-11 h-6 bg-[var(--gray-dark)] rounded-full peer peer-checked:bg-[var(--gold)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full" />
      </label>
    </div>
  )
}

async function save(key: 'contact' | 'theme' | 'features' | 'mentoria' | 'hero_video', value: Record<string, unknown>, setMsg: (m: Msg) => void, setBusy: (b: boolean) => void, ok: string) {
  setBusy(true); setMsg(null)
  const r = await salvarConfig(key, value)
  setBusy(false)
  setMsg(r.ok ? { t: 'ok', s: ok } : { t: 'erro', s: r.error })
}

export function ContactForm() {
  const [c, setC] = useBlock<Contact>('contact', DEFAULT_CONTACT)
  const [msg, setMsg] = useState<Msg>(null)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof Contact) => (e: React.ChangeEvent<HTMLInputElement>) => setC((p) => ({ ...p, [k]: e.target.value }))
  const wa = waLink(c.whatsapp)
  return (
    <>
      <Card>
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><Globe className="w-5 h-5 text-[var(--gold)]" /> Organização</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Nome da organização"><input value={c.org_name} onChange={set('org_name')} className={inputCls} /></Field>
          <Field label="Fuso horário"><input value="America/Manaus (UTC-4)" readOnly className={inputCls} /></Field>
          <Field label="E-mail de contato"><input type="email" value={c.email} onChange={set('email')} placeholder="email@exemplo.com" className={inputCls} /></Field>
          <Field label="Endereço / local de atendimento"><input value={c.address} onChange={set('address')} placeholder="Cidade, bairro ou academia" className={inputCls} /></Field>
        </div>
      </Card>
      <Card>
        <h2 className="text-lg font-semibold mb-2 flex items-center gap-2"><Link2 className="w-5 h-5 text-[var(--gold)]" /> Redes Sociais e Contato</h2>
        <p className="text-xs text-[var(--gray-text)] mb-4">Estes dados aparecem no site institucional, na tela de login e nos botões de contato.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="WhatsApp" hint={wa !== '#' ? `Pré-visualização: ${waPretty(c.whatsapp)} → ${wa.replace('https://', '')}` : 'Informe com DDD, ex.: (92) 98458-7740'}><input value={c.whatsapp} onChange={set('whatsapp')} placeholder="(92) 99999-9999" className={inputCls} /></Field>
          <Field label="Instagram" hint={c.instagram ? `instagram.com/${handle(c.instagram)}` : undefined}><input value={c.instagram} onChange={set('instagram')} placeholder="@seuusuario" className={inputCls} /></Field>
          <Field label="YouTube (opcional)"><input value={c.youtube} onChange={set('youtube')} placeholder="youtube.com/@seucanal" className={inputCls} /></Field>
          <Field label="TikTok (opcional)"><input value={c.tiktok} onChange={set('tiktok')} placeholder="@seuusuario" className={inputCls} /></Field>
        </div>
        <SaveBar busy={busy} msg={msg} onSave={() => save('contact', { ...c, whatsapp: c.whatsapp.replace(/\D/g, ''), instagram: handle(c.instagram) }, setMsg, setBusy, 'Dados salvos! O site já usa o novo contato.')} />
      </Card>
    </>
  )
}

export function ThemeForm() {
  const [t, setT] = useBlock<Theme>('theme', DEFAULT_THEME)
  function pick(p: Partial<Theme>) {
    setT((x) => ({ ...x, ...p }))
    if (p.ui) document.documentElement.dataset.ui = p.ui
    if (p.scheme) document.documentElement.dataset.scheme = p.scheme
  }
  const [msg, setMsg] = useState<Msg>(null)
  const [busy, setBusy] = useState(false)
  return (
    <Card>
      <h2 className="text-lg font-semibold mb-2 flex items-center gap-2"><Palette className="w-5 h-5 text-[var(--gold)]" /> Visual do Sistema</h2>
      <p className="text-xs text-[var(--gray-text)] mb-4">Cor de destaque usada nos botões, títulos e ícones do site, do painel e do portal do aluno.</p>
      <div className="grid md:grid-cols-2 gap-4 mb-5">
        <Field label="Estilo do sistema" hint="Moderno: títulos grandes, cantos bem arredondados e botões em pílula (inspirado no Everfit).">
          <select value={t.ui} onChange={(e) => pick({ ui: e.target.value as Theme['ui'] })} className={inputCls}><option value="classic">Clássico (atual)</option><option value="modern">Moderno</option></select>
        </Field>
        <Field label="Fundo" hint="Escuro (atual) ou claro. A pré-visualização é imediata; só vale para todos depois de salvar.">
          <select value={t.scheme} onChange={(e) => pick({ scheme: e.target.value as Theme['scheme'] })} className={inputCls}><option value="dark">Escuro</option><option value="light">Claro</option></select>
        </Field>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {THEME_PRESETS.map((p) => (
          <button key={p.name} type="button" onClick={() => setT((x) => ({ ...x, accent: p.accent, accent_light: p.accent_light }))}
            className={`flex items-center gap-3 p-3 rounded-lg border text-left text-sm ${t.accent.toLowerCase() === p.accent.toLowerCase() ? 'border-[var(--gold)]' : 'border-[var(--gray-dark)]'}`}>
            <span className="w-8 h-8 rounded-full shrink-0" style={{ background: `linear-gradient(135deg, ${p.accent}, ${p.accent_light})` }} />{p.name}
          </button>))}
      </div>
      <div className="flex items-center gap-4 mt-4 flex-wrap">
        <label className="text-sm text-[var(--gray-text)] flex items-center gap-2">Cor principal <input type="color" value={t.accent} onChange={(e) => setT((p) => ({ ...p, accent: e.target.value }))} className="w-10 h-10 bg-transparent border-0" /></label>
        <label className="text-sm text-[var(--gray-text)] flex items-center gap-2">Cor clara <input type="color" value={t.accent_light} onChange={(e) => setT((p) => ({ ...p, accent_light: e.target.value }))} className="w-10 h-10 bg-transparent border-0" /></label>
        <span className="px-4 py-2 rounded-lg text-sm font-semibold text-black" style={{ background: t.accent }}>Exemplo de botão</span>
      </div>
      <SaveBar busy={busy} msg={msg} onSave={() => save('theme', { ...t }, setMsg, setBusy, 'Visual salvo! Ele já vale para o site, o painel e o portal do aluno.')} />
    </Card>
  )
}

export function FeaturesForm() {
  const [f, setF] = useBlock<Features>('features', DEFAULT_FEATURES)
  const [msg, setMsg] = useState<Msg>(null)
  const [busy, setBusy] = useState(false)
  return (
    <Card>
      <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><LayoutTemplate className="w-5 h-5 text-[var(--gold)]" /> Site Institucional</h2>
      <div className="space-y-3">
        <Toggle label="Exibir galeria de fotos" hint="Mostra a galeria com fotos do profissional no site" checked={f.gallery} onChange={(v) => setF((p) => ({ ...p, gallery: v }))} />
        <Toggle label="Selos flutuantes na foto do topo" hint="Cartões “Treino concluído” e “Evolução” sobre as fotos da página inicial (desligado deixa as fotos limpas)" checked={!!f.floating_badges} onChange={(v) => setF((p) => ({ ...p, floating_badges: v }))} />
        <Toggle label="Botão de WhatsApp flutuante" hint="Botão fixo no canto inferior direito do site" checked={f.whatsapp_float} onChange={(v) => setF((p) => ({ ...p, whatsapp_float: v }))} />
      </div>
      <SaveBar busy={busy} msg={msg} onSave={() => save('features', { ...f }, setMsg, setBusy, 'Salvo! O site já reflete a mudança.')} />
    </Card>
  )
}

export function MentoriaForm() {
  const [m, setM] = useBlock<Mentoria>('mentoria', DEFAULT_MENTORIA)
  const [msg, setMsg] = useState<Msg>(null)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof Mentoria) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setM((p) => ({ ...p, [k]: e.target.value }))
  return (
    <Card>
      <h2 className="text-lg font-semibold mb-2 flex items-center gap-2"><Video className="w-5 h-5 text-[var(--gold)]" /> Mentoria Online</h2>
      <p className="text-xs text-[var(--gray-text)] mb-4">Dados padrão para atendimentos por videochamada.</p>
      <div className="space-y-4">
        <Toggle label="Habilitar mentoria online" hint="Permite atendimentos por videochamada" checked={m.enabled} onChange={(v) => setM((p) => ({ ...p, enabled: v }))} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Plataforma"><select value={m.platform} onChange={set('platform')} className={inputCls}><option value="google-meet">Google Meet</option><option value="zoom">Zoom</option><option value="whatsapp-video">WhatsApp Vídeo</option><option value="custom">Link personalizado</option></select></Field>
          <Field label="Link da sala / ID da reunião"><input value={m.link} onChange={set('link')} placeholder="meet.google.com/xxx-xxxx-xxx" className={inputCls} /></Field>
          <Field label="Duração padrão"><select value={m.duration} onChange={set('duration')} className={inputCls}>{['30', '45', '60', '90'].map((d) => <option key={d} value={d}>{d} minutos</option>)}</select></Field>
          <Field label="Valor da sessão avulsa"><input value={m.price} onChange={set('price')} placeholder="R$ 150,00" className={inputCls} /></Field>
        </div>
      </div>
      <SaveBar busy={busy} msg={msg} onSave={() => save('mentoria', { ...m }, setMsg, setBusy, 'Mentoria salva.')} />
    </Card>
  )
}


function VideoSlot({ title, hint, v, setV, onCommit }: { title: string; hint: string; v: ScreenVideo; setV: (n: ScreenVideo) => void; onCommit: (n: ScreenVideo) => void }) {
  const supabase = useSupabase()
  const [up, setUp] = useState(false)
  const [err, setErr] = useState('')
  const src = videoSource({ ...v, enabled: true })

  async function pick(file: File | undefined) {
    if (!file) return
    setErr('')
    if (file.size > 50 * 1024 * 1024) return setErr('O vídeo passa de 50 MB. Reduza o tamanho ou use um link do YouTube.')
    setUp(true)
    const ext = (file.name.split('.').pop() ?? 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '')
    const np = `${crypto.randomUUID()}.${ext}`
    const r = await supabase.storage.from('site-videos').upload(np, file, { contentType: file.type || 'video/mp4' })
    setUp(false)
    if (r.error) return setErr('Não foi possível enviar o vídeo: ' + r.error.message)
    if (v.path) await supabase.storage.from('site-videos').remove([v.path])
    const n = { ...v, path: np, url: '', enabled: true }
    setV(n); onCommit(n)
  }
  async function remover() {
    if (v.path) await supabase.storage.from('site-videos').remove([v.path])
    const n = { ...v, path: '', url: '', enabled: false }
    setV(n); onCommit(n)
  }

  return (
    <div className="p-4 rounded-xl border border-[var(--gray-dark)] space-y-4">
      <Toggle label={title} hint={hint} checked={v.enabled} onChange={(c) => { const n = { ...v, enabled: c }; setV(n); onCommit(n) }} />
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Enviar vídeo (MP4, até 50 MB)">
          <input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={up} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} className="block w-full text-sm text-[var(--gray-text)] file:mr-3 file:px-4 file:py-2 file:rounded-lg file:border-0 file:bg-[var(--gold)] file:text-black file:font-semibold" />
        </Field>
        <Field label="ou link (YouTube, Vimeo ou MP4 direto)"><input value={v.url} onChange={(e) => setV({ ...v, url: e.target.value, path: v.path && e.target.value ? '' : v.path })} placeholder="https://youtube.com/watch?v=..." className={inputCls} /></Field>
      </div>
      <Field label={`Escurecer o vídeo (${v.overlay}%) — melhora a leitura dos textos`}><input type="range" min={0} max={90} value={v.overlay} onChange={(e) => setV({ ...v, overlay: Number(e.target.value) })} className="w-full accent-[var(--gold)]" /></Field>
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Enquadramento" hint="Inteiro: mostra o vídeo todo, sem cortar ninguém (recomendado para vídeo vertical). Preencher: ocupa a tela toda e corta as bordas.">
          <select value={v.fit} onChange={(e) => setV({ ...v, fit: e.target.value as ScreenVideo['fit'] })} className={inputCls}><option value="contain">Inteiro (sem cortar)</option><option value="cover">Preencher a tela (corta)</option></select>
        </Field>
        {v.fit === 'cover'
          ? <Field label={`Altura do corte (${v.pos}%)`} hint="Arraste para mostrar mais o topo (cabeça) ou a base do vídeo."><input type="range" min={0} max={100} value={v.pos} onChange={(e) => setV({ ...v, pos: Number(e.target.value) })} className="w-full accent-[var(--gold)]" /></Field>
          : <Field label="Posição na tela" hint="Onde o vídeo inteiro fica. No login, esquerda ou direita evita que o cartão cubra a pessoa."><select value={v.side} onChange={(e) => setV({ ...v, side: e.target.value as ScreenVideo['side'] })} className={inputCls}><option value="left">Esquerda</option><option value="center">Centro</option><option value="right">Direita</option></select></Field>}
      </div>
      {up && <p className="text-xs text-[var(--gold)]">Enviando vídeo...</p>}
      {err && <Notice type="erro">{err}</Notice>}
      {src && (
        <div className="space-y-2">
          <div className="relative h-56 rounded-xl overflow-hidden bg-black">
            {src.kind === 'file' ? <BackgroundVideo v={{ ...v, enabled: true }} /> : <p className="p-4 text-xs text-[var(--gray-text)]">Vídeo por link: a prévia aparece no site depois de salvar.</p>}
          </div>
          <button type="button" onClick={remover} className="text-xs text-red-400 hover:underline">Remover vídeo</button>
        </div>
      )}
    </div>
  )
}

export function VideoTelaForm() {
  const [h, setH] = useState<HeroVideo>(DEFAULT_HERO_VIDEO)
  const [msg, setMsg] = useState<Msg>(null)
  const [busy, setBusy] = useState(false)
  const supabase = useSupabase()
  useEffect(() => { supabase.from('site_settings').select('value').eq('key', 'hero_video').maybeSingle().then(({ data }) => { if (data?.value) setH(mergeHeroVideo(data.value as Partial<HeroVideo>)) }) }, [supabase])
  void DEFAULT_SCREEN_VIDEO
  /** Ao enviar ou remover um arquivo, já grava a configuração (não depende de clicar em Salvar) */
  function persist(next: HeroVideo) { setH(next); save('hero_video', JSON.parse(JSON.stringify(next)), setMsg, setBusy, 'Vídeo enviado e salvo! O site e o sistema já usam o novo vídeo.') }
  return (
    <Card>
      <h2 className="text-lg font-semibold mb-2 flex items-center gap-2"><Film className="w-5 h-5 text-[var(--gold)]" /> Vídeo de Fundo</h2>
      <p className="text-xs text-[var(--gray-text)] mb-4">Escolha um vídeo que toca em loop, sem som, no fundo das telas iniciais. Prefira vídeos curtos (10 a 30 segundos) e leves.</p>
      <div className="space-y-4">
        <VideoSlot title="Vídeo na página inicial do site" hint="Aparece no fundo da primeira tela do site público" v={h.site} setV={(n) => setH((p) => ({ ...p, site: n }))} onCommit={(n) => persist({ ...h, site: n })} />
        <VideoSlot title="Vídeo no sistema (login e telas iniciais)" hint="Aparece no fundo da tela de login e na faixa de boas-vindas do painel e do portal do aluno" v={h.system} setV={(n) => setH((p) => ({ ...p, system: n }))} onCommit={(n) => persist({ ...h, system: n })} />
      </div>
      <SaveBar busy={busy} msg={msg} onSave={() => save('hero_video', JSON.parse(JSON.stringify(h)), setMsg, setBusy, 'Vídeo salvo! O site e o sistema já usam a nova configuração.')} />
    </Card>
  )
}

/** Notificações no celular: ativar o aparelho do Jorge, testar e enviar aviso aos alunos. */
export function NotificacoesForm() {
  const { state, enable } = usePush()
  const [st, setSt] = useState<{ configured: boolean; devices?: number } | null>(null)
  const [keys, setKeys] = useState<{ publicKey: string; privateKey: string } | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [msg, setMsg] = useState<Msg>(null)
  const [busy, setBusy] = useState(false)
  const [askAll, setAskAll] = useState(false)
  const supabase = useSupabase()
  const [mode, setMode] = useState<'all' | 'selected'>('all')
  const [students, setStudents] = useState<{ id: string; full_name: string | null; profile_id: string | null }[]>([])
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [q, setQ] = useState('')
  useEffect(() => { supabase.from('students').select('id, full_name, profile_id').order('full_name').then(({ data }) => setStudents((data ?? []) as typeof students)) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const shown = students.filter((s) => (s.full_name ?? '').toLowerCase().includes(q.trim().toLowerCase()))
  const toggleSel = (id: string) => setSel((c) => { const n = new Set(c); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const msgRef = useRef<HTMLDivElement>(null)
  useEffect(() => { if (msg) msgRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }, [msg])
  const load = () => fetch('/api/push/status').then((r) => r.json()).then(setSt).catch(() => {})
  useEffect(() => { load() }, [state])

  async function gerar() {
    setBusy(true); setMsg(null)
    const r = await fetch('/api/push/chaves', { method: 'POST' })
    const j = await r.json(); setBusy(false)
    if (!r.ok) return setMsg({ t: 'erro', s: j.error ?? 'Não foi possível gerar.' })
    setKeys(j)
  }
  async function enviar(audience: 'me' | 'all' | 'selected') {
    if (!title.trim() || !body.trim()) return setMsg({ t: 'erro', s: 'Escreva o título e a mensagem.' })
    setAskAll(false); setBusy(true); setMsg(null)
    const r = await fetch('/api/push/enviar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ audience, title, body, studentIds: audience === 'selected' ? [...sel] : undefined }) })
    const j = await r.json().catch(() => ({})); setBusy(false)
    setMsg(r.ok ? { t: 'ok', s: j.devices ? `Enviado para ${j.sent} de ${j.devices} aparelho(s) com notificações ativas.` : 'Ninguém ativou as notificações ainda.' } : { t: 'erro', s: j.error ?? 'Falha no envio. Tente de novo.' })
  }
  const copy = (t: string) => navigator.clipboard?.writeText(t)
  const Box = ({ label, value }: { label: string; value: string }) => (
    <div className="mb-3"><p className="text-xs text-[var(--gray-text)] mb-1">{label}</p>
      <div className="flex gap-2"><input readOnly value={value} className={inputCls + ' font-mono text-xs'} onFocus={(e) => e.currentTarget.select()} /><button type="button" onClick={() => copy(value)} className="px-3 rounded-lg border border-[var(--gray-dark)] hover:border-[var(--gold)]"><Copy className="w-4 h-4" /></button></div></div>
  )
  return (
    <Card>
      <h2 className="text-lg font-semibold mb-2 flex items-center gap-2"><Bell className="w-5 h-5 text-[var(--gold)]" /> Avisos para os alunos</h2>
      <p className="text-sm text-[var(--gray-text)] mb-4">Avisos que chegam no celular do aluno, mesmo com o app fechado. Alunos podem instalar o CONQUER FIT na tela inicial pelo próprio portal.</p>
      {st && !st.configured && (
        <div className="p-4 rounded-lg border border-[var(--gray-dark)] bg-[var(--graphite)] mb-4">
          <p className="text-sm font-medium mb-1">Ativação (uma vez só)</p>
          <ol className="text-xs text-[var(--gray-text)] list-decimal ml-4 space-y-1 mb-3">
            <li>Clique em <b className="text-[var(--white)]">Gerar chaves</b> e copie os dois valores abaixo.</li>
            <li>No Vercel: Settings → Environment Variables. Crie <b className="text-[var(--white)]">VAPID_PUBLIC_KEY</b> e <b className="text-[var(--white)]">VAPID_PRIVATE_KEY</b> com esses valores.</li>
            <li>Faça um Redeploy. Depois volte aqui.</li>
          </ol>
          {!keys ? <button type="button" disabled={busy} onClick={gerar} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--gold)] text-black text-xs font-semibold uppercase tracking-wider disabled:opacity-50"><KeyRound className="w-4 h-4" /> Gerar chaves</button> : (
            <div><Box label="VAPID_PUBLIC_KEY" value={keys.publicKey} /><Box label="VAPID_PRIVATE_KEY (secreta: não envie a ninguém)" value={keys.privateKey} /></div>
          )}
        </div>
      )}
      {st?.configured && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap p-3 rounded-lg border border-[var(--gray-dark)] bg-[var(--graphite)]">
            <p className="text-sm">{st.devices ?? 0} aparelho(s) com notificações ativas.</p>
            {state === 'off' && <button type="button" onClick={enable} className="px-4 py-2 rounded-full border border-[var(--gold)] text-[var(--gold)] text-xs font-semibold uppercase tracking-wider">Ativar neste aparelho</button>}
            {state === 'on' && <span className="text-xs text-[var(--gold)]">Ativas neste aparelho</span>}
            {state === 'denied' && <span className="text-xs text-red-400">Bloqueadas no navegador</span>}
          </div>
          <Field label="Título"><input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Ex.: Treino de hoje" className={inputCls} /></Field>
          <Field label="Mensagem"><textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={240} rows={3} placeholder="Ex.: Bora treinar! Seu treino já está liberado." className={inputCls} /></Field>
          <div>
            <p className="text-xs text-[var(--gray-text)] mb-2">Para quem enviar</p>
            <div className="flex gap-2 flex-wrap mb-3">
              {([['all', 'Todos os alunos'], ['selected', 'Escolher alunos']] as const).map(([k, l]) => (
                <button key={k} type="button" onClick={() => { setMode(k); setAskAll(false) }} className={`px-4 py-2 rounded-full border text-xs font-semibold uppercase tracking-wider ${mode === k ? 'border-[var(--gold)] text-[var(--gold)]' : 'border-[var(--gray-dark)] text-[var(--gray-text)]'}`}>{l}</button>
              ))}
            </div>
            {mode === 'selected' && (
              <div className="rounded-lg border border-[var(--gray-dark)] bg-[var(--graphite)] p-3">
                <div className="flex gap-2 items-center mb-2">
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar aluno" className={inputCls} />
                  <button type="button" onClick={() => setSel(sel.size === shown.length && shown.length > 0 ? new Set() : new Set(shown.map((s) => s.id)))} className="whitespace-nowrap text-xs text-[var(--gold)] underline">{sel.size === shown.length && shown.length > 0 ? 'Desmarcar' : 'Marcar todos'}</button>
                </div>
                <div className="max-h-56 overflow-y-auto space-y-1">
                  {shown.length === 0 && <p className="text-xs text-[var(--gray-text)] py-2">Nenhum aluno encontrado.</p>}
                  {shown.map((s) => (
                    <label key={s.id} className="flex items-center gap-3 py-1.5 px-2 rounded hover:bg-[var(--gray-dark)] cursor-pointer text-sm">
                      <input type="checkbox" checked={sel.has(s.id)} onChange={() => toggleSel(s.id)} className="accent-[var(--gold)] w-4 h-4" />
                      <span className="flex-1 min-w-0 truncate">{s.full_name ?? 'Sem nome'}</span>
                      {!s.profile_id && <span className="text-[10px] text-[var(--gray-text)]">sem acesso ao app</span>}
                    </label>
                  ))}
                </div>
                <p className="text-xs text-[var(--gray-text)] mt-2">{sel.size} aluno(s) escolhido(s)</p>
              </div>
            )}
          </div>
          <div className="flex gap-3 flex-wrap">
            <button type="button" disabled={busy} onClick={() => enviar('me')} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[var(--gray-dark)] text-xs font-semibold uppercase tracking-wider hover:border-[var(--gold)] disabled:opacity-50"><Send className="w-4 h-4" /> Enviar teste para mim</button>
            {!askAll ? (
              <button type="button" disabled={busy} onClick={() => { if (!title.trim() || !body.trim()) return setMsg({ t: 'erro', s: 'Escreva o título e a mensagem.' }); if (mode === 'selected' && sel.size === 0) return setMsg({ t: 'erro', s: 'Marque pelo menos um aluno.' }); setMsg(null); setAskAll(true) }} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--gold)] text-black text-xs font-semibold uppercase tracking-wider disabled:opacity-50"><Send className="w-4 h-4" /> {mode === 'all' ? 'Enviar para todos os alunos' : `Enviar para ${sel.size} aluno(s)`}</button>
            ) : (
              <div className="w-full p-3 rounded-lg border border-[var(--gold)] bg-[var(--graphite)]">
                <p className="text-sm mb-3">{mode === 'all' ? 'Enviar este aviso para todos os aparelhos com notificações ativas?' : `Enviar este aviso para ${sel.size} aluno(s) escolhido(s)?`}</p>
                <div className="flex gap-3 flex-wrap">
                  <button type="button" disabled={busy} onClick={() => enviar(mode === 'all' ? 'all' : 'selected')} className="px-5 py-2.5 rounded-full bg-[var(--gold)] text-black text-xs font-semibold uppercase tracking-wider disabled:opacity-50">Sim, enviar agora</button>
                  <button type="button" onClick={() => setAskAll(false)} className="px-5 py-2.5 rounded-full border border-[var(--gray-dark)] text-xs font-semibold uppercase tracking-wider">Cancelar</button>
                </div>
              </div>
            )}
          </div>
          <p className="text-xs text-[var(--gray-text)]">Cada aviso enviado fica salvo e o aluno lê em <a href="/avisos" className="text-[var(--gold)] underline">Avisos</a>. Ao tocar na notificação, essa tela abre.</p>
          <div ref={msgRef}>{msg && <Notice type={msg.t}>{msg.s}</Notice>}</div>
        </div>
      )}
      {!st?.configured && msg && <div className="mt-4"><Notice type={msg.t}>{msg.s}</Notice></div>}
    </Card>
  )
}
