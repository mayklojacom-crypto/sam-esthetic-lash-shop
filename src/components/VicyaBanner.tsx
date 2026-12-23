import { ArrowUpRight, BadgeCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import ResponsiveImage from './ResponsiveImage';
import './VicyaBanner.css';

export default function VicyaBanner() {
  return <Link to="/vicya" className="vic-banner">
    <div>
      <span><BadgeCheck size={15} /> Representante oficial</span>
      <strong>Henna <i>Vicya</i></strong>
      <span>Conheça a linha <ArrowUpRight size={16} /></span>
    </div>
    <ResponsiveImage src="/vicya/box.webp" width={720} height={720} alt="Kit profissional Vicya" priority />
  </Link>;
}
