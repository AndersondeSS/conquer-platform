import { BookOpen, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

const mockArticles = [
  { title: 'Periodização do Treinamento', category: 'Treino', author: 'Jorge Hudson', date: '20/12/2026', views: 45 },
  { title: 'Dieta para Hipertrofia', category: 'Nutrição', author: 'Jorge Hudson', date: '18/12/2026', views: 72 },
  { title: 'Suplementação Básica', category: 'Nutrição', author: 'Jorge Hudson', date: '15/12/2026', views: 38 },
  { title: 'Avaliação de Bioimpedância — Como Interpretar', category: 'Avaliação', author: 'Jorge Hudson', date: '10/12/2026', views: 56 },
  { title: 'Aquecimento e Mobilidade', category: 'Treino', author: 'Jorge Hudson', date: '05/12/2026', views: 29 },
]

const categories = ['Todos', 'Treino', 'Nutrição', 'Avaliação', 'Saúde', 'Motivação']

export default function WikiPage() {
  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3">
            <BookOpen className="w-6 h-6 text-[var(--gold)]" />
            CONQUER Wiki
          </h1>
          <p className="text-sm text-[var(--gray-text)] mt-1">Base de conhecimento</p>
        </div>
        <Button className="rounded-lg gap-2">
          <Plus className="w-4 h-4" />
          Novo Artigo
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {categories.map((c, i) => (
          <button key={c} className={`px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
            i === 0 ? 'bg-[var(--gold)] text-black' : 'bg-[var(--graphite)] text-[var(--gray-text)] border border-[var(--gray-dark)] hover:border-[var(--gold)]/30 hover:text-white'
          }`}>{c}</button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {mockArticles.map((a, i) => (
          <Card key={i} hover className="cursor-pointer">
            <span className="text-xs px-2 py-0.5 bg-[var(--gold)]/10 text-[var(--gold)] rounded mb-3 inline-block">{a.category}</span>
            <h3 className="font-semibold text-sm mb-2">{a.title}</h3>
            <div className="flex items-center justify-between text-xs text-[var(--gray-text)]">
              <span>{a.author} · {a.date}</span>
              <span>{a.views} visualizações</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
