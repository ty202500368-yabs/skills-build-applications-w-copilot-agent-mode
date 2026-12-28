import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isObjectIdString(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-fA-F]{24}$/.test(value);
}

function requestError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) {
    throw requestError('Activity input must be an object', 400);
  }

  const { userId, teamId, type, minutes } = input;

  if (
    !isObjectIdString(userId) ||
    !isObjectIdString(teamId) ||
    typeof type !== 'string' ||
    type.trim().length === 0 ||
    typeof minutes !== 'number' ||
    !Number.isFinite(minutes) ||
    minutes <= 0
  ) {
    throw requestError('Activity requires valid userId, teamId, type, and positive minutes', 400);
  }

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) {
    throw requestError('Activity user or team was not found', 404);
  }

  return Activity.create({
    user: user._id,
    team: team._id,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) {
    throw requestError('Team input must be an object', 400);
  }

  const { name, mascot } = input;
  const members = input.members === undefined ? [] : input.members;
  if (
    typeof name !== 'string' ||
    name.trim().length === 0 ||
    typeof mascot !== 'string' ||
    mascot.trim().length === 0 ||
    !Array.isArray(members) ||
    !members.every(isObjectIdString)
  ) {
    throw requestError('Team requires a name, mascot, and valid member IDs', 400);
  }

  return Team.create({ name, mascot, members });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().lean(),
    Activity.aggregate([{ $group: { _id: '$team', totalPoints: { $sum: '$points' } } }]),
  ]);
  const totalByTeam = new Map<string, number>();
  for (const total of totals) {
    totalByTeam.set(total._id.toString(), total.totalPoints);
  }

  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totalByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

function focusForActivityType(type: string): string | undefined {
  switch (type.toLowerCase()) {
    case 'run':
    case 'walk':
    case 'cycle':
      return 'endurance';
    case 'strength':
      return 'strength';
    default:
      return undefined;
  }
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw requestError('User was not found', 404);
  }

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  if (recentActivity) {
    const activityFocus = focusForActivityType(recentActivity.type);
    if (activityFocus) {
      const matchingWorkouts = await Workout.find({ focus: activityFocus }).sort({ title: 1 }).lean();
      if (matchingWorkouts.length > 0) {
        return matchingWorkouts.map((workout) => ({
          ...workout,
          reason: `Recommended based on your recent ${recentActivity.type} activity.`,
        }));
      }
    }
  }

  const goalWorkouts = await Workout.find({ focus: user.fitnessGoal }).sort({ title: 1 }).lean();
  return goalWorkouts.map((workout) => ({
    ...workout,
    reason: `Recommended to support your ${user.fitnessGoal} fitness goal.`,
  }));
}

export { User };
