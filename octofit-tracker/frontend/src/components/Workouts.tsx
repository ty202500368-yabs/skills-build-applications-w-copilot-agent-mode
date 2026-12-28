import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type WorkoutSuggestion = {
  title: string;
  reason: string;
};

const loadSuggestions = () =>
  getJson<{ suggestions?: WorkoutSuggestion[] }>('/api/workouts/suggestions/mona%40example.com')
    .then((data) => data.suggestions ?? []);

export default function Workouts() {
  return (
    <CapabilityCard<WorkoutSuggestion>
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      loadItems={loadSuggestions}
      emptyText="No workout suggestions found."
      renderItem={(workout) => (
        <span>{workout.title} - {workout.reason}</span>
      )}
    />
  );
}
