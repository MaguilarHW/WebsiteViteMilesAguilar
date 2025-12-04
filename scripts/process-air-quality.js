import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { createReadStream } from 'fs'
import { createInterface } from 'readline'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const CSV_PATH = path.join(__dirname, '../Air_Quality.csv')
const OUTPUT_PATH = path.join(__dirname, '../src/data/air-quality-summary.json')

async function processAirQualityData() {
  console.log('Processing air quality data...')
  
  const fileStream = createReadStream(CSV_PATH)
  const rl = createInterface({
    input: fileStream,
    crlfDelay: Infinity
  })

  let headers = null
  let lineCount = 0
  const dailyData = new Map() // date -> { pollutants: { name: value } }
  const yearlyData = new Map() // year -> { pollutants: { name: { sum, count, avg } } }
  const pollutants = new Set()
  const neighborhoods = new Set()
  let totalRecords = 0

  for await (const line of rl) {
    if (!headers) {
      headers = line.split(',')
      continue
    }

    lineCount++
    if (lineCount % 5000 === 0) {
      console.log(`Processed ${lineCount} rows...`)
    }

    // Parse CSV line (handling quoted values)
    const values = []
    let current = ''
    let inQuotes = false
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i]
      if (char === '"') {
        inQuotes = !inQuotes
      } else if (char === ',' && !inQuotes) {
        values.push(current)
        current = ''
      } else {
        current += char
      }
    }
    values.push(current)

    if (values.length < headers.length) continue

    const row = {}
    headers.forEach((header, index) => {
      row[header] = (values[index] || '').trim()
    })

    // Skip if no data value
    const dataValue = parseFloat(row['Data Value'])
    if (isNaN(dataValue)) continue

    const pollutant = row.Name || ''
    const neighborhood = row['Geo Place Name'] || ''
    const timePeriod = row['Time Period'] || ''
    const startDate = row['Start_Date'] || ''

    if (!pollutant || !startDate) continue

    pollutants.add(pollutant)
    if (neighborhood) neighborhoods.add(neighborhood)

    // Parse date
    const dateParts = startDate.split('/')
    if (dateParts.length !== 3) continue

    const month = parseInt(dateParts[0], 10)
    const day = parseInt(dateParts[1], 10)
    const year = parseInt(dateParts[2], 10)

    if (isNaN(month) || isNaN(day) || isNaN(year)) continue

    const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    const dateObj = new Date(year, month - 1, day)

    if (isNaN(dateObj.getTime())) continue

    // Aggregate daily data
    if (!dailyData.has(date)) {
      dailyData.set(date, { pollutants: {} })
    }
    const daily = dailyData.get(date)
    if (!daily.pollutants[pollutant]) {
      daily.pollutants[pollutant] = { values: [], count: 0 }
    }
    daily.pollutants[pollutant].values.push(dataValue)
    daily.pollutants[pollutant].count++

    // Aggregate yearly data
    if (!yearlyData.has(year)) {
      yearlyData.set(year, { pollutants: {} })
    }
    const yearly = yearlyData.get(year)
    if (!yearly.pollutants[pollutant]) {
      yearly.pollutants[pollutant] = { sum: 0, count: 0 }
    }
    yearly.pollutants[pollutant].sum += dataValue
    yearly.pollutants[pollutant].count++

    totalRecords++
  }

  console.log(`Processed ${lineCount} total rows`)
  console.log(`Found ${totalRecords} valid records`)
  console.log(`Pollutants: ${Array.from(pollutants).join(', ')}`)
  console.log(`Neighborhoods: ${neighborhoods.size}`)

  // Process daily data - calculate averages per pollutant per day
  const dailyArray = Array.from(dailyData.entries())
    .map(([date, data]) => {
      const result = { date, formattedDate: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) }
      
      Object.keys(data.pollutants).forEach(pollutant => {
        const values = data.pollutants[pollutant].values
        const avg = values.reduce((sum, v) => sum + v, 0) / values.length
        result[pollutant] = Math.round(avg * 100) / 100
      })
      
      return result
    })
    .sort((a, b) => a.date.localeCompare(b.date))

  // Process yearly data
  const yearlyArray = Array.from(yearlyData.entries())
    .map(([year, data]) => {
      const result = { year: parseInt(year, 10) }
      
      Object.keys(data.pollutants).forEach(pollutant => {
        const avg = data.pollutants[pollutant].sum / data.pollutants[pollutant].count
        result[pollutant] = Math.round(avg * 100) / 100
      })
      
      return result
    })
    .sort((a, b) => a.year - b.year)

  const summary = {
    totalRecords,
    pollutants: Array.from(pollutants),
    neighborhoodCount: neighborhoods.size,
    dateRange: {
      start: dailyArray[0]?.date || '',
      end: dailyArray[dailyArray.length - 1]?.date || ''
    },
    dailyData: dailyArray,
    yearlyData: yearlyArray
  }

  // Ensure output directory exists
  const outputDir = path.dirname(OUTPUT_PATH)
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true })
  }

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(summary, null, 2))
  console.log(`Summary saved to ${OUTPUT_PATH}`)
  console.log(`Daily data points: ${dailyArray.length}`)
  console.log(`Year range: ${yearlyArray[0]?.year} - ${yearlyArray[yearlyArray.length - 1]?.year}`)
}

processAirQualityData()
  .then(() => {
    console.log('Processing complete!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('Processing failed:', error)
    console.error(error.stack)
    process.exit(1)
  })

