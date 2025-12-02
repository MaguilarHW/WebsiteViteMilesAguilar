import { useState, useRef, useEffect } from 'react'
import './App.css'

// Square component for interactive packing
function DraggableSquare({ square, index, onDrag, onDragEnd, snapToGrid, gridSize, isFrozen }) {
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
    if (isFrozen) return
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

      // Keep square within bounds
      newX = Math.max(0, Math.min(newX, containerRect.width - square.size))
      newY = Math.max(0, Math.min(newY, containerRect.height - square.size))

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
  }, [isDragging, dragStart, index, onDrag, onDragEnd, snapToGrid, gridSize, square.size, isFrozen])

  return (
    <div
      ref={squareRef}
      className={`draggable-square ${isDragging ? 'dragging' : ''} ${isFrozen ? 'frozen' : ''}`}
      style={{
        width: square.size,
        height: square.size,
        left: square.x,
        top: square.y,
        backgroundColor: square.color,
        cursor: isFrozen ? 'default' : isDragging ? 'grabbing' : 'grab',
        transition: isDragging ? 'none' : 'box-shadow 0.2s ease, transform 0.2s ease',
      }}
      onMouseDown={handleStart}
      onTouchStart={handleStart}
    >
      <span className="square-label">{square.size}</span>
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
        </div>
        <div className="gallery-info">
          <h3>{solution.title}</h3>
          <p>Efficiency: {solution.efficiency}%</p>
          <p>{solution.squares.length} squares</p>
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
        <p>Explore optimized arrangements</p>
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
  const [gridSize, setGridSize] = useState(10)
  const [nextSquareSize, setNextSquareSize] = useState(50)
  const containerRef = useRef(null)
  const [boundingBox, setBoundingBox] = useState({ x: 0, y: 0, width: 0, height: 0 })

  // Calculate bounding box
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
      minX = Math.min(minX, sq.x)
      minY = Math.min(minY, sq.y)
      maxX = Math.max(maxX, sq.x + sq.size)
      maxY = Math.max(maxY, sq.y + sq.size)
    })

    const padding = 20
    const newBoundingBox = {
      x: minX - padding,
      y: minY - padding,
      width: maxX - minX + padding * 2,
      height: maxY - minY + padding * 2
    }
    
    // Smooth transition for bounding box
    setBoundingBox(prev => ({
      ...newBoundingBox,
      ...(prev.width === 0 ? {} : { 
        // Smooth transition if previous box existed
      })
    }))
  }, [squares])

  const addSquare = () => {
    const colors = ['#007AFF', '#34C759', '#FF9500', '#FF3B30', '#AF52DE', '#FF2D55', '#5AC8FA', '#FFCC00']
    const newSquare = {
      id: Date.now(),
      x: 50 + squares.length * 10,
      y: 50 + squares.length * 10,
      size: nextSquareSize,
      color: colors[squares.length % colors.length]
    }
    setSquares([...squares, newSquare])
  }

  const handleDrag = (index, x, y) => {
    const newSquares = [...squares]
    newSquares[index] = { ...newSquares[index], x, y }
    setSquares(newSquares)
  }

  const handleDragEnd = () => {
    // Could add collision detection or optimization here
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
    const totalArea = squares.reduce((sum, sq) => sum + sq.size * sq.size, 0)
    const boundingArea = boundingBox.width * boundingBox.height
    return boundingArea > 0 ? Math.round((totalArea / boundingArea) * 100) : 0
  }

  return (
    <div className="interactive-container">
      <div className="interactive-header">
        <h1>Interactive Square Packing</h1>
        <p>Drag squares to optimize the arrangement</p>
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
              max="50"
              value={gridSize}
              onChange={(e) => setGridSize(Number(e.target.value))}
              className="grid-size-slider"
            />
          )}
        </div>

        <div className="control-group">
          <label>
            Square Size:
            <input
              type="number"
              min="20"
              max="200"
              value={nextSquareSize}
              onChange={(e) => setNextSquareSize(Number(e.target.value))}
              className="size-input"
            />
          </label>
          <button onClick={addSquare} className="add-button">
            Add Square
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
              snapToGrid={snapToGrid}
              gridSize={gridSize}
              isFrozen={frozenSquares.has(index)}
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
                left: square.x + square.size - 20,
                top: square.y - 20,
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

