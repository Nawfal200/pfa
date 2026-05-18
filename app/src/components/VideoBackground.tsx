import { useState, useEffect, useRef } from 'react';
import { getVideos } from '../lib/database';
import './VideoBackground.css';

const VideoBackground = () => {
  const [videos, setVideos] = useState<string[]>([]);
  const [defaultVideos] = useState([
    '/videos/vid2.mp4',
    '/videos/vid3.mp4',
    '/videos/vid4.mp4',
    '/videos/vid5.mp4',
  ]);

  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Charger les vidéos depuis Supabase
  useEffect(() => {
    const loadVideos = async () => {
      try {
        const videosData = await getVideos();
        if (videosData && videosData.length > 0) {
          // Utiliser les vidéos de Supabase
          const videoUrls = videosData.map(v => v.video_url);
          setVideos(videoUrls);
        } else {
          // Fallback vers les vidéos locales si aucune vidéo dans la BD
          setVideos(defaultVideos);
        }
      } catch (error) {
        console.warn('Erreur lors du chargement des vidéos depuis Supabase, utilisation des vidéos par défaut:', error);
        setVideos(defaultVideos);
      }
    };

    loadVideos();
  }, [defaultVideos]);

  useEffect(() => {
    // Ne rien faire si aucune vidéo n'est disponible
    if (videos.length === 0) return;
    const video = videoRef.current;
    if (!video) return;

    const handleVideoEnd = () => {
      setCurrentVideoIndex((prevIndex) => (prevIndex + 1) % videos.length);
    };

    const handleCanPlay = () => {
      video.play().catch((error) => {
        console.log('Erreur de lecture vidéo:', error);
      });
    };

    const handleError = () => {
      // Si une vidéo ne peut pas être chargée, passer à la suivante
      setTimeout(() => {
        setCurrentVideoIndex((prevIndex) => (prevIndex + 1) % videos.length);
      }, 1000);
    };

    video.addEventListener('ended', handleVideoEnd);
    video.addEventListener('canplay', handleCanPlay);
    video.addEventListener('error', handleError);

    // Forcer le chargement et la lecture
    video.load();
    video.play().catch(() => {
      // Gestion silencieuse des erreurs de lecture automatique
    });

    return () => {
      video.removeEventListener('ended', handleVideoEnd);
      video.removeEventListener('canplay', handleCanPlay);
      video.removeEventListener('error', handleError);
    };
  }, [currentVideoIndex, videos.length]);

  // Ne rien afficher si aucune vidéo
  if (videos.length === 0) {
    return null;
  }

  return (
    <div className="video-background-container">
      <video
        ref={videoRef}
        key={currentVideoIndex}
        className="background-video"
        autoPlay
        muted
        loop={false}
        playsInline
      >
        <source src={videos[currentVideoIndex]} type="video/mp4" />
        Votre navigateur ne supporte pas la lecture de vidéos.
      </video>
      <div className="video-overlay"></div>
    </div>
  );
};

export default VideoBackground;

