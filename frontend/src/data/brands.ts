import bajajLogo from '../assets/bajaj.png'
import mahindraLogo from '../assets/mahindra.png'
import piaggioLogo from '../assets/piaggio1.png'
import tvsLogo from '../assets/tvs.png'
import boschLogo from '../assets/BOSCH.png'
import enduranceLogo from '../assets/Endurance.png'
import greavesLogo from '../assets/Greaves.png'
import lumaxLogo from '../assets/Lumax Automotive Parts.png'
import motovinLogo from '../assets/MotoVin.png'
import nrbBearingsLogo from '../assets/NRB Bearings.png'
import pavnaLogo from '../assets/Pavna.png'
import urLogo from '../assets/UR.png'
import urjaMagnetoCoilsLogo from '../assets/Urja Magneto Coils.png'
import varrocLogo from '../assets/Varroc.png'
import viraLogo from '../assets/Vira.png'
import zodixLogo from '../assets/Zodix.png'

export type FeaturedBrand = {
  id: string
  name: string
  featured?: boolean
  description: string
  logoUrl: string
}

export type BrandListing = Omit<FeaturedBrand, 'featured'> & {
  featured?: boolean
}

export const brands: FeaturedBrand[] = [
  {
    id: 'piaggio',
    name: 'Piaggio',
    featured: true,
    description: 'Explore spare-parts listings for Piaggio three-wheelers.',
    logoUrl: piaggioLogo,
  },
  {
    id: 'bajaj',
    name: 'Bajaj',
    description: 'Explore spare-parts listings for Bajaj three-wheelers.',
    logoUrl: bajajLogo,
  },
  {
    id: 'tvs',
    name: 'TVS',
    description: 'Explore spare-parts listings for TVS three-wheelers.',
    logoUrl: tvsLogo,
  },
  {
    id: 'mahindra',
    name: 'Mahindra',
    description: 'Explore spare-parts listings for Mahindra three-wheelers.',
    logoUrl: mahindraLogo,
  },
]

export const featuredBrands = brands.map((brand) =>
  brand.id === 'bajaj' ? { ...brand, name: 'BAJAJ' } : brand,
)

export const otherBrands = [
  { id: 'bosch', name: 'BOSCH', description: 'A recognized name across automotive electrical and engineering components.', logoUrl: boschLogo },
  { id: 'varroc', name: 'Varroc', description: 'Known for automotive components supporting a range of vehicle systems.', logoUrl: varrocLogo },
  { id: 'ur', name: 'UR', description: 'An additional brand represented in our wider spare-parts selection.', logoUrl: urLogo },
  { id: 'endurance', name: 'Endurance', description: 'Automotive components for customers looking across multiple parts categories.', logoUrl: enduranceLogo },
  { id: 'nrb-bearings', name: 'NRB Bearings', description: 'A specialist name in bearing products for automotive applications.', logoUrl: nrbBearingsLogo },
  { id: 'motovin', name: 'MotoVin', description: 'A further option in our range of three-wheeler parts brands.', logoUrl: motovinLogo },
  { id: 'greaves', name: 'Greaves', description: 'A familiar automotive and engine-related brand in the wider catalogue.', logoUrl: greavesLogo },
  { id: 'vira', name: 'Vira', description: 'One of the additional brands featured in our parts directory.', logoUrl: viraLogo },
  { id: 'pavna', name: 'Pavna', description: 'Automotive components across product needs for three-wheeler customers.', logoUrl: pavnaLogo },
  { id: 'urja-magneto-coils', name: 'Urja Magneto Coils', description: 'A brand focused on magneto coils and electrical parts.', logoUrl: urjaMagnetoCoilsLogo },
  { id: 'lumax-automotive-parts', name: 'Lumax Automotive Parts', description: 'A broad automotive parts brand represented in our extended selection.', logoUrl: lumaxLogo },
  { id: 'zodix', name: 'Zodix', description: 'Another brand included in our growing spare-parts range.', logoUrl: zodixLogo },
]

export const allBrands: BrandListing[] = [...brands, ...otherBrands]