export const themes = {
  light: {
    // Backgrounds
    bg: {
      primary: '#FFFFFF',
      secondary: '#F5F5F5',
      search: '#F0E6F6',
      card: '#FFFFFF',
      hover: '#F9F9F9',
    },
    // Text colors
    text: {
      primary: '#1A1A1A',
      secondary: '#6B6B6B',
      muted: '#999999',
      accent: '#7C3AED',
      brand: '#b91c1c',
    },
    // Border colors
    border: {
      default: '#E5E5E5',
      accent: '#b91c1c',
    },
    // Badge/Button colors
    badge: {
      bg: '#000000',
      text: '#FFFFFF',
      inactive: '#F5F5F5',
      inactiveText: '#6B6B6B',
    },
    // Icon colors
    icon: {
      primary: '#b91c1c',
      secondary: '#6B6B6B',
    },
    // Unread indicator
    unread: {
      dot: '#b91c1c',
      bg: 'transparent',
    },
  },
  dark: {
    // Backgrounds
    bg: {
      primary: '#0A0A0A',
      secondary: '#141414',
      search: 'rgba(255, 192, 203, 0.1)',
      card: '#1A1A1A',
      hover: '#252525',
    },
    // Text colors
    text: {
      primary: '#FFFFFF',
      secondary: '#B3B3B3',
      muted: '#666666',
      accent: '#dc2626',
      brand: '#dc2626',
    },
    // Border colors
    border: {
      default: '#2A2A2A',
      accent: '#dc2626',
    },
    // Badge/Button colors
    badge: {
      bg: '#dc2626',
      text: '#FFFFFF',
      inactive: '#2A2A2A',
      inactiveText: '#B3B3B3',
    },
    // Icon colors
    icon: {
      primary: '#dc2626',
      secondary: '#B3B3B3',
    },
    // Unread indicator
    unread: {
      dot: '#dc2626',
      bg: 'transparent',
    },
  },
};

export type Theme = typeof themes.light;
