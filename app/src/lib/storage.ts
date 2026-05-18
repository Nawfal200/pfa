import { supabase } from './supabase';

/**
 * Upload une image vers Supabase Storage
 */
export const uploadImage = async (file: File, folder: string = 'products'): Promise<string> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
  const filePath = `${folder}/${fileName}`;

  const { error } = await supabase.storage
    .from('images')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    throw new Error(`Erreur lors de l'upload: ${error.message}`);
  }

  // Récupérer l'URL publique
  const { data: { publicUrl } } = supabase.storage
    .from('images')
    .getPublicUrl(filePath);

  return publicUrl;
};

/**
 * Upload une vidéo vers Supabase Storage
 */
export const uploadVideo = async (file: File, folder: string = 'videos'): Promise<string> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
  const filePath = `${folder}/${fileName}`;

  const { error } = await supabase.storage
    .from('videos')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    throw new Error(`Erreur lors de l'upload vidéo: ${error.message}`);
  }

  // Récupérer l'URL publique
  const { data: { publicUrl } } = supabase.storage
    .from('videos')
    .getPublicUrl(filePath);

  return publicUrl;
};

/**
 * Récupère toutes les images d'un dossier
 */
export const getFolderImages = async (folder: string): Promise<string[]> => {
  const { data, error } = await supabase.storage
    .from('images')
    .list(folder, {
      limit: 100,
      offset: 0,
      sortBy: { column: 'name', order: 'asc' },
    });

  if (error) {
    console.error(`Erreur lors de la récupération des images du dossier ${folder}:`, error.message);
    return [];
  }

  return data.map(file => {
    const { data: { publicUrl } } = supabase.storage
      .from('images')
      .getPublicUrl(`${folder}/${file.name}`);
    return publicUrl;
  });
};

/**
 * Supprime un fichier de Supabase Storage
 */
export const deleteFile = async (filePath: string, bucket: string = 'images'): Promise<void> => {
  const { error } = await supabase.storage
    .from(bucket)
    .remove([filePath]);

  if (error) {
    throw new Error(`Erreur lors de la suppression: ${error.message}`);
  }
};
