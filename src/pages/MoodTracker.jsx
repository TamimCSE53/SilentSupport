import { useState } from 'react';
import GlassCard from '../components/GlassCard';
import MoodChart from '../components/MoodChart';
import './MoodTracker.css';

const moodOptions = ['😄 Happy', '😐 Neutral', '😟 Stressed', '😢 Sad'];

export default function MoodTracker() {
  const [moodLog, setMoodLog] = useState([
    { day:'Mon', value:4 }, { day:'Tue', value:3 }, { day:'Wed', value:5 }, { day:'Thu', value:2 }, { day:'Fri', value:4 }, { day:'Sat', value:3 }, { day:'Sun', value:5 },
  ]);

  const addMood = (mood) => {
    const values = { '😄 Happy':5, '😐 Neutral':3, '😟 Stressed':2, '😢 Sad':1 };
    const today = new Date().toLocaleDateString('en-US', {weekday:'short'});
    setMoodLog(prev => [...prev.slice(-6), { day:today, value: values[mood] || 3 }]);
  };

  return (
    <section className="page-section mood-section">
      <h2 className="gradient-text">Daily Mood Tracker</h2>
      <GlassCard className="mood-card">
        <div className="mood-selector">
          {moodOptions.map(m => (
            <button key={m} className="mood-btn" onClick={() => addMood(m)}>{m}</button>
          ))}
        </div>
      </GlassCard>
      <GlassCard className="mood-card">
        <MoodChart data={moodLog} />
      </GlassCard>
    </section>
  );
}