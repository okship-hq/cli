import fs from 'node:fs';
import path from 'node:path';

export const runtime = 'nodejs';

export async function GET() {
  const llmsPath = path.join(process.cwd(), 'public', 'llms.txt');
  const body = fs.existsSync(llmsPath)
    ? fs.readFileSync(llmsPath, 'utf8')
    : '# {{brand}}\n\n> {{brand}} — https://{{domain}}\n';
  return new Response(body, {
    status: 200,
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      'cache-control': 'public, max-age=300',
      vary: 'Accept'
    }
  });
}
