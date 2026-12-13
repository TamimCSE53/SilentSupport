import GlassCard from '../components/GlassCard';
import MoodChart from '../components/MoodChart';
export default function Profile() {
  const pseudonym = '@MysticFox42';
  const moodData = [{label:'M',value:3},{label:'T',value:4},{label:'W',value:2},{label:'T',value:5},{label:'F',value:3}];
  return (
    <section className="page-section">
      <h2 className="gradient-text">Your Profile</h2>
      <GlassCard><h3>{pseudonym}</h3><p>Your mood history:</p><MoodChart data={moodData} /></GlassCard>
    </section>
  );
}