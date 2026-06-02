import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface ContinentPieChartProps {
  data: { name: string; value: number }[]
  colors: string[]
}

/** Lazy-loaded continent distribution pie chart (isolates the recharts bundle). */
export default function ContinentPieChart({ data, colors }: ContinentPieChartProps) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={50}
          outerRadius={95}
          paddingAngle={2}
          dataKey="value"
        >
          {data.map((_, i) => (
            <Cell key={i} fill={colors[i % colors.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{ background: '#FAF7F0', border: '1px solid #E0D4BC', borderRadius: 12, color: '#1A2E26', fontFamily: 'Inter' }}
          formatter={(value, name) => [`${value} pays`, String(name)]}
        />
        <Legend
          verticalAlign="bottom"
          height={36}
          wrapperStyle={{ fontSize: 11, color: '#5C6B62' }}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}
