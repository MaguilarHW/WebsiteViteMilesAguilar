import { useState, useRef, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, BarChart, Bar } from 'recharts'
import './App.css'
import airQualityData from './data/air-quality-summary.json'

const UNIT_SQUARE_SIZE = 60 // Large unit squares for fine control

// Square component for interactive packing with rotation
function DraggableSquare({ square, index, onDrag, onDragEnd, onRotate, onDelete, snapToGrid, gridSize, isFrozen, showControls }) {
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const squareRef = useRef(null)

  const getClientPos = (e) => {
    if (e.touches && e.touches.length > 0) {
      return { x: e.touches[0].clientX, y: e.touches[0].clientY }
    }
    return { x: e.clientX, y: e.clientY }
  }

  const handleStart = (e) => {
    if (isFrozen || e.target.classList.contains('rotate-button') || e.target.classList.contains('delete-button')) return
    e.preventDefault()
    setIsDragging(true)
    const rect = squareRef.current.getBoundingClientRect()
    const pos = getClientPos(e)
    setDragStart({
      x: pos.x - rect.left,
      y: pos.y - rect.top
    })
  }

  useEffect(() => {
    if (!isDragging) return

    const getPos = (e) => {
      if (e.touches && e.touches.length > 0) {
        return { x: e.touches[0].clientX, y: e.touches[0].clientY }
      }
      return { x: e.clientX, y: e.clientY }
    }

    const handleMove = (e) => {
      const container = squareRef.current.parentElement
      const containerRect = container.getBoundingClientRect()
      const pos = getPos(e)
      
      let newX = pos.x - containerRect.left - dragStart.x
      let newY = pos.y - containerRect.top - dragStart.y

      if (snapToGrid) {
        newX = Math.round(newX / gridSize) * gridSize
        newY = Math.round(newY / gridSize) * gridSize
      }

      newX = Math.max(0, Math.min(newX, containerRect.width - UNIT_SQUARE_SIZE))
      newY = Math.max(0, Math.min(newY, containerRect.height - UNIT_SQUARE_SIZE))

      onDrag(index, newX, newY)
    }

    const handleEnd = () => {
      setIsDragging(false)
      onDragEnd(index)
    }

    window.addEventListener('mousemove', handleMove)
    window.addEventListener('mouseup', handleEnd)
    window.addEventListener('touchmove', handleMove, { passive: false })
    window.addEventListener('touchend', handleEnd)

    return () => {
      window.removeEventListener('mousemove', handleMove)
      window.removeEventListener('mouseup', handleEnd)
      window.removeEventListener('touchmove', handleMove)
      window.removeEventListener('touchend', handleEnd)
    }
  }, [isDragging, dragStart, index, onDrag, onDragEnd, snapToGrid, gridSize, isFrozen])

  return (
    <div
      ref={squareRef}
      className={`draggable-square ${isDragging ? 'dragging' : ''} ${isFrozen ? 'frozen' : ''}`}
      style={{
        width: UNIT_SQUARE_SIZE,
        height: UNIT_SQUARE_SIZE,
        left: square.x,
        top: square.y,
        backgroundColor: square.color,
        transform: `rotate(${square.rotation || 0}deg)`,
        cursor: isFrozen ? 'default' : isDragging ? 'grabbing' : 'grab',
        transition: isDragging ? 'none' : 'box-shadow 0.2s ease, transform 0.2s ease',
      }}
      onMouseDown={handleStart}
      onTouchStart={handleStart}
    >
      {showControls && !isFrozen && (
        <>
          <button
            className="rotate-button"
            onClick={(e) => {
              e.stopPropagation()
              onRotate(index, (square.rotation || 0) + 15)
            }}
            title="Rotate 15°"
          >
            ↻
        </button>
          <button
            className="delete-button"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(index)
            }}
            title="Delete"
          >
            ×
          </button>
        </>
      )}
      </div>
  )
}

