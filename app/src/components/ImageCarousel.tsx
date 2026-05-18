import { useState, useEffect } from 'react';
import { getProducts } from '../lib/database';
import './ImageCarousel.css';

const ImageCarousel = () => {
  const [images, setImages] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  // Charger dynamiquement les images depuis les produits Supabase
  useEffect(() => {
    const loadImages = async () => {
      try {
        const products = await getProducts();
        
        if (products && products.length > 0) {
          // Extraire les URLs d'images des produits disponibles
          const productImages = products
            .filter(product => product.available && product.image_url)
            .map(product => product.image_url);
          
          if (productImages.length > 0) {
            setImages(productImages);
            console.log(`${productImages.length} image(s) chargée(s) depuis les produits Supabase`);
          } else {
            console.warn('Aucun produit disponible avec des images');
            setImages([]);
          }
        } else {
          console.warn('Aucun produit trouvé dans la base de données');
          setImages([]);
        }
      } catch (error) {
        console.error('Erreur lors du chargement des images depuis Supabase:', error);
        setImages([]);
      } finally {
        setLoading(false);
      }
    };

    loadImages();
  }, []);

  useEffect(() => {
    if (images.length === 0) return;

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % images.length);
    }, 4000); // Change d'image toutes les 4 secondes

    return () => clearInterval(interval);
  }, [images.length]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
  };

  const goToPrevious = () => {
    setCurrentIndex((prevIndex) => (prevIndex - 1 + images.length) % images.length);
  };

  const goToNext = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % images.length);
  };

  if (loading) {
    return (
      <div className="carousel-container">
        <div className="carousel-slide-container">
          <p style={{ color: 'var(--color-primary)', fontSize: '1.2rem' }}>Chargement des images...</p>
        </div>
      </div>
    );
  }

  if (images.length === 0) {
    return (
      <div className="carousel-container">
        <div className="carousel-slide-container">
          <p style={{ color: 'var(--color-primary-light)', fontSize: '1.1rem', textAlign: 'center', padding: '0 20px' }}>
            Aucune image disponible. Ajoutez des produits dans la section Admin.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="carousel-container">
      <div className="carousel-wrapper">
        <button className="carousel-button carousel-button-prev" onClick={goToPrevious}>
          ‹
        </button>
        <div className="carousel-slide-container">
          {images.map((image, index) => (
            <div
              key={index}
              className={`carousel-slide ${index === currentIndex ? 'active' : ''}`}
            >
              <img
                src={image}
                alt={`Pâtisserie ${index + 1}`}
                className="carousel-image"
                loading="lazy"
                onError={(e) => {
                  // Si une image ne charge pas, la masquer
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  console.warn(`Impossible de charger l'image: ${image}`);
                }}
              />
            </div>
          ))}
        </div>
        <button className="carousel-button carousel-button-next" onClick={goToNext}>
          ›
        </button>
      </div>
      <div className="carousel-indicators">
        {images.map((_, index) => (
          <button
            key={index}
            className={`carousel-indicator ${index === currentIndex ? 'active' : ''}`}
            onClick={() => goToSlide(index)}
            aria-label={`Aller à l'image ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
};

export default ImageCarousel;
