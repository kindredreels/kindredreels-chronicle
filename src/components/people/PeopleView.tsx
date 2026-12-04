import { useMemo, useState } from 'react'
import Card from '../shared/Card'
import rawData from '../../../data/people.json'

interface Film {
  what: string
  from: string | null
  category: string
  language: string
  about: string[]
  month: string
}

interface PeopleData {
  asOf: string
  projects: number
  people: number
  peopleByCountry: { code: string; people: number }[]
  peopleUnknownCountry: number
  films: Film[]
}

const data = rawData as PeopleData
const regionNames = new Intl.DisplayNames(['en'], { type: 'region' })

function countryName(code: string | null): string {
  if (!code) return 'Unknown'
  return regionNames.of(code) ?? code
}

function flag(code: string | null): string {
  if (!code) return '🌍'
  return String.fromCodePoint(...[...code.toUpperCase()].map(c => 0x1f1e6 + c.charCodeAt(0) - 65))
}

function countBy<T>(items: T[], key: (item: T) => string | string[]): { label: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const item of items) {
    const keys = key(item)
    for (const k of Array.isArray(keys) ? keys : [keys]) counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
}

interface BarListProps {
  rows: { key: string; label: string; count: number }[]
  color: string
  selected: string | null
  onSelect: (key: string | null) => void
}

function BarList({ rows, color, selected, onSelect }: BarListProps) {
  const max = Math.max(...rows.map(r => r.count), 1)
  return (
    <ul className="space-y-1">
      {rows.map(row => {
        const active = selected === row.key
        return (
          <li key={row.key}>
            <button
              onClick={() => onSelect(active ? null : row.key)}
              aria-pressed={active}
              className={`w-full text-left rounded px-2 py-1 transition-colors ${
                active ? 'bg-gray-700' : 'hover:bg-gray-700/50'
              }`}
            >
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className={active ? 'text-white font-medium' : 'text-gray-200'}>{row.label}</span>
                <span className="text-gray-400 tabular-nums">{row.count}</span>
              </div>
              <div className="mt-1 h-1.5 rounded bg-gray-700/60">
                <div className={`h-1.5 rounded ${color}`} style={{ width: `${(row.count / max) * 100}%` }} />
              </div>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export default function PeopleView() {
  const [country, setCountry] = useState<string | null>(null)
  const [category, setCategory] = useState<string | null>(null)

  const categories = useMemo(() => countBy(data.films, f => f.category), [])
  const languages = useMemo(() => countBy(data.films, f => f.language), [])
  const destinations = useMemo(() => countBy(data.films, f => f.about), [])

  const shown = useMemo(
    () =>
      data.films
        .filter(f => (!country || f.from === country) && (!category || f.category === category))
        .slice()
        .reverse(),
    [country, category],
  )

  const asOf = new Date(data.asOf + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  const heroStats = [
    { label: 'Projects with a finished film', value: data.projects, color: 'text-blue-400' },
    { label: 'People who made them', value: data.people, color: 'text-emerald-400' },
    { label: 'Countries they live in', value: data.peopleByCountry.length, color: 'text-amber-400' },
    { label: 'Countries the films are about', value: destinations.length, color: 'text-violet-400' },
    { label: 'Languages they wrote in', value: languages.length, color: 'text-rose-400' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">What people made</h2>
        <p className="text-gray-400 text-sm mt-1 max-w-3xl">
          Every project here was made by someone we have never met, who found Kindred Scenes on their own and
          finished a film, a preview or a Short. Names, titles and photos are left out to keep their films private.
          A snapshot from {asOf}.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {heroStats.map(stat => (
          <Card key={stat.label}>
            <div className={`text-2xl sm:text-3xl font-bold ${stat.color}`}>{stat.value}</div>
            <div className="text-gray-400 text-sm mt-1">{stat.label}</div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <Card>
          <h3 className="font-semibold mb-1">Where people are from</h3>
          <p className="text-gray-500 text-xs mb-3">
            People by country. {data.peopleUnknownCountry} more signed up before we could tell.
          </p>
          <BarList
            rows={data.peopleByCountry.map(c => ({
              key: c.code,
              label: `${flag(c.code)}  ${countryName(c.code)}`,
              count: c.people,
            }))}
            color="bg-emerald-500"
            selected={country}
            onSelect={setCountry}
          />
        </Card>

        <div className="space-y-4 sm:space-y-6">
          <Card>
            <h3 className="font-semibold mb-1">What the films are about</h3>
            <p className="text-gray-500 text-xs mb-3">Projects by kind.</p>
            <BarList
              rows={categories.map(c => ({ key: c.label, label: c.label, count: c.count }))}
              color="bg-blue-500"
              selected={category}
              onSelect={setCategory}
            />
          </Card>

          <Card>
            <h3 className="font-semibold mb-3">Where the trips went</h3>
            <div className="flex flex-wrap gap-2">
              {destinations.map(d => (
                <span key={d.label} className="rounded-full bg-gray-700 px-3 py-1 text-sm text-gray-200">
                  {d.label}
                  {d.count > 1 && <span className="text-gray-400"> × {d.count}</span>}
                </span>
              ))}
            </div>
          </Card>

          <Card>
            <h3 className="font-semibold mb-3">Languages people wrote in</h3>
            <div className="flex flex-wrap gap-2">
              {languages.map(l => (
                <span key={l.label} className="rounded-full bg-gray-700 px-3 py-1 text-sm text-gray-200">
                  {l.label} <span className="text-gray-400">{l.count}</span>
                </span>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <h3 className="font-semibold">
            {shown.length === data.films.length ? `All ${shown.length} projects` : `${shown.length} of ${data.films.length} projects`}
          </h3>
          {country && (
            <button onClick={() => setCountry(null)} className="rounded-full bg-emerald-500/20 text-emerald-300 px-3 py-1 text-xs">
              {flag(country)} {countryName(country)} ✕
            </button>
          )}
          {category && (
            <button onClick={() => setCategory(null)} className="rounded-full bg-blue-500/20 text-blue-300 px-3 py-1 text-xs">
              {category} ✕
            </button>
          )}
        </div>
        {shown.length === 0 ? (
          <p className="text-gray-400 text-sm">Nothing matches both filters.</p>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {shown.map((film, i) => (
              <li key={i} className="bg-gray-800 rounded-lg border border-gray-700 p-4">
                <div className="text-white font-medium leading-snug">{film.what}</div>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-400">
                  <span>
                    {flag(film.from)} {film.from ? `from ${countryName(film.from)}` : 'country unknown'}
                  </span>
                  <span className="rounded-full bg-gray-700 px-2 py-0.5 text-xs text-gray-300">{film.category}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