// Gallery item component
function GalleryItem({ solution, index }) {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <div
      className="gallery-item"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        animationDelay: `${index * 0.1}s`
      }}
    >
      <div className="gallery-item-content">
        <div className="gallery-canvas" style={{ width: solution.width, height: solution.height }}>
          {solution.svg ? (
            <div 
              className="gallery-svg-container"
              dangerouslySetInnerHTML={{ __html: solution.svg }}
            />
          ) : (
            <>
              {solution.squares.map((sq, i) => (
                <div
                  key={i}
                  className="gallery-square"
                  style={{
                    width: sq.size,
                    height: sq.size,
                    left: sq.x,
                    top: sq.y,
                    backgroundColor: sq.color,
                    transform: sq.rotation ? `rotate(${sq.rotation}deg)` : 'none',
                  }}
                />
              ))}
              <div
                className="gallery-bounding-box"
                style={{
                  width: solution.boundingBox.width,
                  height: solution.boundingBox.height,
                  left: solution.boundingBox.x,
                  top: solution.boundingBox.y,
                }}
              />
            </>
          )}
        </div>
        <div className="gallery-info">
          <h3>{solution.title}</h3>
          <p className="gallery-math">{solution.mathInfo}</p>
          <p>Efficiency: {solution.efficiency}%</p>
          <p>{solution.squares.length} unit square{solution.squares.length !== 1 ? 's' : ''}</p>
        </div>
      </div>
    </div>
  )
}

// Gallery component
function Gallery({ solutions }) {
  return (
    <div className="gallery-container">
      <div className="gallery-header">
        <h1>Square Packing Solutions</h1>
        <p>Mathematical optimal packings for n unit squares in a square</p>
        <p className="gallery-subtitle">
          Based on research from <a href="https://kingbird.myphotos.cc/packing/squares_in_squares.html" target="_blank" rel="noopener noreferrer">Erich Friedman's Packing Center</a>
        </p>
      </div>
      <div className="gallery-grid">
        {solutions.map((solution, index) => (
          <GalleryItem key={index} solution={solution} index={index} />
        ))}
      </div>
    </div>
  )
}

