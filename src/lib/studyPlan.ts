// Week-by-week study plan. It is recomputed from current mastery every time the
// screen opens, which is how the plan "adjusts" as you improve.

import { addDays, daysBetween } from './streak';
import { Topic, TOPIC_IDS, TOPICS } from './types';

export interface PlanWeek {
  week: number;
  startDay: string;
  focus: Topic[];
  hours: number;
  tasks: string[];
}

export interface StudyPlan {
  weeksLeft: number;
  weeks: PlanWeek[];
  /** Total study hours needed per topic, for the summary bars. */
  topicHours: Record<Topic, number>;
}

/**
 * How much attention a topic needs: its exam weight, boosted when mastery is low.
 * A topic at 0% mastery needs 2× its weight; at 100% it still gets 0.3× for review.
 */
export function topicNeed(topic: Topic, mastery: number): number {
  return TOPICS[topic].weight * (0.3 + 1.7 * (1 - Math.max(0, Math.min(1, mastery))));
}

export function buildStudyPlan(
  today: string,
  examDay: string,
  hoursPerWeek: number,
  mastery: Record<Topic, number>,
): StudyPlan {
  const days = Math.max(0, daysBetween(today, examDay));
  const weeksLeft = Math.max(1, Math.ceil(days / 7));
  const needs = TOPIC_IDS.map((t) => ({ t, need: topicNeed(t, mastery[t] ?? 0) }));
  const totalNeed = needs.reduce((s, n) => s + n.need, 0);
  // Learning weeks are everything except the final review week (if there's more than one week).
  const learningWeeks = weeksLeft > 1 ? weeksLeft - 1 : 0;
  const learningHours = learningWeeks * hoursPerWeek;
  const topicHours = {} as Record<Topic, number>;
  needs.forEach((n) => (topicHours[n.t] = Math.round((learningHours * n.need) / totalNeed)));

  // Hand out weeks to topics, neediest first, roughly in proportion to need.
  const order = needs.slice().sort((a, b) => b.need - a.need);
  const weeks: PlanWeek[] = [];
  const budget = new Map(order.map((n) => [n.t, (learningWeeks * n.need) / totalNeed]));
  for (let w = 0; w < learningWeeks; w++) {
    // Each week focuses on the two topics with the most remaining budget.
    const focus = [...budget.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([t]) => t);
    focus.forEach((t) => budget.set(t, (budget.get(t) ?? 0) - 0.5));
    weeks.push({
      week: w + 1,
      startDay: addDays(today, w * 7),
      focus,
      hours: hoursPerWeek,
      tasks: tasksFor(focus, hoursPerWeek),
    });
  }
  weeks.push({
    week: weeksLeft,
    startDay: addDays(today, (weeksLeft - 1) * 7),
    focus: order.slice(0, 2).map((n) => n.t),
    hours: hoursPerWeek,
    tasks: [
      'Take 2 timed full exams (aim for 85%+)',
      'Review every missed question from those exams',
      'Weak-spot quiz every other day',
      'Flashcards: clear all due cards daily',
      'Light review the day before, then rest',
    ],
  });
  return { weeksLeft, weeks, topicHours };
}

function tasksFor(focus: Topic[], hours: number): string[] {
  const qs = Math.max(20, Math.round(hours * 15));
  const tasks = [
    `${qs} practice questions on ${focus.map((t) => TOPICS[t].short).join(' and ')}`,
    'Flashcards: clear due cards daily',
    'Daily challenge every day',
  ];
  if (focus.includes(3) || focus.includes(1)) tasks.push('20 subnetting drills (aim under 30s each)');
  if (focus.some((t) => t === 2 || t === 3 || t === 4 || t === 5)) tasks.push('1–2 guided labs in the simulator');
  tasks.push('One 25-question mixed quiz at the end of the week');
  return tasks;
}

