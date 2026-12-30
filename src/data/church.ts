export const WHATSAPP_URL = 'https://wa.me/918682040383';
export const WHATSAPP_CHANNEL_URL = 'https://whatsapp.com/channel/0029Vb8tKSg3rZZVjUkr3s2M';
export const YOUTUBE_URL = 'https://www.youtube.com/@joshuagnanasekar';
export const BLOG_URL = 'https://pilgrimechoes.blogspot.com/';
export const PHONE = '8682040383';
export const EMAIL = 'joshuagnanasekar@gmail.com';

export interface Meeting {
  /** Name of its calendar file. */
  id: string;
  /** 0 = Sunday. */
  weekday: number;
  day: string;
  time: string;
  title: string;
  description: string;
}
export interface Assembly {
  tab: string;
  name: string;
  area: string;
  summary: string;
  meetings: Meeting[];
}

export const ASSEMBLIES: Assembly[] = [
  {
    tab: 'Neelankarai (ECR)',
    name: 'Neelankarai Christian Assembly',
    area: 'ECR',
    summary: 'Neelankarai (ECR) • Sun 9:30 AM • Tap for Timings',
    meetings: [
      {
        id: 'ecr_sunday',
        weekday: 0,
        day: "Every Sunday (Lord's Day)",
        time: '9:30 AM',
        title: 'Sunday Service',
        description: "Corporate worship, pastoral prayer, and ministry of God's Word.",
      },
      {
        id: 'ecr_bible_study',
        weekday: 6,
        day: 'Every Saturday',
        time: '7:30 PM',
        title: 'Bible Study',
        description: 'Expository scripture examination and discipleship.',
      },
      {
        id: 'ecr_sisters_prayer',
        weekday: 5,
        day: 'Every Friday',
        time: '11:00 AM',
        title: 'Sister’s Prayer',
        description: "United intercession and women's prayer fellowship.",
      },
    ],
  },
  {
    tab: 'Kannagi Nagar (OMR)',
    name: 'Kannagi Nagar Christian Assembly',
    area: 'OMR',
    summary: 'Kannagi Nagar (OMR) • Sun 6:30 AM & 5 PM • Tap for Timings',
    meetings: [
      {
        id: 'omr_morning',
        weekday: 0,
        day: 'Every Sunday Morning',
        time: '6:30 AM',
        title: 'Morning Service',
        description: 'Early corporate praise, thanksgiving, and preaching.',
      },
      {
        id: 'omr_evening',
        weekday: 0,
        day: 'Every Sunday Evening',
        time: '5:00 PM',
        title: 'Evening Service',
        description: 'Evening worship and gospel message.',
      },
      {
        id: 'omr_bible_study',
        weekday: 5,
        day: 'Every Friday',
        time: '7:00 PM',
        title: 'Bible Study',
        description: 'Systematic biblical study and equipping believers.',
      },
      {
        id: 'omr_prayer',
        weekday: 4,
        day: 'Every Thursday',
        time: '7:00 PM',
        title: 'Prayer Meeting',
        description: 'United intercession for families, church, and society.',
      },
    ],
  },
];
