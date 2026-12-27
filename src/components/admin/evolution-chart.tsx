'use client'

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export type Point = { date: string; weight: number | null; body_fat_pct: number | null; lean_mass: number | null }

export function EvolutionChart({ data }: { data: Point[] }) {
  if (data.length < 2) return <p className="text-sm text-[var(--gray-text)] py-8 text-center">São necessárias pelo menos 2 avaliações para mostrar a evolução.</p>
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="#242424" />
          <XAxis dataKey="date" stroke="#B8B8B8" fontSize={12} />
          <YAxis stroke="#B8B8B8" fontSize={12} domain={['auto', 'auto']} />
          <Tooltip contentStyle={{ background: '#171717', border: '1px solid #242424', borderRadius: 8 }} />
          <Line type="monotone" dataKey="weight" name="Peso (kg)" stroke="#C6A45C" strokeWidth={2} dot connectNulls />
          <Line type="monotone" dataKey="body_fat_pct" name="% Gordura" stroke="#E0C78F" strokeWidth={2} strokeDasharray="4 3" dot connectNulls />
          <Line type="monotone" dataKey="lean_mass" name="Massa magra (kg)" stroke="#4ade80" strokeWidth={2} dot connectNulls />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
