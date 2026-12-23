import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ProductShare, ShareMeta } from '@/components/ProductShare';
import { ArrowDown, ArrowLeft, ArrowUpRight, BadgeCheck, ChevronRight, MessageCircle, Play, Plus, ShoppingBag, X } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import ResponsiveImage from '@/components/ResponsiveImage';
import { useCart } from '@/contexts/CartContext';
import { track } from '@/lib/analytics';
import { formatBRL } from '@/lib/checkoutRules';
import { consultVicya, shades, vicyaProducts } from '@/lib/vicya';
import './Vicya.css';

const videos = [
  { id: 4, title: 'Por dentro da Professional Box', duration: '0:31', description: 'Conheça a henna, o fixador, o removedor e os acessórios do kit.' },
  { id: 5, title: 'Da mistura à aplicação', duration: '0:27', description: 'Veja o preparo no copinho e a aplicação com pincel nas sobrancelhas.' },
  { id: 0, title: 'O acabamento de perto', duration: '0:31', description: 'Acompanhe a definição do contorno e o resultado nas sobrancelhas.' },
];

const steps = [
  ['Prepare a mistura', 'Misture 1 pazinha de henna com 6 a 8 gotas de fixador até obter uma textura densa, parecida com a de ketchup.'],
  ['Ajuste a textura', 'Se preferir uma mistura mais fluida, adicione água aos poucos até chegar à consistência desejada.'],
  ['Deixe descansar', 'Aguarde cerca de 10 minutos antes da aplicação para que a mistura oxide e a pigmentação se desenvolva.'],
  ['Aplique e acompanhe', 'Depois de aplicar, deixe agir de 5 a 15 minutos. Observe a pigmentação e ajuste o tempo ao efeito que a cliente deseja.'],
];
const times = [
  [5, 'Suave', 'Pigmentação delicada e natural na pele e nos pelos.'],
  [10, 'Intermediário', 'Pigmentação intermediária para um olhar mais definido.'],
  [15, 'Intenso', 'Pigmentação intensa para sobrancelhas mais marcantes.'],
] as const;

function Contact({ message, children, className = '', label }: {
  message: string; children: ReactNode; className?: string; label?: string;
}) {
  return <a className={className} aria-label={label} href={message} target="_blank" rel="noopener noreferrer"
    onClick={() => track.whatsappContact('vicya', 'contact')}>{children}</a>;
}

function Film({ index, hero = false }: { index: number; hero?: boolean }) {
  const video = videos[index];
  return <Dialog.Root>
    <Dialog.Trigger className={hero ? 'v-watch' : 'v-film'} aria-label={'Assistir a ' + video.title}>
      {!hero && <ResponsiveImage width={576} height={1024} src={'/vicya/poster-' + video.id + '.webp'} alt="" />}
      <span className="v-play"><Play size={15} fill="currentColor" strokeWidth={1.3}/></span>
      {hero ? 'Ver vídeo do kit' : <><span>{video.title}</span><small>{video.duration}</small></>}
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="v-overlay"/>
      <Dialog.Content className="v-modal v-cinema">
        <Dialog.Title>{video.title}</Dialog.Title>
        <Dialog.Description className="sr-only">{video.description} Vídeo sem áudio.</Dialog.Description>
        <video autoPlay muted controls playsInline poster={'/vicya/poster-' + video.id + '.webp'} src={'/vicya/filme-' + video.id + '.mp4'} />
        <Dialog.Close aria-label="Fechar vídeo" className="v-close"><X size={20}/></Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}

function Product({ product }: { product: typeof vicyaProducts[number] }) {
  const { item } = useParams();
  const navigate = useNavigate();
  const path = '/vicya/' + product.id;
  const [shade, setShade] = useState<typeof shades[number]>();
  const henna = product.id === 'henna';
  const picture = '/vicya/' + (henna ? shade?.id || 'medio' : product.id) + '.webp';
  const inquiry = consultVicya(product.name, shade?.name);
  return <article>
    <Dialog.Root open={item === product.id}
      onOpenChange={open => navigate(open ? path : '/vicya', { replace: true, preventScrollReset: true })}>
      <Dialog.Trigger className="v-tile" aria-label={'Ver detalhes de ' + product.name}>
        <ResponsiveImage width={720} height={720} src={picture} alt=""/>
        <span><Plus size={18}/></span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="v-overlay"/>
        <Dialog.Content className="v-modal">
          <Dialog.Close aria-label="Fechar detalhes" className="v-close"><X size={20}/></Dialog.Close>
          <ResponsiveImage src={picture} width={720} height={720} alt={shade?.name || product.name} />
          <div className="v-detail">
            <span className="v-kicker">Vicya · {product.label}</span>
            <Dialog.Title>{product.name}</Dialog.Title>
            <Dialog.Description>{product.description}</Dialog.Description>
            {henna && <fieldset><legend>Tom para consulta</legend>
              <div>{shades.map(tone => <button key={tone.id} aria-pressed={tone.id === shade?.id}
                onClick={() => setShade(shade === tone ? undefined : tone)}>
                <i style={{backgroundColor:tone.color}}/>{tone.name}
              </button>)}</div>
            </fieldset>}
            <p className="v-price">Preço sugerido <strong>{formatBRL(product.price)}</strong></p>
            <Contact className="v-action" message={inquiry}><MessageCircle size={18}/> Consultar pelo WhatsApp</Contact>
            <ProductShare name={product.name + ' Vicya'} path={path} label
              className="mt-2 w-full flex items-center justify-center gap-2 text-sm font-medium min-h-11" />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
      <span className="v-label">{shade?.name || product.label}</span>
      <h3>{product.name}</h3>
      <p>{formatBRL(product.price)}</p>
      <Contact className="v-query" message={inquiry} label={'Consultar estoque de ' + product.name + ' pelo WhatsApp'}>
        <MessageCircle size={16}/> Consultar estoque
      </Contact>
    </Dialog.Root>
  </article>;
}

