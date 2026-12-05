import DefaultTheme from 'vitepress/theme'
import './custom.css'
import RecentUpdates from './RecentUpdates.vue'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('RecentUpdates', RecentUpdates)
  }
}
