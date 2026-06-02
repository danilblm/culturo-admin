import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

interface TopCategoriesBarChartProps {
  data: { name: string; quizzes: number; gamesPlayed: number }[]
}

/** Lazy-loaded top-categories bar chart (isolates the recharts bundle). */
export default function TopCategoriesBarChart({ data }: TopCategoriesBarChartProps) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E0D4BC" />
        <XAxis dataKey="name" tick={{ fill: '#5C6B62', fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: '#7A8678', fontSize: 12 }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={{ background: '#FAF7F0', border: '1px solid #E0D4BC', borderRadius: 12 }} cursor={{ fill: '#F5F0E6' }} />
        <Bar dataKey="quizzes" name="Quiz" fill="#2D5D4F" radius={[6, 6, 0, 0]} />
        <Bar dataKey="gamesPlayed" name="Parties" fill="#D4A24C" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
