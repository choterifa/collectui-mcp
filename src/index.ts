#!/usr/bin/env node

/**
 * Servidor MCP para Collect UI (Mobile App UI Inspiration)
 * Provee herramientas tácticas sobre transporte stdio para explorar
 * microinteracciones, diseños de apps móviles y videos MP4 en CDN.
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  getDesignById,
  getRandomInspiration,
  listCategories,
  searchPosts
} from './api.js';

// Inicialización del servidor MCP
const server = new McpServer({
  name: 'collectui-mcp',
  version: '1.0.0'
});

/**
 * Herramienta: search_mobile_designs
 * Busca diseños e interacciones de apps móviles con soporte de filtros.
 */
server.tool(
  'search_mobile_designs',
  'Busca diseños de interfaces, interacciones tácticas y animaciones de aplicaciones móviles en Collect UI. Retorna enlaces directos a videos MP4 optimizados en CDN de CloudFront, miniaturas y metadatos del autor.',
  {
    query: z
      .string()
      .optional()
      .describe(
        'Término de búsqueda en el título (ej: "travel", "dating", "wallet", "onboarding", "cards", "calendar")'
      ),
    category: z
      .string()
      .optional()
      .default('mobile-app')
      .describe(
        'Categoría o slug de filtrado (por defecto "mobile-app", o prueba "stamp", "ui-interaction", "onboarding", "widget", "card")'
      ),
    limit: z
      .number()
      .min(1)
      .max(50)
      .optional()
      .default(10)
      .describe('Número de resultados por página (1 a 50)'),
    offset: z
      .number()
      .min(0)
      .optional()
      .default(0)
      .describe('Desplazamiento para paginar resultados'),
    sort_by: z
      .enum(['order', 'published_at'])
      .optional()
      .default('order')
      .describe('Criterio de ordenación: "order" (curaduría) o "published_at" (fecha)')
  },
  async ({ query, category, limit, offset, sort_by }) => {
    try {
      const response = await searchPosts({
        query,
        category,
        limit,
        offset,
        sortBy: sort_by
      });

      if (response.results.length === 0) {
        return {
          content: [
            {
              type: 'text',
              text: `No se encontraron diseños en Collect UI con los filtros: query="${query || ''}", category="${category}".`
            }
          ]
        };
      }

      const formatted = response.results.map((item, index) => {
        const num = offset + index + 1;
        return [
          `### ${num}. ${item.title}`,
          `- **ID:** \`${item.id}\``,
          `- **Diseñador:** @${item.designer_username}`,
          `- **Categorías:** ${item.categories.join(', ')}`,
          `- **Video MP4 (CDN):** ${item.media_url}`,
          `- **Miniatura:** ${item.thumbnail}`,
          item.source_url ? `- **Fuente Original:** ${item.source_url}` : null,
          `---`
        ]
          .filter(Boolean)
          .join('\n');
      });

      const summaryText = [
        `## Resultados de Collect UI (${response.results.length} diseños encontrados)`,
        `*Filtros aplicados: Categoría = "${category}" | Búsqueda = "${query || '(todas)'}"*`,
        '',
        ...formatted
      ].join('\n\n');

      return {
        content: [
          {
            type: 'text',
            text: summaryText
          }
        ]
      };
    } catch (error) {
      console.error('[collectui-mcp] Error en search_mobile_designs:', error);
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `Error al buscar diseños: ${error instanceof Error ? error.message : String(error)}`
          }
        ]
      };
    }
  }
);

/**
 * Herramienta: list_categories
 * Lista todas las categorías con sus conteos.
 */
server.tool(
  'list_categories',
  'Lista todas las categorías de diseño disponibles en Collect UI con sus slugs y conteo de publicaciones para afinar búsquedas.',
  {},
  async () => {
    try {
      const categories = await listCategories();

      const lines = categories.map(
        (c) =>
          `- **${c.name}** (\`${c.slug}\`)${c.group ? ` [${c.group}]` : ''}${
            c.description ? ` — *${c.description}*` : ''
          }`
      );

      return {
        content: [
          {
            type: 'text',
            text: `## Categorías Disponibles en Collect UI (${categories.length})\n\n${lines.join(
              '\n'
            )}`
          }
        ]
      };
    } catch (error) {
      console.error('[collectui-mcp] Error en list_categories:', error);
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `Error al listar categorías: ${error instanceof Error ? error.message : String(error)}`
          }
        ]
      };
    }
  }
);

/**
 * Herramienta: get_design_details
 * Devuelve la ficha técnica profunda de un diseño.
 */
