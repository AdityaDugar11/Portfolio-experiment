import approved from '../code-first-phase-05-8f-9/vite.config.mts'
import { resolve } from 'node:path'
const root=import.meta.dirname
export default {...approved,root,cacheDir:resolve(root,'dist/cache')}
