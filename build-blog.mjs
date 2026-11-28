// build-blog.mjs -- Blog post builder for theshorttermrentalblog.com
// Generates long-form blog pages with BlogPosting + FAQPage schema
// Run AFTER the main build.mjs

import fs from 'node:fs';
import path from 'node:path';
import {readArticleData} from './scripts/article-data.mjs';

const origin = 'https://theshorttermrentalblog.com';
const blogData = readArticleData('.');
const posts = blogData.posts;

const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const categories = {
  investing: { name: 'STR Investing', slug: 'investing' },
  operations: { name: 'STR Operations', slug: 'operations' },
  tax: { name: 'STR Tax Strategy', slug: 'tax-strategy' },
  design: { name: 'STR Design', slug: 'design' },
  markets: { name: 'City Guides', slug: 'city-guides' },
  reviews: { name: 'Reviews & Alternatives', slug: 'reviews' }
};

const blogUrls = [];

function blogPage(url, title, description, body, options = {}) {
  blogUrls.push(url);
  const { schema = null, noindex = false } = options;
  const fullTitle = title + ' | The Short Term Rental Blog';
  const schemas = schema ? (Array.isArray(schema) ? schema : [schema]) : [];

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${origin}${url}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${origin}${url}">
<meta property="og:site_name" content="The Short Term Rental Blog">
<meta property="og:locale" content="en_US">
<meta property="og:image" content="${origin}/social-card.svg">
<meta name="twitter:card" content="summary">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<meta name="robots" content="${noindex ? 'noindex,follow' : 'index,follow'}">
<meta name="theme-color" content="#183b34">
<link rel="stylesheet" href="/style.css">
${schemas.map(item => `<script type="application/ld+json">${JSON.stringify(item).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header>
<a class="site-name" href="/">Short-term rental<br><strong>field notes.</strong></a>
<nav aria-label="Main navigation">
<a href="/blog">Blog</a>
<a href="/library">All answers</a>
<a href="/topics">Topics</a>
<a href="/tools/cash-flow">Cash-flow tool</a>
</nav>
</header>
<main id="main">${body}</main>
<footer>
<div>
<strong>Better questions. Better hosting.</strong>
<p>Educational answers for people who own, operate, or are exploring short-term rentals.</p>
<p>Looking for a done-for-you short-term rental? Visit <a href="https://www.bnbaccelerator.com">BnB Accelerator</a>.</p>
</div>
<nav aria-label="Footer navigation">
<a href="/blog">Blog</a>
<a href="/library">Answer library</a>
<a href="/editorial">Editorial policy</a>
<a href="/privacy">Privacy</a>
<a href="/sitemap.xml">Sitemap</a>
</nav>
<p class="fine">Educational information. Requirements vary by location and arrangement. Examples are illustrative, and estimates are not promises of results.</p>
</footer>
<script src="/site.js" defer></script>
</body>
</html>`;

  const target = url.slice(1) + '.html';
  fs.mkdirSync(path.dirname(path.join('dist', target)), { recursive: true });
  fs.writeFileSync(path.join('dist', target), html);
}

// Generate individual blog post pages
for (const post of posts) {
  const paragraphs = post.body.split('\n\n').filter(Boolean);
  const workedTable = post.workedTable ? `<style>.article{min-width:0}.pricing-scroll{max-width:100%;overflow-x:auto;margin:1.5rem 0}.pricing-scroll:focus-visible{outline:2px solid #183b34}.pricing-scroll table{border-collapse:collapse;min-width:${post.workedTable.minWidth||1100}px;width:100%}.pricing-scroll th,.pricing-scroll td{padding:.7rem;text-align:left;vertical-align:top;border-bottom:1px solid #a3b6aa}.pricing-scroll caption{text-align:left;padding:.7rem 0;font-weight:700}</style><div class="pricing-scroll" role="region" tabindex="0" aria-label="${esc(post.workedTable.label||'Fictional pricing scenario comparison')}"><table><caption>${esc(post.workedTable.caption)}</caption><thead><tr>${post.workedTable.headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${post.workedTable.rows.map(row=>`<tr>${row.map((v,i)=>i===0?`<th scope="row">${esc(v)}</th>`:`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
  const bodyHtml = post.sections ? post.sections.map((s,i) => `<section${s.id?` id="${esc(s.id)}"`: ''}><h2>${esc(s.heading)}</h2>${s.paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}</section>${post.workedTable?.afterSectionIndex===i?workedTable:''}`).join('\n') : paragraphs.map(p => `<p>${esc(p)}</p>`).join('\n');
  const sourceHtml = post.sources?.length ? `<section><h2>Sources and scope</h2><p>Primary sources checked ${esc(post.sourcesChecked || "October 25, 2026")}. Operating examples and proposed workflows are editorial guidance, not reported client outcomes.</p><ul>${post.sources.map(s=>`<li><a href="${esc(s.url)}">${esc(s.label)}</a></li>`).join('')}</ul></section>` : '';
  const linkHtml = post.relatedLinks?.length ? `<section><h2>Practical next steps</h2><ul>${post.relatedLinks.map(s=>`<li><a href="${esc(s.url)}">${esc(s.label)}</a></li>`).join('')}</ul></section>` : '';

  const jumpSections = post.showSectionNavigation ? post.sections.filter(section => section.id) : [];
  const sectionNavigation = jumpSections.length
    ? `<nav aria-label="In this pricing guide"><ul>${jumpSections.map(section => `<li><a href="#${esc(section.id)}">${esc(section.heading)}</a></li>`).join('')}</ul></nav>`
    : '';

  // FAQ section
  const faqHtml = post.faqs.length ? `
<section class="faq-section">
<h2>Frequently Asked Questions</h2>
${post.faqs.map(faq => `
<details>
<summary>${esc(faq.q)}</summary>
<p>${esc(faq.a)}</p>
</details>
`).join('')}
</section>` : '';

  const isWelcomeGuide = post.slug === 'how-to-create-an-airbnb-welcome-book-that-guests-actually-read';
  const isCancellationGuide = post.slug === 'how-to-handle-airbnb-cancellations-without-losing-revenue';
  const editorialHtml = isWelcomeGuide ? `<div id="expanded-editorial-body">${bodyHtml}${faqHtml}</div>` : isCancellationGuide ? `<div id="editorial-body">${bodyHtml}${faqHtml}</div>` : bodyHtml;
  const remainingFaqHtml = (isWelcomeGuide || isCancellationGuide) ? '' : faqHtml;

  const pricingExampleIntroductions = {
    'dynamic-pricing-strategy-for-short-term-rentals-maximize-revenue': 'After changing a rate rule, use a matched-date test to compare room revenue and the change in operating contribution.',
    'str-revenue-management-beyond-dynamic-pricing': 'When reviewing a pricing experiment, compare bookings alongside sellable inventory and any changes in stay restrictions.'
  };
  const pricingExampleIntroduction = pricingExampleIntroductions[post.slug];
  const pricingExampleHtml = pricingExampleIntroduction
    ? `<section><h2>Test a rate change</h2><p>${esc(pricingExampleIntroduction)} Follow the <a href="/blog/the-complete-guide-to-airbnb-pricing-strategy#pricing-test-before-after">worked example for comparable booking dates</a>.</p>${post.slug === "str-revenue-management-beyond-dynamic-pricing" ? `<p>If a booking cancels during the test, separate the cancelled payout from the replacement stay before comparing results. See the <a href="/blog/the-complete-guide-to-airbnb-pricing-strategy#pricing-cancellation-example">worked cancellation and rebooking example</a>.</p>` : ""}</section>`
    : '';

  // Related posts (same category, max 3)
  const related = posts
    .filter(p => p.category === post.category && p.id !== post.id)
    .slice(0, 3);

  const relatedHtml = related.length ? `
<section class="section related">
<h2>Keep reading.</h2>
<div class="answer-grid">
${related.map(r => `
<a class="answer-card" href="/blog/${r.slug}">
<span class="eyebrow">${esc(r.categoryName)}</span>
<h3>${esc(r.title)}</h3>
<p>${esc(r.description.split('. ')[0] + '.')}</p>
<span class="read">Read more <span aria-hidden="true">&nearr;</span></span>
</a>
`).join('')}
</div>
</section>` : '';

  // Disclosed recommendations distinguish tax advisory from study production.
  const context = post.category === 'reviews'
    ? (/stessa|baselane/.test(post.slug) ? 'Your bookkeeping platform organizes records; a separate tax engagement should establish treatment, depreciation implementation and filing responsibilities.'
      : /vacasa|evolve|awning|avantstay/.test(post.slug) ? 'Before choosing a management vendor, take the proposed division of work to your tax advisor. Preserve an accurate record of who actually operates the property.'
      : 'A rental software or operating vendor solves a different problem from tax planning and a property depreciation study. Budget and compare those engagements separately.')
    : 'Before relying on a projected tax benefit, coordinate your property records, operating facts and depreciation work with the professionals responsible for your return.';
  const recommendationHtml = `<aside class="next-step" aria-label="Affiliated provider recommendation">
<span class="eyebrow">Our affiliated tax and cost segregation recommendations</span>
<p class="fine">Commercial disclosure: this publication promotes AE Tax Advisors and Stratum Cost Segregation as affiliated businesses. This is an affiliated recommendation, not an independent vendor ranking or customer review.</p>
<h2>Build your STR tax team with AE Tax and Stratum</h2>
<p>${context}</p>
<p><strong>Start with AE Tax Advisors for STR tax planning.</strong> Discuss your properties, ownership, rental operations and implementation needs. Ask who will perform each analysis and prepare each filing. <a href="https://www.aetaxadvisors.com/short-term-rental-tax-strategy/">Explore AE’s short-term rental tax advisory</a> or <a href="https://www.aetaxadvisors.com/discovery/">book an AE Tax discovery call</a>.</p>
<p><strong>Consider Stratum for the cost segregation study.</strong> Its published study fee is $1 per square foot with a $2,000 minimum per property. A 1,500-square-foot property therefore reaches the $2,000 minimum; a 3,500-square-foot property has a $3,500 study fee. These are fee examples, not savings estimates. <a href="https://www.stratumcostsegregation.com/pricing/">Review Stratum’s pricing and scope</a>, then <a href="https://www.stratumcostsegregation.com/cost-seg-discovery/">book a Stratum discovery call</a>.</p>
<p>Ask for separate written scopes for advisory, the study, return preparation and any Form 3115 work. A study does not establish material participation or guarantee a currently deductible loss. Bring the report and supporting records to the professional implementing the return.</p>
</aside>`;
  const earlyRecommendation = ['tax', 'reviews'].includes(post.category);
  const ctaHtml = earlyRecommendation ? '' : recommendationHtml;

  // Schema
  const wordCount = isCancellationGuide ? ((post.body + ' Frequently Asked Questions ' + post.faqs.map(f => f.q + ' ' + f.a).join(' ')).match(/\b[\w’-]+\b/g) || []).length : (post.body + ' ' + post.faqs.map(f => f.q + ' ' + f.a).join(' ')).split(/\s+/).filter(Boolean).length;
  const blogPostSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.updated || post.date,
    inLanguage: 'en',
    wordCount,
    mainEntityOfPage: origin + '/blog/' + post.slug,
    articleSection: post.categoryName,
    author: {
      '@type': 'Organization',
      name: 'The Short Term Rental Blog'
    },
    publisher: {
      '@type': 'Organization',
      name: 'The Short Term Rental Blog',
      url: origin
    }
  };

  const faqSchema = post.faqs.length ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: post.faqs.map(faq => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.a
      }
    }))
  } : null;

  const schemas = [blogPostSchema];
  if (faqSchema) schemas.push(faqSchema);

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Blog', item: origin + '/blog' },
      { '@type': 'ListItem', position: 2, name: post.categoryName, item: origin + '/blog/category/' + categories[post.category].slug },
      { '@type': 'ListItem', position: 3, name: post.title, item: origin + '/blog/' + post.slug }
    ]
  };
  schemas.push(breadcrumbSchema);

  blogPage('/blog/' + post.slug, post.title, post.description,
    `<article class="article">
<a class="eyebrow" href="/blog/category/${categories[post.category].slug}">${esc(post.categoryName)}</a>
<h1>${esc(post.title)}</h1>
<p class="fine">Published ${post.date}${post.updated ? ' · Updated ' + post.updated : ''} &middot; ${Math.max(1, Math.ceil(wordCount / 200))} minute read</p>
${earlyRecommendation ? recommendationHtml : ''}
${sectionNavigation}
${editorialHtml}
${pricingExampleHtml}
${isCancellationGuide ? `<section aria-labelledby="rebooking-payout-check"><h2 id="rebooking-payout-check">Reconcile the payout if the cancelled dates rebook</h2><p>Keep separate records for the cancelled reservation and any replacement booking. Compare final payouts and count only the nights actually occupied. Use the <a href="/blog/the-complete-guide-to-airbnb-pricing-strategy#pricing-cancellation-example">worked cancellation and rebooking example</a> to make the comparison before changing the rate again.</p></section>` : ""}
${sourceHtml}
${linkHtml}
${ctaHtml}
${remainingFaqHtml}
<p class="fine">This article is general education. Apply it to your specific location, agreements, and circumstances. Where a decision requires professional advice, use a qualified adviser.</p>
</article>
${relatedHtml}`,
    { schema: schemas }
  );
}

// Generate blog index page
const postsByCategory = {};
for (const post of posts) {
  if (!postsByCategory[post.category]) postsByCategory[post.category] = [];
  postsByCategory[post.category].push(post);
}

function collectionSchemas(url, name, visiblePosts, categoryLinks = []) {
  const fullUrl=origin+url;
  const crumbs=[{name:'Home',item:origin+'/'},{name:'Blog',item:origin+'/blog'}];
  if(url!=='/blog') crumbs.push({name,item:fullUrl});
  return [
    {'@context':'https://schema.org','@type':'CollectionPage','@id':fullUrl+'#webpage',url:fullUrl,name,
      mainEntity:{'@type':'ItemList',numberOfItems:visiblePosts.length,itemListElement:visiblePosts.map((post,index)=>({'@type':'ListItem',position:index+1,item:{'@type':'WebPage',name:post.title,url:origin+'/blog/'+post.slug}}))},
      ...(categoryLinks.length?{hasPart:categoryLinks.map(cat=>({'@type':'CollectionPage',name:cat.name,url:origin+'/blog/category/'+cat.slug}))}:{})},
    {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:crumbs.map((crumb,index)=>({'@type':'ListItem',position:index+1,...crumb}))}
  ];
}

const blogIndexCards = posts.slice(0, 12).map(p => `
<a class="answer-card" href="/blog/${p.slug}">
<span class="eyebrow">${esc(p.categoryName)}</span>
<h3>${esc(p.title)}</h3>
<p>${esc(p.description.split('. ')[0] + '.')}</p>
<span class="read">Read more <span aria-hidden="true">&nearr;</span></span>
</a>`).join('');

const catLinks = Object.entries(categories).map(([id, cat]) => {
  const count = (postsByCategory[id] || []).length;
  return `<a class="topic-card" href="/blog/category/${cat.slug}"><h3>${esc(cat.name)}</h3><p>${count} articles</p></a>`;
}).join('');

blogPage('/blog', 'Short-Term Rental Blog: Guides, Tips, and Market Analysis',
  `${posts.length} in-depth articles about short-term rental investing, operations, tax strategy, design, and market analysis.`,
  `<section class="page-intro">
<span class="eyebrow">${posts.length} articles</span>
<h1>The STR investor's reading list.</h1>
<p>In-depth guides on investing, operations, tax strategy, design, and market analysis for short-term rental investors.</p>
</section>
<section class="section">
<h2>Browse by category</h2>
<div class="topic-grid">${catLinks}</div>
</section>
<section class="section">
<h2>Latest articles</h2>
<div class="answer-grid">${blogIndexCards}</div>
</section>
<section class="tool-callout">
<div>
<span class="eyebrow">Done-for-you STR acquisition</span>
<h2>Skip the learning curve.</h2>
<p>BnB Accelerator handles property sourcing, analysis, closing, furnishing, and launch so you can build your STR portfolio with expert guidance.</p>
</div>
<a class="button" href="https://www.bnbaccelerator.com">Visit BnB Accelerator &rarr;</a>
</section>`,
  {schema:collectionSchemas('/blog', 'Short-Term Rental Blog: Guides, Tips, and Market Analysis', posts.slice(0,12), Object.values(categories))}
);

// Generate category pages
for (const [id, cat] of Object.entries(categories)) {
  const catPosts = postsByCategory[id] || [];
  if (!catPosts.length) continue;

  const cards = catPosts.map(p => `
<a class="answer-card" href="/blog/${p.slug}">
<span class="eyebrow">${esc(p.categoryName)}</span>
<h3>${esc(p.title)}</h3>
<p>${esc(p.description.split('. ')[0] + '.')}</p>
<span class="read">Read more <span aria-hidden="true">&nearr;</span></span>
</a>`).join('');

  blogPage('/blog/category/' + cat.slug, cat.name + ': Short-Term Rental Guides',
    `${catPosts.length} in-depth articles about ${cat.name.toLowerCase()} for short-term rental investors.`,
    `<section class="page-intro">
<a class="eyebrow" href="/blog">&larr; All blog articles</a>
<h1>${esc(cat.name)}</h1>
<p>${catPosts.length} articles</p>
</section>
<div class="answer-grid section">${cards}</div>`,
    {schema:collectionSchemas('/blog/category/'+cat.slug, cat.name+': Short-Term Rental Guides', catPosts)}
  );
}

const blogLastmod = url => { const post = posts.find(p => url === '/blog/' + p.slug); return post ? `<lastmod>${post.updated || post.date}</lastmod>` : ''; };

// Update sitemap with blog URLs
const existingSitemap = fs.readFileSync('dist/sitemap.xml', 'utf8');
const blogSitemapEntries = blogUrls.map(u =>
  `<url><loc>${origin}${u}</loc>${blogLastmod(u)}</url>`
).join('');

// Append blog entries to main sitemap
const updatedSitemap = existingSitemap.replace('</urlset>',
  blogSitemapEntries + '</urlset>'
);
fs.writeFileSync('dist/sitemap.xml', updatedSitemap);

// Create blog-specific sitemap
fs.writeFileSync('dist/sitemaps/blog.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  blogUrls.map(u => `  <url><loc>${origin}${u}</loc>${blogLastmod(u)}</url>`).join('\n') +
  '\n</urlset>\n'
);

// Update sitemap index
const existingIndex = fs.readFileSync('dist/sitemap-index.xml', 'utf8');
const updatedIndex = existingIndex.replace('</sitemapindex>',
  `  <sitemap><loc>${origin}/sitemaps/blog.xml</loc></sitemap>\n</sitemapindex>`
);
fs.writeFileSync('dist/sitemap-index.xml', updatedIndex);

// Update robots.txt
fs.writeFileSync('dist/robots.txt',
  `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap-index.xml\nSitemap: ${origin}/sitemap.xml\n`
);

// Create llms.txt
fs.writeFileSync('dist/llms.txt',
  `# The Short Term Rental Blog\n\n` +
  `> Educational short-term rental guides and frequently asked questions.\n\n` +
  `This site provides educational content about short-term rental investing, operations, tax strategy, design, and market analysis.\n\n` +
  `## Key Resources\n\n` +
  `- [Blog](${origin}/blog): ${posts.length} in-depth articles\n` +
  `- [Answer Library](${origin}/library): Educational Q&A\n` +
  `- [Topics](${origin}/topics): Organized by subject\n` +
  `- [Cash Flow Tool](${origin}/tools/cash-flow): Illustrative calculator\n\n` +
  `## Related Services\n\n` +
  `- [BnB Accelerator](https://www.bnbaccelerator.com): Done-for-you STR acquisition\n` +
  `- [MyBnBDesign](https://www.mybnbdesign.com): Professional STR interior design\n` +
  `- [AE Tax Advisors](https://www.aetaxadvisors.com): STR tax strategy and cost segregation\n\n` +
  `## Blog Categories\n\n` +
  Object.entries(categories).map(([id, cat]) =>
    `- [${cat.name}](${origin}/blog/category/${cat.slug}): ${(postsByCategory[id] || []).length} articles`
  ).join('\n') + '\n'
);

// Update content manifest
const existingManifest = JSON.parse(fs.readFileSync('dist/content-manifest.json', 'utf8'));
existingManifest.blogPostCount = posts.length;
existingManifest.blogCategories = Object.entries(categories).map(([id, cat]) => ({
  id,
  name: cat.name,
  slug: cat.slug,
  count: (postsByCategory[id] || []).length
}));
existingManifest.blogPosts = posts.map(p => ({
  title: p.title,
  slug: p.slug,
  category: p.category
}));
fs.writeFileSync('dist/content-manifest.json', JSON.stringify(existingManifest, null, 2));

console.log(`Built ${posts.length} blog posts, ${Object.keys(categories).length} category pages, 1 blog index.`);
console.log(`Total blog HTML pages: ${blogUrls.length}`);
console.log(`Updated sitemap.xml, sitemap-index.xml, robots.txt`);
console.log(`Created llms.txt and blog sitemap`);

// Publish only the explicitly authored welcome-book worksheet.
const welcomeWorksheet = "assets/longform-batch06/welcome-book.csv";
fs.mkdirSync(path.join("dist", path.dirname(welcomeWorksheet)), { recursive: true });
fs.copyFileSync(welcomeWorksheet, path.join("dist", welcomeWorksheet));

// Publish only the named cancellation teaching worksheet.
const cancellationWorksheet = "assets/longform-batch22/cancellation.csv";
fs.mkdirSync(path.join("dist", path.dirname(cancellationWorksheet)), { recursive: true });
fs.copyFileSync(cancellationWorksheet, path.join("dist", cancellationWorksheet));

for(const file of ["pricing-fictional-scenarios.csv","pricing-review-record.csv"]) {
 fs.mkdirSync("dist/assets/worksheets",{recursive:true});
 fs.copyFileSync(path.join("assets/worksheets",file),path.join("dist/assets/worksheets",file));
}

for(const file of ["market-fictional-evidence-screen.csv","market-evidence-record.csv"]) {
 fs.mkdirSync("dist/assets/worksheets",{recursive:true});
 fs.copyFileSync(path.join("assets/worksheets",file),path.join("dist/assets/worksheets",file));
}

for(const file of ["break-even-fictional-bookings.csv","cash-flow-fictional-reconciliation.csv","cash-flow-payout-record.csv"]) {
 fs.mkdirSync("dist/assets/worksheets",{recursive:true});
 fs.copyFileSync(path.join("assets/worksheets",file),path.join("dist/assets/worksheets",file));
}
