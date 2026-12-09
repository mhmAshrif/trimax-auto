export type HomepageStat = {
  id: string
  target: number
  suffix?: string
  useGrouping?: boolean
  label: string
}

export const homepageStats: HomepageStat[] = [
  { id: 'parts', target: 2500, suffix: '+', useGrouping: true, label: 'Parts Available' },
  { id: 'team', target: 20, suffix: '+', label: 'Team Members' },
  { id: 'brands', target: 4, suffix: '+', label: 'Main Brands' },
  { id: 'established', target: 2026, label: 'Established' },
]

export const homepageStatsDisclaimer = ''
