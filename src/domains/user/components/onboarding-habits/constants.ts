/**
 * @module domains/user/components/onboarding-habits/constants
 */
import {
  IconCalendar,
  IconCalendarMonth,
  IconCalendarWeek,
  IconDeviceTv,
  IconDisc,
  IconFlame,
  IconHeart,
  IconMovie,
  IconMusic,
  IconSeedling,
  IconSparkles,
  IconWorld,
} from '@tabler/icons-react'

/** The questions, in order. Values are the ones the API stores. */
export const HABIT_QUESTIONS = [
  {
    name: 'frequency',
    label: 'How often do you watch?',
    options: [
      { value: 'daily', label: 'Daily', icon: IconCalendar },
      { value: 'weekly', label: 'Weekly', icon: IconCalendarWeek },
      { value: 'monthly', label: 'Monthly', icon: IconCalendarMonth },
    ],
  },
  {
    name: 'fanaticLevel',
    label: 'How big a fan are you?',
    options: [
      { value: 'low', label: 'Casual', icon: IconSeedling },
      { value: 'medium', label: 'Regular', icon: IconHeart },
      { value: 'high', label: 'Superfan', icon: IconFlame },
    ],
  },
  {
    name: 'preferredFormat',
    label: 'What do you watch most?',
    options: [
      { value: 'tv', label: 'TV', icon: IconDeviceTv },
      { value: 'movie', label: 'Movies', icon: IconMovie },
      { value: 'ova', label: 'OVA', icon: IconDisc },
      { value: 'ona', label: 'Web', icon: IconWorld },
      { value: 'special', label: 'Specials', icon: IconSparkles },
      { value: 'music', label: 'Music', icon: IconMusic },
    ],
  },
] as const