server.tool(
  'get_design_details',
  'Obtiene la ficha técnica completa de un diseño por su ID (UUID): resoluciones de video (desde 320p hasta 1080p), tasa de bits, duración, fotograma estático y datos del diseñador.',
  {
    id: z.string().describe('Identificador único UUID del diseño (ej: "560eb9c5-b392-4d77-8b03-e955a87a997e")')
  },
  async ({ id }) => {
    try {
      const design = await getDesignById(id);

      if (!design) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: `No se encontró ningún diseño con el ID: "${id}"`
            }
          ]
        };
      }

      const variantsText = design.video_variants
        ? design.video_variants
            .map((v) => `  - **Bitrate ${v.bitrate ? `${v.bitrate} bps` : 'N/A'}:** ${v.url}`)
            .join('\n')
        : '  - No hay variantes adicionales especificadas';

      const detailsMarkdown = [
        `# Ficha Técnica: ${design.title}`,
        `- **ID:** \`${design.id}\``,
        `- **Diseñador:** ${design.author?.name || design.designer_username} (@${design.designer_username})`,
        design.author?.bio ? `- **Biografía del autor:** ${design.author.bio}` : null,
        design.author?.followers_count
          ? `- **Seguidores:** ${design.author.followers_count.toLocaleString()}`
          : null,
        `- **Categorías:** ${design.categories.join(', ')}`,
        `- **Estado / Tipo:** ${design.status} | ${design.type}`,
        `- **Fecha de publicación:** ${design.published_at || design.created_at}`,
        design.duration_millis
          ? `- **Duración del video:** ${(design.duration_millis / 1000).toFixed(1)} segundos`
          : null,
        design.aspect_ratio
          ? `- **Proporción de aspecto:** ${design.aspect_ratio[0]}:${design.aspect_ratio[1]}`
          : null,
        '',
        `### Recursos Multimedia`,
        `- **Video Principal (CDN):** ${design.media_url}`,
        `- **Miniatura de Video:** ${design.thumbnail}`,
        design.static_poster_url
          ? `- **Póster Estático (JPG):** ${design.static_poster_url}`
          : null,
        design.source_url ? `- **Fuente Original en X/Twitter:** ${design.source_url}` : null,
        '',
        `### Variantes de Video Disponibles:`,
        variantsText
      ]
        .filter(Boolean)
        .join('\n');

      return {
        content: [
          {
            type: 'text',
            text: detailsMarkdown
          }
        ]
      };
    } catch (error) {
      console.error('[collectui-mcp] Error en get_design_details:', error);
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `Error al obtener detalles: ${error instanceof Error ? error.message : String(error)}`
          }
        ]
      };
    }
  }
);

/**
 * Herramienta: get_random_inspiration
 * Selección rápida de inspiración visual.
 */
server.tool(
  'get_random_inspiration',
  'Obtiene una muestra aleatoria de diseños de interfaces y animaciones móviles para romper bloqueos creativos e inspirar nuevos componentes.',
  {
    count: z
      .number()
      .min(1)
      .max(20)
      .optional()
      .default(5)
      .describe('Cantidad de sugerencias aleatorias a obtener (1 a 20)'),
    category: z
      .string()
      .optional()
      .default('mobile-app')
      .describe('Categoría de filtrado')
  },
  async ({ count, category }) => {
    try {
      const items = await getRandomInspiration(count, category);

      const formatted = items.map((item, index) => {
        return [
          `### ${index + 1}. ${item.title}`,
          `- **ID:** \`${item.id}\``,
          `- **Diseñador:** @${item.designer_username}`,
          `- **Categorías:** ${item.categories.join(', ')}`,
          `- **Video MP4:** ${item.media_url}`,
          `- **Miniatura:** ${item.thumbnail}`,
          `---`
        ].join('\n');
      });

      return {
        content: [
          {
            type: 'text',
            text: `## Inspiración Móvil Aleatoria (${items.length} sugerencias)\n\n${formatted.join(
              '\n\n'
            )}`
          }
        ]
      };
    } catch (error) {
      console.error('[collectui-mcp] Error en get_random_inspiration:', error);
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `Error al obtener inspiración: ${error instanceof Error ? error.message : String(error)}`
          }
        ]
      };
    }
  }
);

// Conexión y arranque con transporte stdio
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('[collectui-mcp] Servidor iniciado y escuchando en transporte stdio.');
}

main().catch((err) => {
  console.error('[collectui-mcp] Error fatal al iniciar el servidor:', err);
  process.exit(1);
});
