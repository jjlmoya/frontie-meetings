import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PRISMA_PLAYWRIGHT ?? 'playwright');
const origin = process.env.PRISMA_STORYBOOK;
if (!origin) {
  throw new Error('Set PRISMA_STORYBOOK in your local environment before capturing stories.');
}
const output = new URL('../../../public/assets/prisma/', import.meta.url);

const target = '#storybook-root > div > *';
const tabLabels = { 'Title #1': 'Icon', 'Title #2': 'Layout', 'Title #3': 'Version',
  'subtitle #1': 'Flags', 'subtitle #2': 'sx', 'subtitle #3': 'Major' };
const stories = [
  { file: 'accordion', id: 'components-accordion--base', copy: { 'Header 1': 'Shared layout', 'Header 2': 'Product layout' } },
  { file: 'accordion-color', id: 'components-accordion--coloured-headers' },
  { file: 'card', id: 'components-card--with-footer', args: 'footer:Product PR;content:tiny', cardCopy: 'Prisma dependency' },
  { file: 'histogram', id: 'forms-slider-histogramslider--base', margin: 20 },
  { file: 'tabs', id: 'navigation-tabs--base', margin: 6, copy: tabLabels, tab: '#tab-0' },
  { file: 'tabs-pr', id: 'navigation-tabs--base', margin: 6, copy: tabLabels, tab: '#tab-1' },
  { file: 'story-diff-chip', id: 'components-chip--with-selected', copy: { 'Selected action chip': 'Figma', 'Selected filter chip': 'Product PR' } },
  { file: 'story-alert', id: 'components-messagebox--base', cardCopy: 'Icon exceeds size budget' },
  { file: 'story-switch', id: 'components-switch--checked' },
  { file: 'story-button', id: 'components-button--playground', copy: { Button: 'Compare' } },
  { file: 'story-branded-card', id: 'components-card--branded', cardCopy: 'Prisma dependency' },

  { file: 'highlighted-warning', id: 'components-highlightedcard--with-footer-and-header', args: 'type:warning;footer:Pending review;content:tiny', copy: { Header: 'Visual review' }, cardCopy: 'Snapshot changed' },
  { file: 'highlighted-positive', id: 'components-highlightedcard--with-footer-and-header', args: 'type:positive;footer:Approved;content:tiny', copy: { Header: 'Visual review' }, cardCopy: 'Matches Figma' },
  { file: 'highlighted-dependency', id: 'components-highlightedcard--with-footer-and-header', args: 'type:informative;footer:Upgrade available;content:tiny', copy: { Header: 'Dependencies' }, cardCopy: 'Prisma' },
  { file: 'field-label-inner', id: 'forms-field--label-dispositions', selector: '#storybook-root label', nth: 1, width: 345, copy: { 'Inner label text with a very long sentence to test the ellipsis behavior': 'Figma' } },
  { file: 'field-label-outer', id: 'forms-field--label-dispositions', selector: '#storybook-root label', nth: 3, width: 345, copy: { 'Outer label text': 'Product PR' } },
  { file: 'story-badge', id: 'components-badge--inside-a-button', copy: { 'Badge inside a Button': 'Releases', '1': '15' } },

];

await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PRISMA_CHROME });
try {
  const page = await browser.newPage({ viewport: { width: 840, height: 660 }, deviceScaleFactor: 2 });
  const requested = process.argv.slice(2);
  for (const { file, id, args, margin = 8, copy, cardCopy, tab, selector = target, nth = 0, width: previewWidth } of stories.filter(({ file }) => !requested.length || requested.includes(file))) {
    const url = new URL('/iframe.html', origin);
    url.search = new URLSearchParams({ viewMode: 'story', id, ...(args ? { args } : {}) }).toString();
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    const fixture = page.locator(selector).nth(nth);
    await fixture.waitFor();
    if (tab) await page.locator(tab).click();
    if (previewWidth) await fixture.evaluate((element, width) => { element.style.maxWidth = `${width}px`; }, previewWidth);
    if (copy || cardCopy) {
      // Only caption the existing Storybook fixture. Its markup, states, and styling are preserved.
      await fixture.evaluate((element, { copy, cardCopy }) => {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        let hasCardCopy = false;
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const value = node.textContent?.trim() ?? '';
          if (copy?.[value]) node.textContent = copy[value];
          if (cardCopy && /^In in in /.test(value)) {
            node.textContent = hasCardCopy ? '' : cardCopy;
            hasCardCopy = true;
          }
        }
      }, { copy, cardCopy });
    }
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: 'html,body,#storybook-root,#storybook-root>div{background:transparent!important}' });
    const { x, y, width, height } = await fixture.boundingBox();
    await page.screenshot({
      path: new URL(`${file}.png`, output).pathname,
      clip: { x: x - margin, y: y - margin, width: width + margin * 2, height: height + margin * 2 },
      animations: 'disabled',
      omitBackground: true,
    });
    console.log(`${file}: ${id}`);
  }
} finally {
  await browser.close();
}
