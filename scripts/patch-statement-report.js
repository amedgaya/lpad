const fs = require('fs')
const path = require('path')

const createPath = path.join(__dirname, '..', 'client', 'src', 'pages', 'CreateStatementReport.jsx')
const listPath = path.join(__dirname, '..', 'client', 'src', 'pages', 'StatementReports.jsx')

let create = fs.readFileSync(createPath, 'utf8')
create = create
  .replace(/function CreateIncidentReport/g, 'function CreateStatementReport')
  .replace(/export default CreateIncidentReport/g, 'export default CreateStatementReport')
  .replace(/return `IR-\$\{now\.getFullYear\(\)\}-\$\{Math\.floor\(10000 \+ Math\.random\(\) \* 90000\)\}`/,
    'return `SR-${now.getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`')
  .replace(/String\(text \|\| 'IR-0000'\)/g, "String(text || 'SR-0000')")
  .replace(/\/api\/incident-reports/g, '/api/statement-reports')
  .replace(/incident-report/g, 'statement-report')
  .replace(/\/dashboard\/reports\/incidents/g, '/dashboard/reports/statements')
  .replace(/incident_details/g, 'statement_text')
  .replace(/RESMİ OLAY VE KANIT RAPORU/g, 'RESMİ İFADE RAPORU')
  .replace(/OLAY VE KANIT RAPORU/g, 'İFADE RAPORU')
  .replace(/Olay Detayları/g, 'İfade Metni')
  .replace(/Olayın detayları/g, 'Kişinin ifadesi')
  .replace(/İlgili Kişiler/g, 'İfade Veren Kişi')
  .replace(/arrest_made: false,\n  related_arrest_id: ''/g, "statement_role: 'witness'")
  .replace(/const \[arrestReports, setArrestReports\]/g, 'const [knownSuspects, setKnownSuspects]')
  .replace(/arrestReportsResponse/g, 'arrestReportsForMatch')
  .replace(/setArrestReports\(arrestReportsForMatch\.data \|\| \[\]\)/g,
    "setKnownSuspects(buildKnownSuspects(arrestReportsForMatch.data || []))")

if (!create.includes('buildKnownSuspects')) {
  create = create.replace(
    "import html2canvas from 'html2canvas'",
    "import html2canvas from 'html2canvas'\nimport { buildKnownSuspects, filterKnownSuspectMatches } from '../utils/knownSuspects'"
  )
}

fs.writeFileSync(createPath, create)

let list = fs.readFileSync(listPath, 'utf8')
list = list
  .replace(/function IncidentReports/g, 'function StatementReports')
  .replace(/export default IncidentReports/g, 'export default StatementReports')
  .replace(/\/api\/incident-reports/g, '/api/statement-reports')
  .replace(/\/dashboard\/reports\/incidents/g, '/dashboard/reports/statements')
  .replace(/Olay Raporları/g, 'İfade Raporları')
  .replace(/Olay Raporu/g, 'İfade Raporu')
  .replace(/OLAY/g, 'İFADE')
  .replace(/incident_details/g, 'statement_text')
  .replace(/incident-report/g, 'statement-report')

fs.writeFileSync(listPath, list)
console.log('Patched statement report pages')
