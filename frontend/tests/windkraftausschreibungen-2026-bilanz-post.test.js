/** @jest-environment jsdom */
const fs = require('fs');
const os = require('os');
const path = require('path');
const MarkdownIt = require('markdown-it');
const { validateWindkraftausschreibungen2026Bilanz } = require('../src/data_ingestion/utils/windkraftausschreibungen2026BilanzValidation');
const configs = require('../src/data_ingestion/charts/windkraftausschreibungen_2026_bilanz');

const root = path.resolve(__dirname, '../src');
const POST = path.join(root, 'posts/2026/windkraftausschreibungen-2026-bilanz.md');
const DATA = path.join(root, 'data_ingestion/data/2026/windkraftausschreibungen-2026-bilanz');
const data = validateWindkraftausschreibungen2026Bilanz();
const source = fs.readFileSync(POST, 'utf8');
const frontmatter = source.match(/^---\n([\s\S]*?)\n---\n/)[1];

beforeAll(() => {
  document.body.innerHTML = new MarkdownIt({ html: true }).render(source.slice(frontmatter.length + 8));
});

const parseGermanNumber = (text) => {
  const clean = text.trim();
  const decimals = clean.includes(',') ? clean.split(',')[1].length : 0;
  return { value: Number(clean.replace(/\./g, '').replace(',', '.')), decimals };
};

const tableRows = (id) => [...document.querySelectorAll(`#${id} tbody tr`)];

describe('frozen data set', () => {
  test('rejects edited or missing files', () => {
    const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'windkraft-2026-'));
    try {
      for (const name of fs.readdirSync(DATA)) fs.copyFileSync(path.join(DATA, name), path.join(copy, name));
      expect(validateWindkraftausschreibungen2026Bilanz(copy).rounds).toHaveLength(43);
      const file = path.join(copy, 'windkraft_2026_runden.csv');
      fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('4.48', '4.49'));
      expect(() => validateWindkraftausschreibungen2026Bilanz(copy)).toThrow('size/hash mismatch');
      fs.unlinkSync(file);
      expect(() => validateWindkraftausschreibungen2026Bilanz(copy)).toThrow();
    } finally {
      fs.rmSync(copy, { recursive: true, force: true });
    }
  });

  test('chart configs read only the validated frozen files and match generated scripts', () => {
    expect(configs.map((c) => c.containerId)).toEqual([
      'windkraft-2026-jahresmengen',
      'windkraft-2026-runden-mengen',
      'windkraft-2026-zuschlagswert',
      'windkraft-2026-bundeslaender',
    ]);
    for (const config of configs) {
      expect(config.dataFile).toMatch(/^2026\/windkraftausschreibungen-2026-bilanz\/windkraft_2026_(jahre|runden|regionen_chart)\.csv$/);
      const generated = path.join(root, 'js/charts/windkraftausschreibungen_2026_bilanz', config.outputFile);
      expect(fs.existsSync(generated)).toBe(true);
    }
  });
});

