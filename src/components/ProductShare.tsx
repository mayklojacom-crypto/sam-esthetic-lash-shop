import { Share2 } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { toast } from 'sonner';

const origin = 'https://samestheticlash.shop';

export function ShareMeta({ name, description, path }: { name: string; description: string; path: string }) {
  const image = origin + '/share' + path + '.jpg';
  const summary = description.replace(/\s+/g, ' ').trim().slice(0, 165) || 'Confira ' + name + ' na Sam Esthetic.';
  return <Helmet>
    <title>{name + ' | Sam Esthetic'}</title>
    <link rel="canonical" href={origin + path} />
    <meta name="description" content={summary} />
    <meta property="og:type" content={path === '/vicya' ? 'website' : 'product'} />
    <meta property="og:title" content={name} />
    <meta property="og:description" content={summary} />
    <meta property="og:url" content={origin + path} />
    <meta property="og:image" content={image} />
    <meta property="og:image:alt" content={name} />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="800" />
    <meta property="og:image:height" content="800" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content={name} />
    <meta name="twitter:description" content={summary} />
    <meta name="twitter:image" content={image} />
    <meta name="twitter:image:alt" content={name} />
  </Helmet>;
}

export function ProductShare({ name, path, className, label = false }: {
  name: string; path: string; className: string; label?: boolean;
}) {
  async function share() {
    // Use a clean product address with a new preview version, never session or campaign parameters.
    const url = origin + path + '?foto=1';
    if (navigator.share) {
      try {
        await navigator.share({ title: name, url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link do produto copiado!');
    } catch {
      window.prompt('Copie o link do produto', url);
    }
  }
  return <button type="button" aria-label={'Compartilhar ' + name} title="Compartilhar produto"
    className={className} onClick={share}>
    <Share2 size={label ? 16 : 20} />{label && 'Compartilhar produto'}
  </button>;
}
