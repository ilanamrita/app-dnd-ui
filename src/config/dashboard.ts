import { BookOpen, GitFork, Hourglass, ScrollText, Swords, UserRound, UsersRound } from 'lucide-react'
import dmNotes from '../assets/images/dm-notes.jpg'
import encounterTracker from '../assets/images/encounter-tracker.jpg'
import flowcharts from '../assets/images/flowcharts.jpg'
import playerTracker from '../assets/images/player-tracker.jpg'
import storyTracker from '../assets/images/story-tracker.jpg'
import timeline from '../assets/images/timeline.jpg'
import type { DashboardCardProps } from '../types/dashboard'
import type { UserType } from '../types/session'

interface DashboardSection extends DashboardCardProps {
  userType?: UserType
}

export const dashboardCards: readonly DashboardSection[] = [
  { title: 'Player Tracker', image: playerTracker, route: '/player-tracker', icon: UsersRound, userType: 'dm' },
  { title: 'Story Tracker', image: storyTracker, route: '/story-tracker', icon: BookOpen, userType: 'dm' },
  { title: 'Encounter Tracker', image: encounterTracker, route: '/encounter-tracker', icon: Swords, userType: 'dm' },
  { title: 'DM Notes', image: dmNotes, route: '/dm-notes', icon: ScrollText, userType: 'dm' },
  { title: 'My Character', image: playerTracker, route: '/my-character', icon: UserRound, userType: 'player' },
  { title: 'Campaign Journal', image: storyTracker, route: '/campaign-journal', icon: BookOpen, userType: 'player' },
  { title: 'Timeline', image: timeline, route: '/timeline', icon: Hourglass },
  { title: 'Flowcharts', image: flowcharts, route: '/flowcharts', icon: GitFork, userType: 'dm' },
]
