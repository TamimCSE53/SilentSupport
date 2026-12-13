import { useEffect, useRef } from 'react';
import './Starfield.css';

export default function Starfield() {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    for (let i=0; i<160; i++) {
      const star = document.createElement('div');
      star.className = 'star';
      star.style.left = Math.random()*100+'%';
      star.style.top = Math.random()*100+'%';
      star.style.width = star.style.height = Math.random()*3+1+'px';
      star.style.setProperty('--dur', Math.random()*3+2+'s');
      star.style.setProperty('--delay', Math.random()*5+'s');
      el.appendChild(star);
    }
  }, []);
  return <div className="starfield" ref={ref}></div>;
}