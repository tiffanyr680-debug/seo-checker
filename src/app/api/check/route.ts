import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

function getHostname(input: string): string | null {
  try {
    return new URL(input).hostname;
  } catch {
    return null;
  }
}

function textBetween(html: string, open: string, close: string): string {
  const start = html.indexOf(open);
  if (start === -1) return '';
  const begin = start + open.length;
  const end = html.indexOf(close, begin);
  return end === -1 ? html.slice(begin) : html.slice(begin, end);
}

function attrValue(html: string, tag: string, attr: string): string {
  const re = new RegExp(`<${tag}[^>]*${attr}=["']([^"']+)["']`, 'i');
  const m = html.match(re);
  return m ? m[1] : '';
}

function audit(html: string): { score: number; checks: { passed: boolean; label: string }[] } {
  const checks: { passed: boolean; label: string }[] = [];
  const lower = html.toLowerCase();

  const title = textBetween(html, '<title>', '</title>').trim();
  const metaDesc = attrValue(html, 'meta', 'name="description"') || attrValue(html, 'meta', "name='description'");
  const h1Count = (lower.match(/<h1[\s>]/g) || []).length;
  const imgCount = (lower.match(/<img[\s>]/g) || []).length;
  const imgsMissingAlt = (html.match(/<img(?![^>]*\salt=)[^>]*>/gi) || []).length;
  const canonical = attrValue(html, 'link', 'rel="canonical"') || attrValue(html, 'link', "rel='canonical'");
  const charset = lower.includes('charset') || lower.includes('content-type');
  const viewport = lower.includes('name="viewport"') || lower.includes("name='viewport'");
  const lang = attrValue(html, 'html', 'lang');
  const hasRobots = lower.includes('name="robots"') || lower.includes("name='robots'");
  const hasOgTitle = lower.includes('property="og:title"') || lower.includes("property='og:title'");
  const hasOgImage = lower.includes('property="og:image"') || lower.includes("property='og:image'");

  checks.push({ passed: title.length >= 10 && title.length <= 70, label: 'Title length between 10-70 chars' });
  checks.push({ passed: metaDesc.length >= 30 && metaDesc.length <= 160, label: 'Meta description between 30-160 chars' });
  checks.push({ passed: h1Count === 1, label: 'Exactly one H1 tag' });
  checks.push({ passed: imgCount === 0 || imgsMissingAlt === 0, label: 'All images have alt text' });
  checks.push({ passed: canonical.length > 0, label: 'Canonical tag present' });
  checks.push({ passed: charset, label: 'Charset specified' });
  checks.push({ passed: viewport, label: 'Viewport meta present' });
  checks.push({ passed: lang.length > 0, label: 'HTML lang attribute present' });
  checks.push({ passed: hasRobots, label: 'Robots meta present' });
  checks.push({ passed: hasOgTitle && hasOgImage, label: 'Open Graph tags present' });

  const failures = checks.filter(c => !c.passed).length;
  const score = Math.max(0, Math.round(((checks.length - failures) / checks.length) * 100));
  return { score, checks };
}

export async function GET(req: NextRequest) {
  const search = req.nextUrl.searchParams.get('url');
  if (!search) return new NextResponse('Missing url', { status: 400 });

  const hostname = getHostname(search);
  if (!hostname) return new NextResponse('Invalid URL', { status: 400 });

  try {
    const res = await fetch(search, {
      headers: {
        'user-agent': 'SEO-Check/1.0 (+https://example.com)',
        accept: 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) return NextResponse.json({ error: `Fetch failed (${res.status})` }, { status: 400 });

    const html = await res.text();
    const data = audit(html);
    return NextResponse.json({ url: search, hostname, ...data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
