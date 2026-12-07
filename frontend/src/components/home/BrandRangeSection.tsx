import allBrandsImage from '../../assets/all-brands-wide.png'

function BrandRangeSection() {
  return (
    <section className="brand-range-section" aria-label="Trimax Auto Parts brands and spare-parts range">
      <img
        className="all-brands-wide-image"
        src={allBrandsImage}
        alt="Trimax Auto Parts brands and spare-parts range"
        loading="lazy"
      />
    </section>
  )
}

export default BrandRangeSection