function Guide() {
  const [effect, setEffect] = useState(0);
  return <section className="v-guide" id="preparo">
    <div className="v-width">
      <div className="v-photo"><ResponsiveImage src="/vicya/detalhes.webp" width={800} height={1198} alt="Pazinha, copinho, henna e fixador no interior do kit Vicya"/></div>
      <div>
        <p className="v-kicker">Guia profissional</p>
        <h2>Preparo e <i>aplicação</i></h2>
        <ol>{steps.map(([title,text],i) => <li key={title}>
          <span aria-hidden="true">0{i+1}</span><div><h3>{title}</h3><p>{text}</p></div>
        </li>)}</ol>
        <div className="v-times" role="group" aria-label="Tempo de ação após a aplicação">
          {times.map(([time,name], i) => <button key={time} aria-pressed={effect === i} onClick={() => setEffect(i)}>
            <b>{time} min</b>{name}
          </button>)}
        </div>
        <p aria-live="polite" className="v-result">{times[effect][2]}</p>
        <p className="v-tip"><b>Dica Vicya</b> Combine a intensidade com a cliente antes de começar. Acompanhe a cor durante a pausa e siga as instruções da embalagem.</p>
      </div>
    </div>
  </section>;
}

export default function Vicya() {
  const { totalItems } = useCart();
  const { item } = useParams();
  const selected = vicyaProducts.find(p => p.id === item);
  useEffect(() => {
    const section = document.getElementById(window.location.hash.slice(1));
    if (section) section.scrollIntoView();
    else window.scrollTo(0,0);
  }, []);
  return <div className="vicya">
    <ShareMeta path={selected ? '/vicya/' + selected.id : '/vicya'}
      name={selected ? selected.name + ' Vicya' : 'Henna Vicya em Goiânia'}
      description={selected?.description || 'Conheça a linha profissional, os tons de henna e o guia de aplicação com a Sam Esthetic, representante oficial Vicya.'} />
    <div className="v-strip"><BadgeCheck size={16}/> Sam Esthetic <span>·</span> Representante oficial Vicya</div>
    <header className="v-head">
      <nav className="v-width" aria-label="Navegação Vicya">
        <Link to="/"><ArrowLeft size={17}/> Loja Sam</Link>
        <div className="v-brand">VICYA<small>Professional</small></div>
        <div><a href="#linha">Produtos</a><a href="#preparo">Guia de uso</a>
          <Link to="/carrinho" aria-label={'Carrinho, ' + totalItems + ' itens'}><ShoppingBag size={21} strokeWidth={1.55}/>{totalItems || ''}</Link>
        </div>
      </nav>
    </header>
    <main>
      <section className="v-hero">
        <ResponsiveImage className="v-cover" src="/vicya/capa.webp" srcSet="/vicya/capa-mobile.webp 900w, /vicya/capa.webp 1750w" sizes="(max-width: 760px) 100vw, 62vw"
          width={1750} height={1167} priority alt="Professional Box Vicya aberta sobre o mármore, com henna e acessórios"/>
        <div className="v-width">
          <p className="v-kicker">Design de sobrancelhas</p>
          <h1>Henna <i>Vicya</i></h1>
          <p>Do natural ao marcante, escolha o tom e a intensidade para cada olhar.</p>
          <div className="v-actions">
            <a href="#linha" className="v-action">Ver produtos <ArrowDown size={17}/></a>
            <Film index={0} hero/>
          </div>
        </div>
      </section>
      <section id="linha" className="v-width v-section">
        <div className="v-intro">
          <h2>A linha <i>profissional</i></h2>
          <p>Preços sugeridos pela Vicya.<br/>Consulte o estoque com a Sam pelo WhatsApp.</p>
        </div>
        <div className="v-products">{vicyaProducts.map(p => <Product key={p.id} product={p}/>)}</div>
        <a className="v-guide-link" href="#preparo">Como preparar e aplicar a henna <ChevronRight size={16}/></a>
      </section>
      <Guide/>
      <section className="v-width v-section">
        <div className="v-intro"><h2>Vicya <i>na prática</i></h2></div>
        <div className="v-films">{videos.map((v,i)=><Film key={v.id} index={i}/>)}</div>
      </section>
      <section className="v-business">
        <ResponsiveImage src="/vicya/linha.webp" width={900} height={600} alt="Embalagens da linha Vicya Professional"/>
        <div><p className="v-kicker">Compras em quantidade</p>
          <h2>Para seu estúdio <i>ou loja</i></h2>
          <p>Fale com a Sam sobre os tons, as quantidades e a entrega em Goiânia e Aparecida de Goiânia.</p>
          <Contact message={consultVicya()} className="v-action">Falar com a Sam <ArrowUpRight size={18}/></Contact>
        </div>
      </section>
    </main>
    <footer className="v-width">
      <Link to="/"><ArrowLeft size={16}/> Voltar à Sam Esthetic</Link>
      <Link to="/entrega">Entregas</Link>
      <Link to="/privacidade">Privacidade</Link>
    </footer>
  </div>;
}
