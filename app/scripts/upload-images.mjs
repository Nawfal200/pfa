/**
 * Script pour uploader toutes les images vers Supabase Storage
 * 
 * Usage: node scripts/upload-images.mjs
 */

import { createClient } from '@supabase/supabase-js';
import { readdir, readFile } from 'fs/promises';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { readFileSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Lire le fichier .env
let supabaseUrl = '';
let supabaseKey = '';

try {
  const envContent = readFileSync(join(__dirname, '..', '.env'), 'utf-8');
  const lines = envContent.split('\n');
  for (const line of lines) {
    if (line.startsWith('VITE_SUPABASE_URL=')) {
      supabaseUrl = line.split('=')[1].trim();
    }
    if (line.startsWith('VITE_SUPABASE_ANON_KEY=')) {
      supabaseKey = line.split('=')[1].trim();
    }
  }
} catch (error) {
  console.error('❌ Erreur lors de la lecture du fichier .env:', error.message);
  process.exit(1);
}

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Erreur: VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY doivent être définis dans .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function uploadImage(filePath, fileName) {
  try {
    console.log(`📤 Upload de ${fileName}...`);
    
    // Lire le fichier en mode binaire
    const fileContent = await readFile(filePath);
    
    // Déterminer le type MIME
    const ext = extname(fileName).toLowerCase();
    const mimeTypes = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp'
    };
    const contentType = mimeTypes[ext] || 'image/jpeg';
    
    // Utiliser le nom de fichier tel quel (sans sous-dossier)
    const { data, error } = await supabase.storage
      .from('images')
      .upload(fileName, fileContent, {
        cacheControl: '3600',
        upsert: true, // Remplacer si existe déjà
        contentType: contentType,
      });

    if (error) {
      console.error(`❌ Erreur lors de l'upload de ${fileName}:`, error.message);
      return false;
    }

    // Récupérer l'URL publique
    const { data: { publicUrl } } = supabase.storage
      .from('images')
      .getPublicUrl(fileName);

    console.log(`✅ ${fileName} uploadé avec succès`);
    console.log(`   URL: ${publicUrl}\n`);
    return { fileName, publicUrl };
  } catch (error) {
    console.error(`❌ Erreur lors de l'upload de ${fileName}:`, error.message);
    return false;
  }
}

async function main() {
  console.log('🚀 Début de l\'upload des images vers Supabase Storage...\n');
  console.log(`📡 Connexion à: ${supabaseUrl}\n`);

  const imagesDir = join(__dirname, '..', 'public', 'images');
  
  try {
    const files = await readdir(imagesDir);
    const imageFiles = files.filter(file => 
      /\.(jpg|jpeg|png|gif|webp)$/i.test(file)
    );

    if (imageFiles.length === 0) {
      console.log('⚠️  Aucune image trouvée dans public/images');
      return;
    }

    console.log(`📁 ${imageFiles.length} image(s) trouvée(s):\n`);

    const results = [];
    for (const file of imageFiles) {
      const filePath = join(imagesDir, file);
      const result = await uploadImage(filePath, file);
      if (result) {
        results.push(result);
      }
      // Petite pause entre les uploads
      await new Promise(resolve => setTimeout(resolve, 300));
    }

    console.log('\n📊 Résumé:');
    console.log(`✅ ${results.length} image(s) uploadée(s) avec succès`);
    console.log(`❌ ${imageFiles.length - results.length} image(s) échouée(s)\n`);

    if (results.length > 0) {
      console.log('📋 Liste des images uploadées:');
      results.forEach(({ fileName, publicUrl }) => {
        console.log(`  - ${fileName}`);
      });
    }

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    process.exit(1);
  }
}

main();
