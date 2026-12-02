import './CarImage.css';

const BALENO_FALLBACK = 'https://images.unsplash.com/photo-1655015887321-5826a531e7ce?w=800&q=85';

function CarImage({ src, alt, className }) {
  if (src?.toLowerCase().endsWith('.jxl')) {
    return <picture className="car-photo">
      <source srcSet={src} type="image/jxl" />
      <img className={className} src={BALENO_FALLBACK} alt={alt} />
    </picture>;
  }

  return <img className={className} src={src} alt={alt} />;
}

export default CarImage;
