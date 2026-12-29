import { createRoot } from 'react-dom/client'
import { openCompany } from './persistence/company'
import { Airfield } from './ui/Airfield'

const root = createRoot(document.getElementById('root')!)
openCompany().then(company => root.render(<Airfield company={company} />))
