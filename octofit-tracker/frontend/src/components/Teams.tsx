import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Team = {
  name: string;
  members: string[];
};

const loadTeams = () =>
  getJson<{ teams?: Team[] }>('/api/teams').then((data) => data.teams ?? []);

export default function Teams() {
  return (
    <CapabilityCard<Team>
      title="Teams"
      description="Manage teams and members."
      loadItems={loadTeams}
      emptyText="No teams found."
      renderItem={(team) => (
        <span>{team.name} - {team.members.length} members</span>
      )}
    />
  );
}
