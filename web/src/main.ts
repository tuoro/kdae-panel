import './utils/theme'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import './styles/observe.css'
import './styles/nodes.css'
import './styles/shell.css'
import './styles/auth.css'
import './styles/overview.css'
import './styles/connections.css'
import './styles/config.css'
import './styles/system.css'
import { stopIosFocusZoom } from './ios-zoom'

stopIosFocusZoom(document.querySelector<HTMLMetaElement>('meta[name="viewport"]'), navigator)

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
