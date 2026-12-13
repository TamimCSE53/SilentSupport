import './FloatingOrbs.css';

const orbs = [
  { color: 'rgba(52, 179, 153, 0.25)', top: '10%', left: '78%', dur: '24s', delay: '0s', tx1: '50px', ty1: '25px', tx2: '-35px', ty2: '-45px', tx3: '25px', ty3: '18px', size: '380px' },
  { color: 'rgba(212, 122, 85, 0.18)', top: '62%', left: '8%', dur: '28s', delay: '2s', tx1: '-45px', ty1: '-35px', tx2: '50px', ty2: '25px', tx3: '-20px', ty3: '-25px', size: '330px' },
  { color: 'rgba(76, 134, 168, 0.2)', top: '76%', left: '74%', dur: '26s', delay: '4s', tx1: '60px', ty1: '-18px', tx2: '-25px', ty2: '35px', tx3: '40px', ty3: '-10px', size: '300px' },
];

export default function FloatingOrbs() {
  return (
    <div className="floating-orbs">
      {orbs.map((o, i) => (
        <div
          key={i}
          className="orb"
          style={{
            background: o.color,
            width: o.size,
            height: o.size,
            top: o.top,
            left: o.left,
            '--dur': o.dur,
            '--delay': o.delay,
            '--tx1': o.tx1,
            '--ty1': o.ty1,
            '--tx2': o.tx2,
            '--ty2': o.ty2,
            '--tx3': o.tx3,
            '--ty3': o.ty3,
          }}
        />
      ))}
    </div>
  );
}
