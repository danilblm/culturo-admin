import api from '@/api/axios'
import type { Country, Continent } from '@/types'

export const countryService = {
  getAllCountries: async (): Promise<Country[]> => {
    const { data } = await api.get('/country')
    return data
  },

  createCountry: async (formData: FormData): Promise<Country> => {
    const { data } = await api.post('/country/create', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  },

  updateCountry: async (id: string, formData: FormData): Promise<Country> => {
    const { data } = await api.patch(`/country/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  },

  deleteCountry: async (id: string): Promise<void> => {
    await api.delete(`/country/${id}`)
  },

  getAllContinents: async (): Promise<Continent[]> => {
    const { data } = await api.get('/continent')
    return data
  },

  createContinent: async (payload: { name: string }): Promise<Continent> => {
    const { data } = await api.post('/continent/create', payload)
    return data
  },

  updateContinent: async (id: string, payload: { name: string }): Promise<Continent> => {
    const { data } = await api.patch(`/continent/${id}`, payload)
    return data
  },

  deleteContinent: async (id: string): Promise<void> => {
    await api.delete(`/continent/${id}`)
  },
}
