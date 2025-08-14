import { MetadataRoute } from 'next'
import languages from '../../data/languages.json'
import { generateLanguagePairUrl, popularLanguagePairs } from '../../utils/languageUtils'

export async function GET() {
  const baseUrl = 'https://translatormax.com'
  
  // Generate URLs for popular language pairs first (higher priority)
  const popularUrls = popularLanguagePairs.map((pair) => {
    const url = generateLanguagePairUrl(pair.source, pair.target)
    return `  <url>
    <loc>${baseUrl}${url}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`
  }).join('\n')

  // Generate URLs for all other language combinations (lower priority)
  const allUrls: string[] = []
  const processedPairs = new Set<string>()

  languages.languages.forEach((sourceLang) => {
    languages.languages.forEach((targetLang) => {
      if (sourceLang.code !== targetLang.code) {
        const pairKey = `${sourceLang.name}-${targetLang.name}`
        const reversePairKey = `${targetLang.name}-${sourceLang.name}`
        
        // Skip if this pair or its reverse has already been processed
        if (!processedPairs.has(pairKey) && !processedPairs.has(reversePairKey)) {
          // Check if this is already in popular pairs
          const isPopular = popularLanguagePairs.some(p => 
            (p.source === sourceLang.name && p.target === targetLang.name) ||
            (p.source === targetLang.name && p.target === sourceLang.name)
          )
          
          if (!isPopular) {
            const url = generateLanguagePairUrl(sourceLang.name, targetLang.name)
            allUrls.push(`  <url>
    <loc>${baseUrl}${url}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`)
          }
          
          processedPairs.add(pairKey)
        }
      }
    })
  })

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${popularUrls}
${allUrls.slice(0, 1000).join('\n')}
</urlset>`

  return new Response(sitemap, {
    headers: {
      'Content-Type': 'application/xml',
    },
  })
}