import mohamedRimasImage from '../assets/MR.MOHAMED RIMAS.jpeg'
import mohamedRishanImage from '../assets/MR. MOHAMED RISHAN.jpeg'

export type DirectorProfile = {
  id: string
  name: string
  position: string
  heading: string
  description: string
  imageAlt: string
  imagePlaceholderLabel: string
  imageUrl?: string
}

export const leadershipProfiles: DirectorProfile[] = [
  {
    id: 'mohamed-rimas',
    name: 'MR.MOHAMED RIMAS',
    position: 'Founder / Director – Finance & Strategic Management',
    heading: 'Finance & Strategic Management',
    description: 'A finance professional holding a BSc in Applied Accounting and Finance, MBA in Finance from the United Kingdom, partial qualification in Chartered Accountancy (CA), and membership of the Association of Accounting Technicians (MAAT). He leads the company’s financial strategy, business development and international sourcing initiatives, with a strong focus on establishing reliable supplier partnerships internationally, competitive wholesale pricing, effective cost management and sustainable business growth. He is committed to strengthening Trimax Auto Parts’ position as a trusted wholesale distributor of Piaggio, Bajaj, TVS and Mahindra three-wheeler spare parts across Sri Lanka.',
    imageAlt: 'Founder and Director MR.MOHAMED RIMAS.',
    imagePlaceholderLabel: 'Director portrait unavailable',
    imageUrl: mohamedRimasImage,
  },
  {
    id: 'mohamed-rishan',
    name: 'MR. MOHAMED RISHAN',
    position: 'Founder / Director – Business Operations & Distribution',
    heading: 'Business Operations & Distribution',
    description: 'Responsible for overseeing the overall business operations of Trimax Auto Parts, with a strong focus on wholesale distribution, inventory management, product sourcing coordination and customer relationship management. He plays a key role in ensuring the availability of essential spare parts for Piaggio, Bajaj, TVS and Mahindra three-wheelers, maintaining efficient stock levels, coordinating timely deliveries and strengthening the company’s islandwide distribution network. He is dedicated to building long-term business relationships with spare parts dealers, retailers, workshops and wholesale customers while ensuring reliable service, product availability and customer satisfaction throughout Sri Lanka.',
    imageAlt: 'Founder and Director MR. MOHAMED RISHAN.',
    imagePlaceholderLabel: 'Director portrait unavailable',
    imageUrl: mohamedRishanImage,
  },
]