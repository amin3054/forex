module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Vazirmatn', 'Tahoma', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        canvas: '#0B1110',
        surface: '#111A18',
        raised: '#16211E',
        line: '#26332F',
        ink: '#EEF3F0',
        muted: '#9AA9A3',
        mint: '#65D6A2',
        amber: '#E5B45C',
        coral: '#E37B73',
      },
    },
  },
  plugins: [],
};