describe('article evidence and tables', () => {
  test('every chart script belongs to a config and has a matching table and BNetzA source', () => {
    const scripts = [...document.querySelectorAll('script[src^="/js/charts/windkraftausschreibungen_2026_bilanz/"]')];
    expect(scripts.map((s) => s.getAttribute('src'))).toEqual(
      configs.map((c) => `/js/charts/windkraftausschreibungen_2026_bilanz/${c.outputFile}`),
    );
    for (const config of configs) {
      const container = document.getElementById(config.containerId);
      expect(container).not.toBeNull();
      const section = container.closest('.chart-section');
      expect(section.querySelector(`#${config.containerId}-table caption`).textContent).toMatch(/Ausgewählte/);
      expect(section.querySelector('.chart-sources a[href*="bundesnetzagentur.de"]')).not.toBeNull();
    }
  });

  test('yearly table matches windkraft_2026_jahre.csv', () => {
    const rows = tableRows('windkraft-2026-jahresmengen-table');
    expect(rows.length).toBeGreaterThanOrEqual(4);
    for (const row of rows) {
      const year = Number(row.querySelector('th').textContent.trim());
      const expected = data.yearly.find((item) => item.Jahr === year);
      expect(expected).toBeDefined();
      const cells = [...row.querySelectorAll('td')];
      const bid = parseGermanNumber(cells[0].textContent);
      const award = parseGermanNumber(cells[1].textContent);
      expect(bid.value).toBe(Number(expected.Gebotsmenge_GW.toFixed(bid.decimals)));
      expect(award.value).toBe(Number(expected.Zuschlagsmenge_GW.toFixed(award.decimals)));
    }
  });

  test('round volume table matches windkraft_2026_runden.csv', () => {
    const rows = tableRows('windkraft-2026-runden-mengen-table');
    expect(rows.length).toBeGreaterThanOrEqual(4);
    for (const row of rows) {
      const date = row.querySelector('th').textContent.trim();
      const expected = data.rounds.find((item) => item.Gebotstermin === date);
      expect(expected).toBeDefined();
      const cells = [...row.querySelectorAll('td')].map((c) => parseGermanNumber(c.textContent));
      expect(cells[0].value).toBe(Number(expected.Ausschreibungsvolumen_MW.toFixed(cells[0].decimals)));
      expect(cells[1].value).toBe(Number(expected.Zuschlagsmenge_MW.toFixed(cells[1].decimals)));
      expect(cells[2].value).toBe(Number(expected.Gebotsmenge_MW.toFixed(cells[2].decimals)));
    }
  });

  test('price table matches windkraft_2026_runden.csv', () => {
    const rows = tableRows('windkraft-2026-zuschlagswert-table');
    expect(rows.length).toBeGreaterThanOrEqual(4);
    for (const row of rows) {
      const date = row.querySelector('th').textContent.trim();
      const expected = data.rounds.find((item) => item.Gebotstermin === date);
      expect(expected).toBeDefined();
      const cells = [...row.querySelectorAll('td')].map((c) => parseGermanNumber(c.textContent));
      expect(cells[0].value).toBe(Number(expected.Zuschlagswert_ct_kWh.toFixed(cells[0].decimals)));
      expect(cells[1].value).toBe(Number(expected.Hoechstwert_ct_kWh.toFixed(cells[1].decimals)));
    }
  });

  test('region table matches windkraft_2026_regionen_chart.csv', () => {
    const rows = tableRows('windkraft-2026-bundeslaender-table');
    expect(rows.length).toBeGreaterThanOrEqual(4);
    for (const row of rows) {
      const code = row.querySelector('th').textContent.trim();
      const expected = data.regions.find((item) => item.Region === code);
      expect(expected).toBeDefined();
      const cells = [...row.querySelectorAll('td')].map((c) => parseGermanNumber(c.textContent));
      expect(cells[0].value).toBe(Number(expected.Zuschlagsmenge_2025_MW.toFixed(cells[0].decimals)));
      expect(cells[1].value).toBe(Number(expected.Zuschlagsmenge_2026_MW.toFixed(cells[1].decimals)));
    }
  });

  test('headline figures in prose match frozen data', () => {
    const nov2026 = data.rounds.find((r) => r.Gebotstermin === '2026-11-01');
    const y2026 = data.yearly.find((y) => y.Jahr === 2026);
    const y2025 = data.yearly.find((y) => y.Jahr === 2025);
    expect(nov2026.Zuschlagswert_ct_kWh).toBe(4.48);
    expect(y2026.Gebotsmenge_GW).toBe(25.35);
    expect(y2026.Zuschlagsmenge_GW).toBe(10.99);
    expect(y2025.Zuschlagsmenge_GW).toBe(14.45);
    expect(y2026.Zuschlagswert_Gew_Mittel_ct_kWh).toBe(5.02);
    expect(source).toContain('**4,48 ct/kWh**');
    expect(source).toContain('**25,35 Gigawatt**');
    expect(source).toContain('**10,99 Gigawatt**');
    expect(source).toContain('**14,45 Gigawatt**');
    expect(source).toContain('**5,02 ct/kWh**');
  });

  test('frontmatter image exists and previous wind posts are linked bidirectionally', () => {
    expect(frontmatter).toMatch(/^image: "\/images\/blog_card_images\/2026\/windkraftausschreibungen-2026-bilanz\.png"$/m);
    expect(frontmatter).toMatch(/^imageAlt: ".+"$/m);
    expect(fs.existsSync(path.join(root, 'images/blog_card_images/2026/windkraftausschreibungen-2026-bilanz.png'))).toBe(true);
    expect(frontmatter).toMatch(/^topic: \["energie", "wirtschaft"\]$/m);

    const hrefs = [...document.querySelectorAll('a[href]')].map((a) => decodeURI(a.getAttribute('href')));
    expect(hrefs).toContain('/posts/2024/Erfreuliche-Entwicklung-für-die-Windkraft/');
    expect(hrefs).toContain('/posts/2025/Sensationelle-Ausschreibungserfolge-für-die-Windkraft/');
    expect(hrefs).toContain('/posts/2026/Windenergiezukunft/');
    expect(hrefs).toContain('/posts/2026/Windkraftausschreibungen-2026/');

    const prevPost = fs.readFileSync(path.join(root, 'posts/2026/Windkraftausschreibungen-2026.md'), 'utf8');
    expect(prevPost).toContain('/posts/2026/windkraftausschreibungen-2026-bilanz/');
  });
});

describe('editorial rules', () => {
  test('one-author voice, no pipeline jargon, and short Daten und Quellen section', () => {
    const body = document.body.textContent;
    expect(body).not.toMatch(/\b(wir|uns|unser\w*)\b/i);
    expect(body).not.toMatch(/[a-f0-9]{40}|\.csv|\.json|\.xlsx|Prüfsumme|Repository|SHA-256/i);
    expect(document.querySelectorAll('h1')).toHaveLength(0);

    const headings = [...document.querySelectorAll('h2')];
    const last = headings.at(-1);
    expect(last.textContent).toBe('Daten und Quellen');
    const following = [];
    for (let node = last.nextElementSibling; node; node = node.nextElementSibling) following.push(node);
    expect(following.filter((node) => node.tagName === 'P')).toHaveLength(2);
    expect(following.at(-1).tagName).toBe('UL');
  });
});