// Interactive Packing component
function InteractivePacking() {
  const [squares, setSquares] = useState([])
  const [snapToGrid, setSnapToGrid] = useState(false)
  const [frozenSquares, setFrozenSquares] = useState(new Set())
  const [gridSize, setGridSize] = useState(UNIT_SQUARE_SIZE)
  const [showControls, setShowControls] = useState(true)
  const [collisionDetection, setCollisionDetection] = useState(false)
  const containerRef = useRef(null)
  const [boundingBox, setBoundingBox] = useState({ x: 0, y: 0, width: 0, height: 0 })

  // Check for collisions (considering rotation)
  const checkCollision = (square1, square2) => {
    // Simplified collision detection - bounding box check
    // For rotated squares, we use axis-aligned bounding boxes
    const size = UNIT_SQUARE_SIZE
    const maxDim = size * Math.SQRT2 // Diagonal for rotated squares
    
    const s1Left = square1.x
    const s1Right = square1.x + size
    const s1Top = square1.y
    const s1Bottom = square1.y + size
    
    const s2Left = square2.x
    const s2Right = square2.x + size
    const s2Top = square2.y
    const s2Bottom = square2.y + size
    
    return !(
      s1Right <= s2Left ||
      s2Right <= s1Left ||
      s1Bottom <= s2Top ||
      s2Bottom <= s1Top
    )
  }

  // Calculate bounding box - EXACT FIT (no padding)
  // Properly accounts for rotated squares
  useEffect(() => {
    if (squares.length === 0) {
      setBoundingBox({ x: 0, y: 0, width: 0, height: 0 })
      return
    }

    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity

    squares.forEach(sq => {
      const rotation = (sq.rotation || 0) * Math.PI / 180
      const size = UNIT_SQUARE_SIZE
      const centerX = sq.x + size / 2
      const centerY = sq.y + size / 2
      
      // Calculate corners of rotated square
      const cos = Math.cos(rotation)
      const sin = Math.sin(rotation)
      const halfSize = size / 2
      
      const corners = [
        { x: centerX + (-halfSize * cos - -halfSize * sin), y: centerY + (-halfSize * sin + -halfSize * cos) },
        { x: centerX + (halfSize * cos - -halfSize * sin), y: centerY + (halfSize * sin + -halfSize * cos) },
        { x: centerX + (halfSize * cos - halfSize * sin), y: centerY + (halfSize * sin + halfSize * cos) },
        { x: centerX + (-halfSize * cos - halfSize * sin), y: centerY + (-halfSize * sin + halfSize * cos) },
      ]
      
      corners.forEach(corner => {
        minX = Math.min(minX, corner.x)
        minY = Math.min(minY, corner.y)
        maxX = Math.max(maxX, corner.x)
        maxY = Math.max(maxY, corner.y)
      })
    })

    // EXACT FIT - no padding
    const newBoundingBox = {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY
    }
    
    setBoundingBox(newBoundingBox)
  }, [squares])

  const addSquare = () => {
    const colors = ['#007aff', '#34c759', '#ff9500', '#ff3b30', '#af52de', '#ff2d55', '#5ac8fa', '#ffcc00']
    const newSquare = {
      id: Date.now(),
      x: 50 + squares.length * 10,
      y: 50 + squares.length * 10,
      rotation: 0,
      color: colors[squares.length % colors.length]
    }
    setSquares([...squares, newSquare])
  }

  const handleDrag = (index, x, y) => {
    const newSquares = [...squares]
    const movingSquare = { ...newSquares[index], x, y }
    
    if (collisionDetection) {
      let hasCollision = false
      for (let i = 0; i < newSquares.length; i++) {
        if (i !== index && checkCollision(movingSquare, newSquares[i])) {
          hasCollision = true
          break
        }
      }
      if (hasCollision) return
    }
    
    newSquares[index] = movingSquare
    setSquares(newSquares)
  }

  const handleRotate = (index, newRotation) => {
    const newSquares = [...squares]
    newSquares[index] = { ...newSquares[index], rotation: newRotation % 360 }
    setSquares(newSquares)
  }

  const handleDelete = (index) => {
    const newSquares = squares.filter((_, i) => i !== index)
    setSquares(newSquares)
    const newFrozen = new Set()
    frozenSquares.forEach(frozenIndex => {
      if (frozenIndex < index) {
        newFrozen.add(frozenIndex)
      } else if (frozenIndex > index) {
        newFrozen.add(frozenIndex - 1)
      }
    })
    setFrozenSquares(newFrozen)
  }

  const handleDragEnd = () => {
    // Could add auto-optimization here
  }

  const toggleFreeze = (index) => {
    const newFrozen = new Set(frozenSquares)
    if (newFrozen.has(index)) {
      newFrozen.delete(index)
    } else {
      newFrozen.add(index)
    }
    setFrozenSquares(newFrozen)
  }

  const clearAll = () => {
    setSquares([])
    setFrozenSquares(new Set())
  }

  const calculateEfficiency = () => {
    if (squares.length === 0) return 0
    const totalArea = squares.length * UNIT_SQUARE_SIZE * UNIT_SQUARE_SIZE
    const boundingArea = boundingBox.width * boundingBox.height
    return boundingArea > 0 ? Math.round((totalArea / boundingArea) * 100) : 0
  }

  return (
    <div className="interactive-container">
      <div className="interactive-header">
        <h1>Interactive Square Packing</h1>
        <p>Drag, rotate, and optimize unit square arrangements</p>
      </div>

      <div className="controls-panel">
        <div className="control-group">
          <label>
            <input
              type="checkbox"
              checked={snapToGrid}
              onChange={(e) => setSnapToGrid(e.target.checked)}
            />
            Snap to Grid
          </label>
          {snapToGrid && (
            <input
              type="range"
              min="5"
              max={UNIT_SQUARE_SIZE}
              value={gridSize}
              onChange={(e) => setGridSize(Number(e.target.value))}
              className="grid-size-slider"
            />
          )}
        </div>

        <div className="control-group">
          <label>
            <input
              type="checkbox"
              checked={collisionDetection}
              onChange={(e) => setCollisionDetection(e.target.checked)}
            />
            Collision Detection
          </label>
        </div>

        <div className="control-group">
          <label>
            <input
              type="checkbox"
              checked={showControls}
              onChange={(e) => setShowControls(e.target.checked)}
            />
            Show Controls
          </label>
        </div>

        <div className="control-group">
          <button onClick={addSquare} className="add-button">
            Add Unit Square
          </button>
        </div>

        <div className="control-group">
          <button onClick={clearAll} className="clear-button">
            Clear All
          </button>
        </div>

        <div className="stats">
          <div className="stat">
            <span className="stat-label">Squares:</span>
            <span className="stat-value">{squares.length}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Efficiency:</span>
            <span className="stat-value">{calculateEfficiency()}%</span>
          </div>
          <div className="stat">
            <span className="stat-label">Bounding Box:</span>
            <span className="stat-value">
              {Math.round(boundingBox.width)} × {Math.round(boundingBox.height)}
            </span>
          </div>
        </div>
      </div>

      <div className="packing-area-container">
        <div
          ref={containerRef}
          className="packing-area"
          style={{
            backgroundImage: snapToGrid
              ? `linear-gradient(to right, rgba(0,0,0,0.05) 1px, transparent 1px),
                 linear-gradient(to bottom, rgba(0,0,0,0.05) 1px, transparent 1px)`
              : 'none',
            backgroundSize: `${gridSize}px ${gridSize}px`
          }}
        >
          {squares.map((square, index) => (
            <DraggableSquare
              key={square.id}
              square={square}
              index={index}
              onDrag={handleDrag}
              onDragEnd={handleDragEnd}
              onRotate={handleRotate}
              onDelete={handleDelete}
              snapToGrid={snapToGrid}
              gridSize={gridSize}
              isFrozen={frozenSquares.has(index)}
              showControls={showControls}
            />
          ))}
          
          {squares.length > 0 && (
            <div
              className="bounding-box"
              style={{
                left: boundingBox.x,
                top: boundingBox.y,
                width: boundingBox.width,
                height: boundingBox.height,
              }}
            >
              <div className="bounding-box-label">
                {Math.round(boundingBox.width)} × {Math.round(boundingBox.height)}
              </div>
            </div>
          )}

          {squares.map((square, index) => (
            <button
              key={`freeze-${square.id}`}
              className={`freeze-button ${frozenSquares.has(index) ? 'frozen' : ''}`}
              style={{
                left: square.x + UNIT_SQUARE_SIZE - 20,
                top: square.y - 20,
                display: showControls ? 'flex' : 'none',
              }}
              onClick={() => toggleFreeze(index)}
              title={frozenSquares.has(index) ? 'Unfreeze' : 'Freeze'}
            >
              {frozenSquares.has(index) ? '🔒' : '🔓'}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// Analytics component for Air Quality
function Analytics() {
  const [selectedPollutants, setSelectedPollutants] = useState(['Nitrogen dioxide (NO2)', 'Fine particles (PM 2.5)', 'Ozone (O3)'])
  const [viewMode, setViewMode] = useState('daily') // 'daily' or 'yearly'

  // Main pollutants to focus on
  const mainPollutants = [
    'Nitrogen dioxide (NO2)',
    'Fine particles (PM 2.5)',
    'Ozone (O3)',
    'Outdoor Air Toxics - Formaldehyde',
    'Outdoor Air Toxics - Benzene'
  ]

  // Get data - handle both default export and direct import
  const data = airQualityData?.default || airQualityData

  // Safety check for data
  if (!data || !data.dailyData || data.dailyData.length === 0) {
    return (
      <div className="analytics-container">
        <div className="analytics-header">
          <h1>NYC Air Quality Analytics</h1>
          <p>Loading data...</p>
          <p style={{ fontSize: '0.875rem', color: '#666' }}>
            {!data ? 'Data file not found' : `Data loaded: ${data.totalRecords || 0} records`}
          </p>
        </div>
      </div>
    )
  }

  const chartData = viewMode === 'daily' ? data.dailyData : data.yearlyData
  const dataKey = viewMode === 'daily' ? 'date' : 'year'

  // Calculate statistics
  const totalRecords = data.totalRecords
  const pollutantCount = data.pollutants.length
  const neighborhoodCount = data.neighborhoodCount

  // Get latest values for main pollutants
  const latestData = chartData[chartData.length - 1] || {}
  const latestYear = viewMode === 'yearly' ? latestData.year : new Date(latestData.date).getFullYear()

  // Color palette for pollutants
  const pollutantColors = {
    'Nitrogen dioxide (NO2)': '#007aff',
    'Fine particles (PM 2.5)': '#ff3b30',
    'Ozone (O3)': '#ff9500',
    'Outdoor Air Toxics - Formaldehyde': '#34c759',
    'Outdoor Air Toxics - Benzene': '#af52de'
  }

  const getPollutantColor = (pollutant) => {
    return pollutantColors[pollutant] || '#86868b'
  }

  return (
    <div className="analytics-container">
      <div className="analytics-header">
        <h1>NYC Air Quality Analytics</h1>
        <p>Air pollution indicators across NYC neighborhoods (2005-2023)</p>
        <p className="analytics-description">
          Air pollution is one of the most important environmental threats to urban populations. 
          Exposures to common air pollutants have been linked to respiratory and cardiovascular diseases, 
          cancers, and premature deaths. Data from the{' '}
          <a href="http://nyc.gov/health/environmentdata" target="_blank" rel="noopener noreferrer">
            Environment and Health Data Portal
          </a>.
        </p>
      </div>

      <div className="analytics-stats">
        <div className="analytics-stat-card">
          <div className="stat-card-label">Total Records</div>
          <div className="stat-card-value">{totalRecords.toLocaleString()}</div>
        </div>
        <div className="analytics-stat-card">
          <div className="stat-card-label">Pollutants Tracked</div>
          <div className="stat-card-value">{pollutantCount}</div>
        </div>
        <div className="analytics-stat-card">
          <div className="stat-card-label">Neighborhoods</div>
          <div className="stat-card-value">{neighborhoodCount}</div>
        </div>
        <div className="analytics-stat-card">
          <div className="stat-card-label">Date Range</div>
          <div className="stat-card-value">
            {new Date(data.dateRange.start).getFullYear()} - {new Date(data.dateRange.end).getFullYear()}
          </div>
        </div>
      </div>

      <div className="analytics-controls">
        <div className="control-group">
          <label>
            View Mode:
            <select 
              value={viewMode} 
              onChange={(e) => setViewMode(e.target.value)}
              className="view-select"
            >
              <option value="daily">Daily/Period Data</option>
              <option value="yearly">Yearly Averages</option>
            </select>
          </label>
        </div>
        <div className="control-group">
          <label>Select Pollutants:</label>
          <div className="pollutant-checkboxes">
            {mainPollutants.map(pollutant => (
              <label key={pollutant} className="checkbox-label">
                <input
                  type="checkbox"
                  checked={selectedPollutants.includes(pollutant)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedPollutants([...selectedPollutants, pollutant])
                    } else {
                      setSelectedPollutants(selectedPollutants.filter(p => p !== pollutant))
                    }
                  }}
                />
                <span style={{ color: getPollutantColor(pollutant) }}>
                  {pollutant.replace('Outdoor Air Toxics - ', '')}
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="chart-container">
        <ResponsiveContainer width="100%" height={600}>
          <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 80 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.1)" />
            <XAxis 
              dataKey={dataKey}
              tick={{ fontSize: 11 }}
              angle={-45}
              textAnchor="end"
              height={100}
              interval={viewMode === 'daily' ? Math.floor(chartData.length / 15) : 0}
              tickFormatter={(value) => {
                if (viewMode === 'yearly') {
                  return value.toString()
                }
                const date = new Date(value)
                return `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear().toString().slice(-2)}`
              }}
            />
            <YAxis 
              tick={{ fontSize: 12 }}
              label={{ value: 'Concentration / Rate', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                border: '1px solid #ccc',
                borderRadius: '8px',
                padding: '10px'
              }}
              labelFormatter={(value) => {
                if (viewMode === 'yearly') {
                  return `Year: ${value}`
                }
                const item = chartData.find(d => d.date === value)
                return item ? item.formattedDate : value
              }}
            />
            <Legend />
            {selectedPollutants.map(pollutant => (
              <Line
                key={pollutant}
                type="monotone"
                dataKey={pollutant}
                stroke={getPollutantColor(pollutant)}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
                name={pollutant.replace('Outdoor Air Toxics - ', '')}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {viewMode === 'yearly' && (
        <div className="chart-container">
          <h3 style={{ marginBottom: '1rem', textAlign: 'center' }}>Yearly Trends</h3>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={data.yearlyData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.1)" />
              <XAxis 
                dataKey="year"
                tick={{ fontSize: 12 }}
                angle={-45}
                textAnchor="end"
                height={80}
              />
              <YAxis 
                tick={{ fontSize: 12 }}
                label={{ value: 'Average Concentration', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  border: '1px solid #ccc',
                  borderRadius: '8px',
                  padding: '10px'
                }}
              />
              <Legend />
              {selectedPollutants.slice(0, 3).map(pollutant => (
                <Bar
                  key={pollutant}
                  dataKey={pollutant}
                  fill={getPollutantColor(pollutant)}
                  name={pollutant.replace('Outdoor Air Toxics - ', '')}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

function App() {
  const [activeTab, setActiveTab] = useState('gallery')

  // Solutions from https://kingbird.myphotos.cc/packing/squares_in_squares.html
  // All squares are unit squares (size 1), scaled up for display
  const UNIT_SIZE = 50 // Display size for gallery
  
  const gallerySolutions = [
    {
      title: 'n = 1',
      mathInfo: 's = 1 (Trivial)',
      squares: [
        { x: 0, y: 0, size: UNIT_SIZE, color: '#007aff' },
      ],
      boundingBox: { x: 0, y: 0, width: UNIT_SIZE, height: UNIT_SIZE },
      efficiency: 100,
      width: 120,
      height: 120,
    },
    {
      title: 'n = 2',
      mathInfo: 's = 2',
      squares: [
        { x: 0, y: 0, size: UNIT_SIZE, color: '#007aff' },
        { x: UNIT_SIZE, y: 0, size: UNIT_SIZE, color: '#34c759' },
      ],
      boundingBox: { x: 0, y: 0, width: UNIT_SIZE * 2, height: UNIT_SIZE },
      efficiency: 100,
      width: 150,
      height: 100,
    },
    {
      title: 'n = 3',
      mathInfo: 's = 2',
      squares: [
        { x: 0, y: 0, size: UNIT_SIZE, color: '#007aff' },
        { x: UNIT_SIZE, y: 0, size: UNIT_SIZE, color: '#34c759' },
        { x: 0, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff9500' },
      ],
      boundingBox: { x: 0, y: 0, width: UNIT_SIZE * 2, height: UNIT_SIZE * 2 },
      efficiency: 75,
      width: 150,
      height: 150,
    },
    {
      title: 'n = 4',
      mathInfo: 's = 2 (Trivial)',
      squares: [
        { x: 0, y: 0, size: UNIT_SIZE, color: '#007aff' },
        { x: UNIT_SIZE, y: 0, size: UNIT_SIZE, color: '#34c759' },
        { x: 0, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff9500' },
        { x: UNIT_SIZE, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff3b30' },
      ],
      boundingBox: { x: 0, y: 0, width: UNIT_SIZE * 2, height: UNIT_SIZE * 2 },
      efficiency: 100,
      width: 150,
      height: 150,
    },
    {
      title: 'n = 5',
      mathInfo: 's = 2 + ½√2 ≈ 2.707',
      squares: [
        { x: 0, y: 0, size: UNIT_SIZE, color: '#007aff' },
        { x: UNIT_SIZE, y: 0, size: UNIT_SIZE, color: '#34c759' },
        { x: 0, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff9500' },
        { x: UNIT_SIZE, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff3b30' },
        { x: UNIT_SIZE * 0.5 - UNIT_SIZE * 0.3536, y: UNIT_SIZE * 0.5 - UNIT_SIZE * 0.3536, size: UNIT_SIZE, color: '#af52de', rotation: 45 },
      ],
      boundingBox: { x: 0, y: 0, width: UNIT_SIZE * 2.707, height: UNIT_SIZE * 2.707 },
      efficiency: 68,
      width: 200,
      height: 200,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="100%" height="100%" viewBox="-0.00199052 -0.00199052 2.71109 2.71109" style="fill: rgb(178, 178, 178); stroke: black; stroke-width: 0.000746445;">
        <defs>
          <rect width="2.70710678118654752440084436210" height="2.70710678118654752440084436210" id="outer"/>
        </defs>
        <use xlink:href="#outer" style="fill:white; stroke:none"/>
        <g id="one">
          <rect style="stroke:none" width="1" height="1"/>
          <path style="fill:none" d="M1,0 V1 H0"/>
        </g>
        <use xlink:href="#one" transform="translate(2.70710678118654752440084436210    ) scale(-1  1)"/>
        <use xlink:href="#one" transform="translate(0   2.70710678118654752440084436210) scale( 1 -1)"/>
        <use xlink:href="#one" transform="translate(2.70710678118654752440084436210 2.70710678118654752440084436210) scale(-1 -1)"/>
        <rect width="1" height="1" transform="translate(1 1) rotate(45) translate(0 -.5)"/>
        <use xlink:href="#outer" style="fill:none"/>
      </svg>`,
    },
    {
      title: 'n = 6',
      mathInfo: 's = 3',
      squares: [
        { x: 0, y: 0, size: UNIT_SIZE, color: '#007aff' },
        { x: UNIT_SIZE, y: 0, size: UNIT_SIZE, color: '#34c759' },
        { x: UNIT_SIZE * 2, y: 0, size: UNIT_SIZE, color: '#ff9500' },
        { x: 0, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff3b30' },
        { x: UNIT_SIZE, y: UNIT_SIZE, size: UNIT_SIZE, color: '#af52de' },
        { x: UNIT_SIZE * 2, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff2d55' },
      ],
      boundingBox: { x: 0, y: 0, width: UNIT_SIZE * 3, height: UNIT_SIZE * 2 },
      efficiency: 100,
      width: 200,
      height: 150,
    },
    {
      title: 'n = 7',
      mathInfo: 's = 3',
      squares: [
        { x: 0, y: 0, size: UNIT_SIZE, color: '#007aff' },
        { x: UNIT_SIZE, y: 0, size: UNIT_SIZE, color: '#34c759' },
        { x: UNIT_SIZE * 2, y: 0, size: UNIT_SIZE, color: '#ff9500' },
        { x: 0, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff3b30' },
        { x: UNIT_SIZE, y: UNIT_SIZE, size: UNIT_SIZE, color: '#af52de' },
        { x: UNIT_SIZE * 2, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff2d55' },
        { x: 0, y: UNIT_SIZE * 2, size: UNIT_SIZE, color: '#5ac8fa' },
      ],
      boundingBox: { x: 0, y: 0, width: UNIT_SIZE * 3, height: UNIT_SIZE * 3 },
      efficiency: 78,
      width: 200,
      height: 200,
    },
    {
      title: 'n = 8',
      mathInfo: 's = 3',
      squares: [
        { x: 0, y: 0, size: UNIT_SIZE, color: '#007aff' },
        { x: UNIT_SIZE, y: 0, size: UNIT_SIZE, color: '#34c759' },
        { x: UNIT_SIZE * 2, y: 0, size: UNIT_SIZE, color: '#ff9500' },
        { x: 0, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff3b30' },
        { x: UNIT_SIZE, y: UNIT_SIZE, size: UNIT_SIZE, color: '#af52de' },
        { x: UNIT_SIZE * 2, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff2d55' },
        { x: 0, y: UNIT_SIZE * 2, size: UNIT_SIZE, color: '#5ac8fa' },
        { x: UNIT_SIZE, y: UNIT_SIZE * 2, size: UNIT_SIZE, color: '#ffcc00' },
      ],
      boundingBox: { x: 0, y: 0, width: UNIT_SIZE * 3, height: UNIT_SIZE * 3 },
      efficiency: 89,
      width: 200,
      height: 200,
    },
    {
      title: 'n = 9',
      mathInfo: 's = 3 (Trivial)',
      squares: [
        { x: 0, y: 0, size: UNIT_SIZE, color: '#007aff' },
        { x: UNIT_SIZE, y: 0, size: UNIT_SIZE, color: '#34c759' },
        { x: UNIT_SIZE * 2, y: 0, size: UNIT_SIZE, color: '#ff9500' },
        { x: 0, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff3b30' },
        { x: UNIT_SIZE, y: UNIT_SIZE, size: UNIT_SIZE, color: '#af52de' },
        { x: UNIT_SIZE * 2, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff2d55' },
        { x: 0, y: UNIT_SIZE * 2, size: UNIT_SIZE, color: '#5ac8fa' },
        { x: UNIT_SIZE, y: UNIT_SIZE * 2, size: UNIT_SIZE, color: '#ffcc00' },
        { x: UNIT_SIZE * 2, y: UNIT_SIZE * 2, size: UNIT_SIZE, color: '#007aff' },
      ],
      boundingBox: { x: 0, y: 0, width: UNIT_SIZE * 3, height: UNIT_SIZE * 3 },
      efficiency: 100,
      width: 200,
      height: 200,
    },
    {
      title: 'n = 10',
      mathInfo: 's = 3 + ½√2 ≈ 3.707',
      squares: [
        { x: 0, y: 0, size: UNIT_SIZE, color: '#007aff' },
        { x: UNIT_SIZE, y: 0, size: UNIT_SIZE, color: '#34c759' },
        { x: UNIT_SIZE * 2, y: 0, size: UNIT_SIZE, color: '#ff9500' },
        { x: 0, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff3b30' },
        { x: UNIT_SIZE, y: UNIT_SIZE, size: UNIT_SIZE, color: '#af52de' },
        { x: UNIT_SIZE * 2, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff2d55' },
        { x: 0, y: UNIT_SIZE * 2, size: UNIT_SIZE, color: '#5ac8fa' },
        { x: UNIT_SIZE, y: UNIT_SIZE * 2, size: UNIT_SIZE, color: '#ffcc00' },
        { x: UNIT_SIZE * 2, y: UNIT_SIZE * 2, size: UNIT_SIZE, color: '#007aff' },
        { x: UNIT_SIZE * 1.5 - UNIT_SIZE * 0.3536, y: UNIT_SIZE * 1.5 - UNIT_SIZE * 0.3536, size: UNIT_SIZE, color: '#34c759', rotation: 45 },
      ],
      boundingBox: { x: 0, y: 0, width: UNIT_SIZE * 3.707, height: UNIT_SIZE * 3.707 },
      efficiency: 73,
      width: 250,
      height: 250,
    },
    {
      title: 'n = 11',
      mathInfo: 's ≈ 3.877 (optimal unknown)',
      squares: [
        { x: 0, y: 0, size: UNIT_SIZE, color: '#007aff' },
        { x: UNIT_SIZE, y: 0, size: UNIT_SIZE, color: '#34c759' },
        { x: UNIT_SIZE * 2, y: 0, size: UNIT_SIZE, color: '#ff9500' },
        { x: 0, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff3b30' },
        { x: UNIT_SIZE, y: UNIT_SIZE, size: UNIT_SIZE, color: '#af52de' },
        { x: UNIT_SIZE * 2, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff2d55' },
        { x: 0, y: UNIT_SIZE * 2, size: UNIT_SIZE, color: '#5ac8fa' },
        { x: UNIT_SIZE, y: UNIT_SIZE * 2, size: UNIT_SIZE, color: '#ffcc00' },
        { x: UNIT_SIZE * 2, y: UNIT_SIZE * 2, size: UNIT_SIZE, color: '#007aff' },
        { x: UNIT_SIZE * 2.5, y: 0, size: UNIT_SIZE, color: '#34c759' },
        { x: UNIT_SIZE * 2.5, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff9500' },
      ],
      boundingBox: { x: 0, y: 0, width: UNIT_SIZE * 3.877, height: UNIT_SIZE * 3 },
      efficiency: 94,
      width: 250,
      height: 200,
    },
    {
      title: 'n = 12',
      mathInfo: 's = 4',
      squares: [
        { x: 0, y: 0, size: UNIT_SIZE, color: '#007aff' },
        { x: UNIT_SIZE, y: 0, size: UNIT_SIZE, color: '#34c759' },
        { x: UNIT_SIZE * 2, y: 0, size: UNIT_SIZE, color: '#ff9500' },
        { x: UNIT_SIZE * 3, y: 0, size: UNIT_SIZE, color: '#ff3b30' },
        { x: 0, y: UNIT_SIZE, size: UNIT_SIZE, color: '#af52de' },
        { x: UNIT_SIZE, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ff2d55' },
        { x: UNIT_SIZE * 2, y: UNIT_SIZE, size: UNIT_SIZE, color: '#5ac8fa' },
        { x: UNIT_SIZE * 3, y: UNIT_SIZE, size: UNIT_SIZE, color: '#ffcc00' },
        { x: 0, y: UNIT_SIZE * 2, size: UNIT_SIZE, color: '#007aff' },
        { x: UNIT_SIZE, y: UNIT_SIZE * 2, size: UNIT_SIZE, color: '#34c759' },
        { x: UNIT_SIZE * 2, y: UNIT_SIZE * 2, size: UNIT_SIZE, color: '#ff9500' },
        { x: UNIT_SIZE * 3, y: UNIT_SIZE * 2, size: UNIT_SIZE, color: '#ff3b30' },
      ],
      boundingBox: { x: 0, y: 0, width: UNIT_SIZE * 4, height: UNIT_SIZE * 3 },
      efficiency: 100,
      width: 250,
      height: 200,
    },
  ]

  return (
    <div className="app">
      <nav className="main-nav">
        <div className="nav-content">
          <h1 className="logo">Square Packing</h1>
          <div className="nav-tabs">
            <button
              className={`nav-tab ${activeTab === 'gallery' ? 'active' : ''}`}
              onClick={() => setActiveTab('gallery')}
            >
              Gallery
            </button>
            <button
              className={`nav-tab ${activeTab === 'interactive' ? 'active' : ''}`}
              onClick={() => setActiveTab('interactive')}
            >
              Try It
            </button>
            <button
              className={`nav-tab ${activeTab === 'analytics' ? 'active' : ''}`}
              onClick={() => setActiveTab('analytics')}
            >
              Analytics
            </button>
          </div>
        </div>
      </nav>

      <main className="main-content">
        {activeTab === 'gallery' && <Gallery solutions={gallerySolutions} />}
        {activeTab === 'interactive' && <InteractivePacking />}
        {activeTab === 'analytics' && <Analytics />}
      </main>
    </div>
  )
}

export default App
