import { BookOpen, GitFork, Hourglass, ScrollText, Swords, UsersRound } from 'lucide-react'
import dmNotes from '../assets/images/dm-notes.jpg'
import encounterTracker from '../assets/images/encounter-tracker.jpg'
import flowcharts from '../assets/images/flowcharts.jpg'
import playerTracker from '../assets/images/player-tracker.jpg'
import storyTracker from '../assets/images/story-tracker.jpg'
import timeline from '../assets/images/timeline.jpg'
import type { DashboardCardProps } from '../types/dashboard'

export const dashboardCards = [
  { title: 'Player Tracker', image: playerTracker, route: '/player-tracker', icon: UsersRound },
  { title: 'Story Tracker', image: storyTracker, route: '/story-tracker', icon: BookOpen },
  { title: 'Encounter Tracker', image: encounterTracker, route: '/encounter-tracker', icon: Swords },
  { title: 'DM Notes', image: dmNotes, route: '/dm-notes', icon: ScrollText },
  { title: 'Timeline', image: timeline, route: '/timeline', icon: Hourglass },
  { title: 'Flowcharts', image: flowcharts, route: '/flowcharts', icon: GitFork },
] satisfies readonly DashboardCardProps[]
