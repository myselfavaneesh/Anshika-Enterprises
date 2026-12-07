export async function launchPdfBrowser(): Promise<any> {
  if (process.env.NODE_ENV === 'production') {
    const puppeteerCore = await (new Function('return import("puppeteer-core")')() as Promise<any>);
    const chromium = await (new Function('return import("@sparticuz/chromium")')() as Promise<any>);
    const pCore = puppeteerCore.default || puppeteerCore;
    const chrom = chromium.default || chromium;

    return pCore.launch({
      args: chrom.args,
      defaultViewport: chrom.defaultViewport,
      executablePath: await chrom.executablePath(),
      headless: chrom.headless,
      ignoreHTTPSErrors: true,
    });
  }

  const puppeteerModule = await (new Function('return import("puppeteer")')() as Promise<any>);
  const puppeteer = puppeteerModule.default || puppeteerModule;
  return puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
}

export async function renderHtmlToPdfBuffer(html: string): Promise<Buffer> {
  const browser = await launchPdfBrowser();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' as any });
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' },
    });
    return Buffer.from(pdfBuffer);
  } finally {
    await browser.close();
  }
}
