export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { canvas:'rgb(var(--canvas)/<alpha-value>)', ink:'rgb(var(--ink)/<alpha-value>)', onink:'rgb(var(--onink)/<alpha-value>)', mute:'rgb(var(--mute)/<alpha-value>)', wine:'rgb(var(--wine)/<alpha-value>)', paper:'rgb(var(--paper)/<alpha-value>)', line:'rgb(var(--line)/<alpha-value>)' },
    fontFamily: { serif: ['Newsreader', 'Georgia', 'Times New Roman', 'serif'], sans: ['Hanken Grotesk', 'system-ui', 'Helvetica Neue', 'Arial', 'sans-serif'] },
  } },
  plugins: [],
};
