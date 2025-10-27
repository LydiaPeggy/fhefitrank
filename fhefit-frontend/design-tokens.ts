import crypto from 'crypto';

// Calculate deterministic seed
const projectName = "FHEFitRank";
const network = "sepolia";
const yearMonth = "202510";
const contractName = "FHEFitRank.sol";
const seedString = `${projectName}${network}${yearMonth}${contractName}`;
const seed = crypto.createHash('sha256').update(seedString).digest('hex');

// Seed number for selection
const seedNum = parseInt(seed.substring(0, 8), 16);

// Design system: Glassmorphism (index 1)
// Color scheme: C group - Green/Lime/Yellow (health & fitness theme)
// Typography: Sans-Serif (Inter) - 1.25
// Layout: Tabs (top navigation)

export const designTokens = {
  system: 'Glassmorphism',
  seed: seed,
  seedNum: seedNum,
  
  colors: {
    light: {
      primary: '#10B981',      // Green
      primaryHover: '#059669',
      secondary: '#84CC16',    // Lime
      secondaryHover: '#65A30D',
      accent: '#EAB308',       // Yellow
      accentHover: '#CA8A04',
      background: '#FFFFFF',
      surface: '#F8FAFC',
      surfaceGlass: 'rgba(255, 255, 255, 0.7)',
      text: '#0F172A',
      textSecondary: '#64748B',
      border: '#E2E8F0',
      success: '#10B981',
      warning: '#EAB308',
      error: '#EF4444',
      info: '#3B82F6',
    },
    dark: {
      primary: '#34D399',      // Lighter green for dark mode
      primaryHover: '#10B981',
      secondary: '#A3E635',    // Lighter lime
      secondaryHover: '#84CC16',
      accent: '#FCD34D',       // Lighter yellow
      accentHover: '#EAB308',
      background: '#0F172A',
      surface: '#1E293B',
      surfaceGlass: 'rgba(30, 41, 59, 0.7)',
      text: '#F8FAFC',
      textSecondary: '#94A3B8',
      border: '#334155',
      success: '#34D399',
      warning: '#FCD34D',
      error: '#F87171',
      info: '#60A5FA',
    },
  },
  
  typography: {
    fontFamily: {
      sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      mono: ['JetBrains Mono', 'Consolas', 'monospace'],
    },
    scale: 1.25,
    sizes: {
      xs: '0.75rem',     // 12px
      sm: '0.875rem',    // 14px
      base: '1rem',      // 16px
      lg: '1.25rem',     // 20px
      xl: '1.563rem',    // 25px
      '2xl': '1.953rem', // 31px
      '3xl': '2.441rem', // 39px
      '4xl': '3.052rem', // 49px
    },
    weights: {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
  },
  
  spacing: {
    unit: 8,
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
    '2xl': '48px',
    '3xl': '64px',
  },
  
  borderRadius: {
    sm: '4px',
    md: '8px',
    lg: '12px',
    xl: '16px',
    '2xl': '24px',
    full: '9999px',
  },
  
  shadows: {
    sm: '0 1px 2px rgba(0, 0, 0, 0.05)',
    md: '0 4px 6px rgba(0, 0, 0, 0.1)',
    lg: '0 10px 15px rgba(0, 0, 0, 0.15)',
    xl: '0 20px 25px rgba(0, 0, 0, 0.2)',
    glass: '0 8px 32px rgba(0, 0, 0, 0.1)',
  },
  
  glassmorphism: {
    blur: '10px',
    opacity: 0.7,
    border: '1px solid rgba(255, 255, 255, 0.18)',
  },
  
  transitions: {
    duration: {
      fast: '100ms',
      normal: '200ms',
      slow: '300ms',
    },
    easing: {
      default: 'cubic-bezier(0.4, 0, 0.2, 1)',
      in: 'cubic-bezier(0.4, 0, 1, 1)',
      out: 'cubic-bezier(0, 0, 0.2, 1)',
      inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    },
  },
  
  layout: 'tabs',
  
  density: {
    compact: {
      padding: { 
        sm: '4px 8px', 
        md: '8px 16px', 
        lg: '12px 24px' 
      },
      gap: '8px',
    },
    comfortable: {
      padding: { 
        sm: '8px 16px', 
        md: '16px 24px', 
        lg: '20px 32px' 
      },
      gap: '16px',
    },
  },

  breakpoints: {
    mobile: '0px',      // < 768px
    tablet: '768px',    // 768px - 1024px
    desktop: '1024px',  // > 1024px
  },
};

export type DesignTokens = typeof designTokens;


