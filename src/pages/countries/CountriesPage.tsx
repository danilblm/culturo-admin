import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Globe, Upload, Layers } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { PageLoader } from '@/components/ui/Spinner'
import EmptyState from '@/components/ui/EmptyState'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import { countryService } from '@/services/countryService'
import { logActivity } from '@/store/activityStore'
import { capitalizeWords } from '@/utils/format'
import type { Country } from '@/types'

const countrySchema = z.object({
  name: z.string().min(1, 'Nom requis'),
  continentId: z.string().min(1, 'Continent requis'),
})
const continentSchema = z.object({ name: z.string().min(1, 'Nom requis') })
type CountryForm = z.infer<typeof countrySchema>
type ContinentForm = z.infer<typeof continentSchema>

type ActiveTab = 'countries' | 'continents'

export default function CountriesPage() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<ActiveTab>('countries')
  const [isCountryFormOpen, setIsCountryFormOpen] = useState(false)
  const [isContinentFormOpen, setIsContinentFormOpen] = useState(false)
  const [editCountry, setEditCountry] = useState<Country | null>(null)
  const [flagFile, setFlagFile] = useState<File | null>(null)
  const [flagPreview, setFlagPreview] = useState<string | null>(null)

  const { data: countries, isLoading: countriesLoading } = useQuery({
    queryKey: ['countries'],
    queryFn: countryService.getAllCountries,
  })

  const { data: continents, isLoading: continentsLoading } = useQuery({
    queryKey: ['continents'],
    queryFn: countryService.getAllContinents,
  })

  const countryForm = useForm<CountryForm>({ resolver: zodResolver(countrySchema) })
  const continentForm = useForm<ContinentForm>({ resolver: zodResolver(continentSchema) })

  const createCountryMutation = useMutation({
    mutationFn: ({ fd }: { fd: globalThis.FormData; name: string }) => countryService.createCountry(fd),
    onSuccess: (_res, { name }) => {
      toast.success('Pays ajouté')
      logActivity({ type: 'country', action: 'create', title: 'Pays ajouté', desc: name, path: '/countries' })
      queryClient.invalidateQueries({ queryKey: ['countries'] })
      closeCountryForm()
    },
    onError: () => toast.error("Échec de l'ajout du pays"),
  })

  const updateCountryMutation = useMutation({
    mutationFn: ({ id, fd }: { id: string; fd: globalThis.FormData; name: string }) => countryService.updateCountry(id, fd),
    onSuccess: (_res, { name }) => {
      toast.success('Pays modifié')
      logActivity({ type: 'country', action: 'update', title: 'Pays modifié', desc: name, path: '/countries' })
      queryClient.invalidateQueries({ queryKey: ['countries'] })
      closeCountryForm()
    },
    onError: () => toast.error('Échec de la modification du pays'),
  })

  const createContinentMutation = useMutation({
    mutationFn: (data: ContinentForm) => countryService.createContinent(data),
    onSuccess: (_res, data) => {
      toast.success('Continent ajouté')
      logActivity({ type: 'continent', action: 'create', title: 'Continent ajouté', desc: data.name, path: '/countries' })
      queryClient.invalidateQueries({ queryKey: ['continents'] })
      setIsContinentFormOpen(false)
      continentForm.reset()
    },
    onError: () => toast.error("Échec de l'ajout du continent"),
  })

  const openCreateCountry = () => {
    setEditCountry(null)
    countryForm.reset()
    setFlagFile(null)
    setFlagPreview(null)
    setIsCountryFormOpen(true)
  }

  const openEditCountry = (country: Country) => {
    setEditCountry(country)
    countryForm.reset({
      name: country.name,
      continentId: country.continentId ?? country.continent?.id ?? '',
    })
    setFlagPreview(country.flagIcon || null)
    setFlagFile(null)
    setIsCountryFormOpen(true)
  }

  const closeCountryForm = () => {
    setIsCountryFormOpen(false)
    setEditCountry(null)
    countryForm.reset()
    setFlagFile(null)
    setFlagPreview(null)
  }

  const onCountrySubmit = (data: CountryForm) => {
    const fd = new globalThis.FormData()
    fd.append('name', data.name)
    fd.append('continentId', data.continentId)
    if (flagFile) fd.append('flagIcon', flagFile)
    if (editCountry) updateCountryMutation.mutate({ id: editCountry.id, fd, name: data.name })
    else createCountryMutation.mutate({ fd, name: data.name })
  }

  const tabs: { key: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { key: 'countries', label: 'Pays', icon: <Globe size={15} /> },
    { key: 'continents', label: 'Continents', icon: <Layers size={15} /> },
  ]

  return (
    <>
      {/* Tabs */}
      <div className="flex items-center gap-1 mb-4 p-1 bg-cream-200 border border-cream-300 rounded-lg w-fit">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
              activeTab === tab.key
                ? 'bg-forest-600 text-cream-50 shadow-brand'
                : 'text-ink-500 hover:text-forest-700'
            }`}
          >
            {tab.icon}{tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'countries' ? (
        <>
          <div className="flex justify-end mb-4">
            <Button onClick={openCreateCountry}><Plus size={16} /> Ajouter un pays</Button>
          </div>
          <Card>
            {countriesLoading ? (
              <PageLoader />
            ) : !countries?.length ? (
              <EmptyState icon={<Globe size={28} />} title="Aucun pays trouvé" action={<Button onClick={openCreateCountry}><Plus size={16} />Ajouter un pays</Button>} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-cream-300 bg-cream-200/40">
                      <th className="text-left px-6 py-3 text-[10px] font-semibold text-ink-500 uppercase tracking-wider">Pays</th>
                      <th className="text-left px-6 py-3 text-[10px] font-semibold text-ink-500 uppercase tracking-wider hidden sm:table-cell">Continent</th>
                      <th className="text-right px-6 py-3 text-[10px] font-semibold text-ink-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-300">
                    {countries.map((country) => (
                      <tr key={country.id} className="hover:bg-cream-200/40 transition-colors">
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-3">
                            {country.flagIcon ? (
                              <img
                                src={country.flagIcon}
                                alt={country.name}
                                className="w-8 h-6 object-cover rounded border border-cream-300"
                                onError={(e) => {
                                  const img = e.currentTarget
                                  img.style.display = 'none'
                                  img.nextElementSibling?.classList.remove('hidden')
                                }}
                              />
                            ) : null}
                            <div className={`w-8 h-6 bg-forest-100 rounded flex items-center justify-center ${country.flagIcon ? 'hidden' : ''}`}>
                              <Globe size={12} className="text-forest-600" />
                            </div>
                            <span className="text-ink-900 font-medium">{capitalizeWords(country.name)}</span>
                          </div>
                        </td>
                        <td className="px-6 py-3.5 hidden sm:table-cell text-ink-500 text-xs">
                          {country.continent ? capitalizeWords(country.continent.name) : '—'}
                        </td>
                        <td className="px-6 py-3.5">
                          <div className="flex justify-end">
                            <Button size="sm" variant="ghost" onClick={() => openEditCountry(country)}><Pencil size={14} /></Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      ) : (
        <>
          <div className="flex justify-end mb-4">
            <Button onClick={() => setIsContinentFormOpen(true)}><Plus size={16} /> Ajouter un continent</Button>
          </div>
          <Card>
            {continentsLoading ? (
              <PageLoader />
            ) : !continents?.length ? (
              <EmptyState icon={<Layers size={28} />} title="Aucun continent trouvé" />
            ) : (
              <div className="divide-y divide-cream-300">
                {continents.map((continent) => (
                  <div key={continent.id} className="flex items-center justify-between px-6 py-4 hover:bg-cream-200/40 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-forest-100 flex items-center justify-center">
                        <Layers size={16} className="text-forest-700" />
                      </div>
                      <span className="text-ink-900 font-medium">{capitalizeWords(continent.name)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}

      {/* Country form modal */}
      <Modal isOpen={isCountryFormOpen} onClose={closeCountryForm} title={editCountry ? 'Modifier le pays' : 'Ajouter un pays'} size="sm">
        <form onSubmit={countryForm.handleSubmit(onCountrySubmit)} className="space-y-4">
          <Input label="Nom du pays" placeholder="ex. France" error={countryForm.formState.errors.name?.message} {...countryForm.register('name')} />
          <Select
            label="Continent *"
            placeholder="Choisir un continent"
            options={(continents ?? []).map(c => ({ value: c.id, label: capitalizeWords(c.name) }))}
            error={countryForm.formState.errors.continentId?.message}
            {...countryForm.register('continentId')}
          />
          <div>
            <p className="text-sm font-medium text-ink-700 mb-2">Drapeau (optionnel)</p>
            <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-cream-400 bg-cream-50 rounded-lg cursor-pointer hover:border-forest-400 hover:bg-cream-100 transition-colors">
              {flagPreview ? (
                <img src={flagPreview} alt="drapeau" className="h-14 object-contain" />
              ) : (
                <div className="flex flex-col items-center gap-1 text-ink-400">
                  <Upload size={20} />
                  <p className="text-xs">Importer une image de drapeau</p>
                </div>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={e => {
                const f = e.target.files?.[0]
                if (f) { setFlagFile(f); setFlagPreview(URL.createObjectURL(f)) }
              }} />
            </label>
          </div>
          <div className="flex gap-3 pt-1">
            <Button type="button" variant="secondary" className="flex-1" onClick={closeCountryForm}>Annuler</Button>
            <Button type="submit" className="flex-1" loading={createCountryMutation.isPending || updateCountryMutation.isPending}>
              {editCountry ? 'Mettre à jour' : 'Créer'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Continent form modal */}
      <Modal isOpen={isContinentFormOpen} onClose={() => setIsContinentFormOpen(false)} title="Ajouter un continent" size="sm">
        <form onSubmit={continentForm.handleSubmit(d => createContinentMutation.mutate(d))} className="space-y-4">
          <Input label="Nom du continent" placeholder="ex. Europe" error={continentForm.formState.errors.name?.message} {...continentForm.register('name')} />
          <div className="flex gap-3 pt-1">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setIsContinentFormOpen(false)}>Annuler</Button>
            <Button type="submit" className="flex-1" loading={createContinentMutation.isPending}>Créer</Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
