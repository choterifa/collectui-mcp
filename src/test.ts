/**
 * Suite de pruebas automatizadas para el servidor MCP de Collect UI.
 * Valida la conectividad con Supabase, la integridad de los datos
 * y las funciones principales de búsqueda, taxonomía y detalles.
 */

import {
  getDesignById,
  getRandomInspiration,
  listCategories,
  searchPosts
} from './api.js';

async function runTests() {
  console.error('--- Iniciando Pruebas de Collect UI MCP ---\n');

  // 1. Prueba de Categorías
  console.error('[1/5] Probando listCategories()...');
  const categories = await listCategories();
  if (!categories || categories.length === 0) {
    throw new Error('Fallo: No se obtuvieron categorías.');
  }
  console.error(
    `✓ Éxito: Se obtuvieron ${categories.length} categorías. Ejemplo: ${categories[0].name} (${categories[0].slug})`
  );

  // 2. Prueba de Búsqueda de Apps Móviles
  console.error('\n[2/5] Probando searchPosts() con categoría "mobile-app"...');
  const mobileSearch = await searchPosts({ category: 'mobile-app', limit: 3 });
  if (mobileSearch.results.length === 0) {
    throw new Error('Fallo: No se encontraron diseños de apps móviles.');
  }
  console.error(`✓ Éxito: ${mobileSearch.results.length} diseños encontrados.`);
  const sample = mobileSearch.results[0];
  console.error(`   Título: "${sample.title}"`);
  console.error(`   Diseñador: @${sample.designer_username}`);
  console.error(`   Video CDN: ${sample.media_url}`);

  // 3. Prueba de Búsqueda por Término
  console.error('\n[3/5] Probando searchPosts() con término "travel"...');
  const querySearch = await searchPosts({ query: 'travel', limit: 2 });
  console.error(
    `✓ Éxito: Búsqueda completada. Resultados encontrados: ${querySearch.results.length}`
  );

  // 4. Prueba de Ficha Técnica Detallada
  console.error('\n[4/5] Probando getDesignById() con el primer diseño...');
  const detail = await getDesignById(sample.id);
  if (!detail) {
    throw new Error(`Fallo: No se pudo obtener el detalle del ID ${sample.id}`);
  }
  console.error(`✓ Éxito: Detalle obtenido para "${detail.title}".`);
  console.error(`   Autor: ${detail.author?.name} (@${detail.author?.username})`);
  console.error(
    `   Variantes de video disponibles: ${detail.video_variants?.length || 0}`
  );

  // 5. Prueba de Inspiración Aleatoria
  console.error('\n[5/5] Probando getRandomInspiration()...');
  const randomItems = await getRandomInspiration(2);
  if (randomItems.length === 0) {
    throw new Error('Fallo: No se obtuvo inspiración aleatoria.');
  }
  console.error(`✓ Éxito: ${randomItems.length} sugerencias aleatorias generadas.`);

  console.error('\n--- ¡Todas las pruebas pasaron satisfactoriamente (5/5)! ---');
}

runTests().catch((err) => {
  console.error('\n❌ Error en las pruebas:', err);
  process.exit(1);
});
