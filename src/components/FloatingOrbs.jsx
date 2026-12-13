import './FloatingOrbs.css';

const orbs = [
  { color: '#6C5CE7', top:'10%', left:'80%', dur:'22s', delay:'0s', tx1:'60px', ty1:'30px', tx2:'-40px', ty2:'-50px', tx3:'30px', ty3:'20px', size:'400px' },
  { color: '#FD79A8', top:'60%', left:'10%', dur:'26s', delay:'2s', tx1:'-50px', ty1:'-40px', tx2:'60px', ty2:'30px', tx3:'-20px', ty3:'-30px', size:'350px' },
  { color: '#00B894', top:'80%', left:'75%', dur:'24s', delay:'4s', tx1:'70px', ty1:'-20px', tx2:'-30px', ty2:'40px', tx3:'50px', ty3:'-10px', size:'300px' },
];

export default function FloatingOrbs() {
  return (
    <div className="floating-orbs">
      {orbs.map((o,i) => (
        <div key={i} className="orb" style={{
          background: o.color, width: o.size, height: o.size,
          top: o.top, left: o.left,
          '--dur': o.dur, '--delay': o.delay,
          '--tx1': o.tx1, '--ty1': o.ty1,
          '--tx2': o.tx2, '--ty2': o.ty2,
          '--tx3': o.tx3, '--ty3': o.ty3,
        }} />
      ))}
    </div>
  );
}