function App() {
  const [activeTab, setActiveTab] = useState('gallery')

  // Sample gallery solutions
  const gallerySolutions = [
    {
      title: 'Optimal 4-Square',
      squares: [
        { x: 0, y: 0, size: 80, color: '#007AFF' },
        { x: 80, y: 0, size: 60, color: '#34C759' },
        { x: 0, y: 80, size: 60, color: '#FF9500' },
        { x: 60, y: 80, size: 40, color: '#FF3B30' },
      ],
      boundingBox: { x: -10, y: -10, width: 150, height: 140 },
      efficiency: 87,
      width: 200,
      height: 200,
    },
    {
      title: 'Tight Packing',
      squares: [
        { x: 0, y: 0, size: 100, color: '#007AFF' },
        { x: 100, y: 0, size: 50, color: '#34C759' },
        { x: 100, y: 50, size: 50, color: '#FF9500' },
        { x: 0, y: 100, size: 75, color: '#FF3B30' },
        { x: 75, y: 100, size: 75, color: '#AF52DE' },
      ],
      boundingBox: { x: -10, y: -10, width: 170, height: 195 },
      efficiency: 82,
      width: 200,
      height: 200,
    },
    {
      title: 'Symmetrical Arrangement',
      squares: [
        { x: 20, y: 20, size: 60, color: '#007AFF' },
        { x: 100, y: 20, size: 60, color: '#34C759' },
        { x: 20, y: 100, size: 60, color: '#FF9500' },
        { x: 100, y: 100, size: 60, color: '#FF3B30' },
        { x: 60, y: 60, size: 40, color: '#AF52DE' },
      ],
      boundingBox: { x: 0, y: 0, width: 180, height: 180 },
      efficiency: 79,
      width: 200,
      height: 200,
    },
    {
      title: 'Nested Squares',
      squares: [
        { x: 0, y: 0, size: 120, color: '#007AFF' },
        { x: 30, y: 30, size: 60, color: '#34C759' },
        { x: 60, y: 60, size: 30, color: '#FF9500' },
        { x: 120, y: 0, size: 80, color: '#FF3B30' },
        { x: 120, y: 80, size: 40, color: '#AF52DE' },
      ],
      boundingBox: { x: -10, y: -10, width: 220, height: 140 },
      efficiency: 85,
      width: 250,
      height: 200,
    },
    {
      title: 'Linear Stack',
      squares: [
        { x: 0, y: 50, size: 50, color: '#007AFF' },
        { x: 50, y: 50, size: 50, color: '#34C759' },
        { x: 100, y: 50, size: 50, color: '#FF9500' },
        { x: 150, y: 50, size: 50, color: '#FF3B30' },
        { x: 0, y: 0, size: 40, color: '#AF52DE' },
        { x: 160, y: 0, size: 40, color: '#FF2D55' },
      ],
      boundingBox: { x: -10, y: -10, width: 220, height: 120 },
      efficiency: 76,
      width: 250,
      height: 150,
    },
    {
      title: 'Compact Cluster',
      squares: [
        { x: 0, y: 0, size: 70, color: '#007AFF' },
        { x: 70, y: 0, size: 50, color: '#34C759' },
        { x: 0, y: 70, size: 50, color: '#FF9500' },
        { x: 50, y: 70, size: 40, color: '#FF3B30' },
        { x: 90, y: 50, size: 30, color: '#AF52DE' },
        { x: 120, y: 0, size: 35, color: '#FF2D55' },
        { x: 120, y: 35, size: 25, color: '#5AC8FA' },
      ],
      boundingBox: { x: -10, y: -10, width: 175, height: 130 },
      efficiency: 81,
      width: 200,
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
          </div>
        </div>
      </nav>

      <main className="main-content">
        {activeTab === 'gallery' && <Gallery solutions={gallerySolutions} />}
        {activeTab === 'interactive' && <InteractivePacking />}
      </main>
    </div>
  )
}

export default App
