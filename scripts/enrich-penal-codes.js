const fs = require('fs')
const path = require('path')

const file = path.join(__dirname, '..', 'docs', 'ceza-kanunu.json')
const list = JSON.parse(fs.readFileSync(file, 'utf8'))

const defaults = {
  'PC-187': { severity: 10, fine_min: 50000, fine_max: 100000, jail_months_min: 300, jail_months_max: 600 },
  'PC-192': { severity: 9, fine_min: 25000, fine_max: 50000, jail_months_min: 48, jail_months_max: 120 },
  'PC-203': { severity: 8, fine_min: 15000, fine_max: 35000, jail_months_min: 36, jail_months_max: 96 },
  'PC-207': { severity: 9, fine_min: 30000, fine_max: 60000, jail_months_min: 84, jail_months_max: 180 },
  'PC-211': { severity: 8, fine_min: 10000, fine_max: 25000, jail_months_min: 24, jail_months_max: 84 },
  'PC-215': { severity: 8, fine_min: 12000, fine_max: 28000, jail_months_min: 36, jail_months_max: 96 },
  'PC-220': { severity: 8, fine_min: 15000, fine_max: 30000, jail_months_min: 24, jail_months_max: 72 },
  'PC-240': { severity: 4, fine_min: 1000, fine_max: 5000, jail_months_min: 3, jail_months_max: 12 },
  'PC-242': { severity: 4, fine_min: 1000, fine_max: 5000, jail_months_min: 3, jail_months_max: 12 },
  'PC-243(d)': { severity: 6, fine_min: 5000, fine_max: 15000, jail_months_min: 12, jail_months_max: 36 },
  'PC-245(a)(1)': { severity: 8, fine_min: 10000, fine_max: 30000, jail_months_min: 24, jail_months_max: 72 },
  'PC-245(a)(4)': { severity: 7, fine_min: 8000, fine_max: 20000, jail_months_min: 18, jail_months_max: 48 },
  'PC-246': { severity: 8, fine_min: 12000, fine_max: 28000, jail_months_min: 24, jail_months_max: 60 },
  'PC-261': { severity: 10, fine_min: 40000, fine_max: 80000, jail_months_min: 96, jail_months_max: 240 },
  'PC-273.5': { severity: 6, fine_min: 5000, fine_max: 15000, jail_months_min: 12, jail_months_max: 36 },
  'PC-273a': { severity: 7, fine_min: 8000, fine_max: 20000, jail_months_min: 18, jail_months_max: 48 },
  'PC-288': { severity: 10, fine_min: 50000, fine_max: 100000, jail_months_min: 120, jail_months_max: 300 },
  'PC-29800': { severity: 7, fine_min: 10000, fine_max: 25000, jail_months_min: 24, jail_months_max: 60 },
  'PC-30305': { severity: 5, fine_min: 3000, fine_max: 10000, jail_months_min: 6, jail_months_max: 24 },
  'PC-314': { severity: 3, fine_min: 500, fine_max: 2000, jail_months_min: 0, jail_months_max: 6 },
  'PC-368': { severity: 7, fine_min: 8000, fine_max: 20000, jail_months_min: 24, jail_months_max: 60 },
  'PC-417': { severity: 5, fine_min: 2500, fine_max: 8000, jail_months_min: 6, jail_months_max: 18 },
  'PC-422': { severity: 6, fine_min: 5000, fine_max: 15000, jail_months_min: 12, jail_months_max: 36 },
  'PC-451': { severity: 8, fine_min: 15000, fine_max: 40000, jail_months_min: 36, jail_months_max: 96 },
  'PC-459': { severity: 7, fine_min: 8000, fine_max: 20000, jail_months_min: 18, jail_months_max: 48 },
  'PC-470': { severity: 5, fine_min: 3000, fine_max: 12000, jail_months_min: 6, jail_months_max: 24 },
  'PC-484': { severity: 4, fine_min: 1000, fine_max: 5000, jail_months_min: 3, jail_months_max: 12 },
  'PC-487': { severity: 6, fine_min: 5000, fine_max: 15000, jail_months_min: 12, jail_months_max: 36 },
  'PC-488': { severity: 3, fine_min: 500, fine_max: 2000, jail_months_min: 0, jail_months_max: 6 },
  'PC-496(a)': { severity: 5, fine_min: 2500, fine_max: 10000, jail_months_min: 6, jail_months_max: 24 },
  'PC-503': { severity: 6, fine_min: 5000, fine_max: 18000, jail_months_min: 12, jail_months_max: 36 },
  'PC-5150': { severity: 1, fine_min: 0, fine_max: 0, jail_months_min: 0, jail_months_max: 0 },
  'PC-529': { severity: 4, fine_min: 1500, fine_max: 6000, jail_months_min: 3, jail_months_max: 12 },
  'PC-530.5': { severity: 5, fine_min: 3000, fine_max: 12000, jail_months_min: 6, jail_months_max: 24 },
  'PC-594': { severity: 4, fine_min: 1000, fine_max: 5000, jail_months_min: 3, jail_months_max: 12 },
  'PC-602': { severity: 3, fine_min: 500, fine_max: 2500, jail_months_min: 0, jail_months_max: 6 },
  'PC-647(f)': { severity: 2, fine_min: 250, fine_max: 1000, jail_months_min: 0, jail_months_max: 3 },
  'PC-647(b)': { severity: 3, fine_min: 500, fine_max: 3000, jail_months_min: 0, jail_months_max: 6 },
  'PC-653m': { severity: 3, fine_min: 500, fine_max: 2500, jail_months_min: 0, jail_months_max: 6 },
  'PC-666': { severity: 5, fine_min: 2500, fine_max: 8000, jail_months_min: 6, jail_months_max: 18 },
  'HS-11350': { severity: 5, fine_min: 3000, fine_max: 12000, jail_months_min: 6, jail_months_max: 24 },
  'HS-11351': { severity: 7, fine_min: 10000, fine_max: 30000, jail_months_min: 24, jail_months_max: 60 },
  'HS-11352': { severity: 8, fine_min: 20000, fine_max: 50000, jail_months_min: 36, jail_months_max: 120 },
  'HS-11357': { severity: 3, fine_min: 500, fine_max: 2500, jail_months_min: 0, jail_months_max: 6 },
  'HS-11359': { severity: 6, fine_min: 5000, fine_max: 15000, jail_months_min: 12, jail_months_max: 36 },
  'VC-10851': { severity: 6, fine_min: 5000, fine_max: 18000, jail_months_min: 12, jail_months_max: 36 },
  'VC-12500': { severity: 3, fine_min: 500, fine_max: 2500, jail_months_min: 0, jail_months_max: 6 },
  'VC-14601.1': { severity: 4, fine_min: 1000, fine_max: 5000, jail_months_min: 3, jail_months_max: 12 },
  'VC-20001': { severity: 8, fine_min: 15000, fine_max: 40000, jail_months_min: 24, jail_months_max: 72 },
  'VC-20002': { severity: 4, fine_min: 1500, fine_max: 6000, jail_months_min: 3, jail_months_max: 12 },
  'VC-23152(a)': { severity: 5, fine_min: 3000, fine_max: 12000, jail_months_min: 3, jail_months_max: 18 },
  'VC-23152(b)': { severity: 6, fine_min: 5000, fine_max: 15000, jail_months_min: 6, jail_months_max: 24 },
  'VC-2800.2': { severity: 7, fine_min: 10000, fine_max: 25000, jail_months_min: 18, jail_months_max: 48 },
  'VC-2800.3': { severity: 9, fine_min: 30000, fine_max: 70000, jail_months_min: 48, jail_months_max: 120 },
  'VC-14601.2': { severity: 5, fine_min: 3000, fine_max: 10000, jail_months_min: 6, jail_months_max: 18 }
}

const fallback = { severity: 4, fine_min: 1000, fine_max: 5000, jail_months_min: 3, jail_months_max: 12 }
const out = list.map((entry) => ({ ...entry, ...(defaults[entry.code] || fallback) }))
fs.writeFileSync(file, `${JSON.stringify(out, null, 2)}\n`)
console.log(`Updated ${out.length} penal codes`)
