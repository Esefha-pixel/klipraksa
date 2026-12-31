import { SocialAccount, WatermarkConfig } from '../types/clipper';
import creatorAvatar from '../assets/images/creator_studio_avatar_1798700665419.jpg';

export const INITIAL_CONNECTED_ACCOUNTS: SocialAccount[] = [
  {
    id: 'tiktok',
    name: 'TikTok Creator',
    username: '@kanal_resmi',
    avatarUrl: creatorAvatar.src,
    connected: true,
    followers: '142.8K Pengikut',
    platformName: 'TikTok'
  },
  {
    id: 'instagram',
    name: 'Instagram Reels',
    username: '@shorts_harian',
    avatarUrl: creatorAvatar.src,
    connected: true,
    followers: '88.4K Pengikut',
    platformName: 'Instagram Reels'
  },
  {
    id: 'facebookReels',
    name: 'Facebook Reels',
    username: 'Studio Klip Resmi',
    avatarUrl: creatorAvatar.src,
    connected: true,
    followers: '105.2K Pengikut',
    platformName: 'Facebook Reels'
  },
  {
    id: 'youtubeShorts',
    name: 'YouTube Shorts ID',
    username: 'Kanal Kreator ID',
    avatarUrl: creatorAvatar.src,
    connected: true,
    followers: '215K Subscribers',
    platformName: 'YouTube Shorts'
  },
  {
    id: 'twitter',
    name: 'X / Twitter Video',
    username: '@kanal_resmi',
    avatarUrl: creatorAvatar.src,
    connected: false,
    followers: '24.1K Pengikut',
    platformName: 'X (Twitter)'
  }
];

export const DEFAULT_WATERMARK_CONFIG: WatermarkConfig = {
  text: '@kanal_resmi',
  position: 'top-right',
  scale: 100,
  opacity: 90,
  style: 'glass',
  textColor: '#FFFFFF',
  backgroundColor: '#18181B',
  showIcon: true,
  platformIcon: 'all'
};
